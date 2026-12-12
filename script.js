// ==========================================
// 1. NAVIGATION, FILTER & BACK BUTTON LOGIC
// ==========================================
let currentJila = "";
let currentTehsil = "";
let currentGram = "";

function showPage(pageId, pushToHistory = true) {
    document.querySelectorAll('.page-section').forEach(sec => sec.classList.remove('active'));
    const targetSec = document.getElementById(pageId);
    if (targetSec) targetSec.classList.add('active');
    window.scrollTo(0, 0);

    if (pushToHistory) {
        history.pushState({ page: pageId }, "", `#${pageId}`);
    }
}

window.addEventListener('popstate', function (event) {
    if (event.state && event.state.page) {
        showPage(event.state.page, false);
    } else {
        showPage('page-home', false);
    }
});

window.addEventListener('load', function () {
    history.replaceState({ page: 'page-home' }, "", window.location.pathname);
    showPage('page-home', false);
});

function goHome() {
    showPage('page-home', true);
}

function openLocationPage(serviceTitle) {
    document.getElementById('selected-service-title').innerText = serviceTitle;
    loadJilaList();
    showPage('page-location', true);
}

function backToLocation() {
    history.back();
}

function backToSearch() {
    history.back();
}

function filterList(inputId, listId) {
    const filterValue = document.getElementById(inputId).value.toLowerCase().trim();
    const items = document.querySelectorAll(`#${listId} li`);
    items.forEach(item => {
        if (item.classList.contains('placeholder-text')) return;
        const text = item.innerText.toLowerCase();
        item.style.display = text.includes(filterValue) ? "" : "none";
    });
}

function ensureParsedGrams(jila, tehsil) {
    if (typeof bhulekhDatabase === "undefined" || !bhulekhDatabase[jila] || !bhulekhDatabase[jila][tehsil]) return;
    const gramsObj = bhulekhDatabase[jila][tehsil];

    if (!gramsObj._orderedKeys) {
        const ordered = [];
        if (gramsObj._raw) {
            const lines = gramsObj._raw.split(/\r?\n/);
            for (let line of lines) {
                line = line.trim();
                if (!line) continue;
                const endMatch = line.match(/-\s*(\d{5,6})\s*\(([^()]+)\)\s*$/);
                if (endMatch) {
                    const beforeCode = line.slice(0, endMatch.index).trim();
                    const nameMatch = beforeCode.match(/^(.*)\(([^()]+)\)\s*$/);
                    const gramName = nameMatch ? nameMatch[2].trim() : beforeCode;
                    if (!ordered.includes(gramName)) ordered.push(gramName);
                }
            }
        }
        Object.keys(gramsObj).forEach(k => {
            if (k !== "_raw" && k !== "_orderedKeys" && !ordered.includes(k)) {
                ordered.push(k);
            }
        });
        gramsObj._orderedKeys = ordered;
    }

    if (!gramsObj._raw) return;

    const lines = gramsObj._raw.split(/\r?\n/);
    for (let line of lines) {
        line = line.trim();
        if (!line) continue;

        const endMatch = line.match(/-\s*(\d{5,6})\s*\(([^()]+)\)\s*$/);
        if (endMatch) {
            const code = endMatch[1].trim();
            const pargana = endMatch[2].trim();
            const beforeCode = line.slice(0, endMatch.index).trim();
            const nameMatch = beforeCode.match(/^(.*)\(([^()]+)\)\s*$/);
            const gramName = nameMatch ? nameMatch[2].trim() : beforeCode;

            if (!gramsObj[gramName]) {
                gramsObj[gramName] = {
                    gramCode: code,
                    pargana: pargana,
                    fasliYear: "1428-1433 (01 जुलाई 2020 से 30 जून 2026)",
                    bhag: "1",
                    khatas: {}
                };
            } else if (!gramsObj[gramName].pargana) {
                gramsObj[gramName].pargana = pargana;
            }
        }
    }
    delete gramsObj._raw;
}

function loadJilaList() {
    const jilaUl = document.getElementById('list-jila');
    jilaUl.innerHTML = "";
    document.getElementById('filter-jila').value = "";
    document.getElementById('filter-tehsil').value = "";
    document.getElementById('filter-gram').value = "";
    document.getElementById('list-tehsil').innerHTML = '<li class="placeholder-text">पहले जनपद चुनें...</li>';
    document.getElementById('list-gram').innerHTML = '<li class="placeholder-text">पहले तहसील चुनें...</li>';

    Object.keys(bhulekhDatabase).sort().forEach(jila => {
        const li = document.createElement('li');
        li.innerText = jila;
        li.onclick = () => selectJila(jila, li);
        jilaUl.appendChild(li);
    });
}

function selectJila(jila, element) {
    currentJila = jila;
    highlightSelection('list-jila', element);

    const tehsilUl = document.getElementById('list-tehsil');
    tehsilUl.innerHTML = "";
    document.getElementById('filter-tehsil').value = "";
    document.getElementById('filter-gram').value = "";
    document.getElementById('list-gram').innerHTML = '<li class="placeholder-text">पहले तहसील चुनें...</li>';

    Object.keys(bhulekhDatabase[jila]).forEach(tehsil => {
        const li = document.createElement('li');
        li.innerText = tehsil;
        li.onclick = () => selectTehsil(tehsil, li);
        tehsilUl.appendChild(li);
    });
}

function selectTehsil(tehsil, element) {
    currentTehsil = tehsil;
    highlightSelection('list-tehsil', element);

    ensureParsedGrams(currentJila, tehsil);

    const gramUl = document.getElementById('list-gram');
    gramUl.innerHTML = "";
    document.getElementById('filter-gram').value = "";

    const gramsObj = bhulekhDatabase[currentJila][tehsil];
    const gramKeys = (gramsObj._orderedKeys || Object.keys(gramsObj)).filter(
        k => k !== "_raw" && k !== "_orderedKeys" && gramsObj[k]
    );

    if (gramKeys.length === 0) {
        gramUl.innerHTML = '<li class="placeholder-text">इस तहसील में अभी ग्राम डेटा जोड़ा जा रहा है...</li>';
        return;
    }

    gramKeys.forEach(gram => {
        const gramData = gramsObj[gram];
        const parganaText = gramData.pargana ? ` | परगना: ${gramData.pargana}` : '';
        const li = document.createElement('li');
        li.innerText = `${gram} (कोड: ${gramData.gramCode}${parganaText})`;
        li.onclick = () => selectGram(gram, li);
        gramUl.appendChild(li);
    });
}

function selectGram(gram, element) {
    currentGram = gram;
    highlightSelection('list-gram', element);

    const gramData = bhulekhDatabase[currentJila][currentTehsil][currentGram];
    const parganaInfo = gramData.pargana ? ` | परगना: <b>${gramData.pargana}</b>` : '';
    document.getElementById('location-summary').innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <div>
                <b>चयनित विवरण:</b> जनपद: <b>${currentJila}</b> | तहसील: <b>${currentTehsil}</b>${parganaInfo} | ग्राम: <b>${currentGram}</b> | ग्राम कोड: <b>${gramData.gramCode}</b>
            </div>
            <button onclick="history.back()" style="background:#546e7a; color:white; border:none; padding:6px 12px; border-radius:4px; cursor:pointer; font-weight:bold;">&laquo; ग्राम बदलें</button>
        </div>
    `;
    document.getElementById('search-matches').innerHTML = "";
    showPage('page-search', true);
}

function highlightSelection(ulId, activeLi) {
    document.querySelectorAll(`#${ulId} li`).forEach(li => li.classList.remove('selected'));
    activeLi.classList.add('selected');
}

function switchTab(tabName, btn) {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-${tabName}`).classList.add('active');
    document.getElementById('search-matches').innerHTML = "";
}

function searchByKhata() {
    const query = document.getElementById('input-khata').value.trim().replace(/^0+/, '');
    const gramData = bhulekhDatabase[currentJila][currentTehsil][currentGram];
    const matchesDiv = document.getElementById('search-matches');

    if (gramData.khatas && gramData.khatas[query]) {
        renderKhatauniSheet(gramData, gramData.khatas[query]);
    } else {
        const available = gramData.khatas && Object.keys(gramData.khatas).length > 0 ? Object.keys(gramData.khatas).join(', ') : 'कोई नहीं';
        matchesDiv.innerHTML = `<p style="color:red; font-weight:bold;">त्रुटि: इस ग्राम में खाता संख्या "${query}" उपलब्ध नहीं है। (उपलब्ध खाते: ${available})</p>`;
    }
}

function searchByGata() {
    const query = document.getElementById('input-gata').value.trim();
    const gramData = bhulekhDatabase[currentJila][currentTehsil][currentGram];
    const matchesDiv = document.getElementById('search-matches');
    matchesDiv.innerHTML = "";

    let found = false;
    if (gramData.khatas) {
        Object.values(gramData.khatas).forEach(khata => {
            const hasGata = khata.gatas.some(g => g.gataNo === query);
            if (hasGata) {
                found = true;
                addMatchCard(gramData, khata, `गाटा संख्या: ${query}`);
            }
        });
    }

    if (!found) {
        matchesDiv.innerHTML = `<p style="color:red; font-weight:bold;">त्रुटि: गाटा संख्या "${query}" नहीं मिली।</p>`;
    }
}

function searchByName() {
    const query = document.getElementById('input-name').value.trim();
    const gramData = bhulekhDatabase[currentJila][currentTehsil][currentGram];
    const matchesDiv = document.getElementById('search-matches');
    matchesDiv.innerHTML = "";

    if (!query) return;

    let found = false;
    if (gramData.khatas) {
        Object.values(gramData.khatas).forEach(khata => {
            const hasName = khata.khatedars.some(name => name.includes(query));
            if (hasName) {
                found = true;
                addMatchCard(gramData, khata, `खातेदार: ${khata.khatedars[0]}`);
            }
        });
    }

    if (!found) {
        matchesDiv.innerHTML = `<p style="color:red; font-weight:bold;">त्रुटि: "${query}" नाम से कोई खातेदार नहीं मिला।</p>`;
    }
}

function addMatchCard(gramData, khata, subtitle) {
    const matchesDiv = document.getElementById('search-matches');
    const div = document.createElement('div');
    div.className = 'match-item';
    div.innerHTML = `
        <div>
            <strong>खाता संख्या: ${khata.khataNumber}</strong> — ${subtitle}
        </div>
        <button class="view-nakal-btn">उद्धरण देखें</button>
    `;
    div.querySelector('button').onclick = () => renderKhatauniSheet(gramData, khata);
    matchesDiv.appendChild(div);
}

function renderKhatauniSheet(gramData, khata) {
    let totalArea = 0;
    let totalLagan = 0;

    khata.gatas.forEach(g => {
        totalArea += parseFloat(g.areaHectare) || 0;
        totalLagan += parseFloat(g.lagan) || 0;
    });

    const khatedarHTML = khata.khatedars.map((k, idx) => `${idx + 1}) ${k}`).join('<br><br>');
    const gataNoHTML = khata.gatas.map(g => g.gataNo).join('<br>');
    const areaHTML = khata.gatas.map(g => g.areaHectare).join('<br>');
    const aadeshHTML = khata.aadesh.map(a => `<p style="margin-bottom:8px;">• ${a}</p>`).join('');
    const parganaLabel = gramData.pargana ? `${gramData.pargana} / ${currentTehsil}` : currentTehsil;

    const html = `
        <div class="khatauni-top-title">
            <h2>उद्धरण खतौनी (प्रमाणित प्रतिलिपि)</h2>
            <p>प्रपत्र क-11 (अधिकार अभिलेख)</p>
        </div>

        <table class="meta-table">
            <tr>
                <td><b>ग्राम का नाम:</b> ${currentGram}</td>
                <td><b>परगना / तहसील:</b> ${parganaLabel}</td>
                <td><b>जनपद:</b> ${currentJila}</td>
                <td><b>फसली वर्ष:</b> ${gramData.fasliYear}</td>
            </tr>
            <tr>
                <td><b>ग्राम कोड:</b> ${gramData.gramCode}</td>
                <td><b>भाग:</b> ${gramData.bhag}</td>
                <td colspan="2"><b>खाता संख्या:</b> <span style="font-size:16px; font-weight:bold; color:#0b3d91;">${khata.khataNumber}</span></td>
            </tr>
            <tr>
                <td colspan="4"><b>श्रेणी:</b> ${khata.shreni}</td>
            </tr>
        </table>

        <table class="main-khatauni-table">
            <thead>
                <tr>
                    <th style="width: 8%;">खाता संख्या</th>
                    <th style="width: 28%;">खातेदार का नाम / पिता या पति का नाम / निवास स्थान</th>
                    <th style="width: 10%;">भौमिक अधिकार प्रारम्भ होने का वर्ष</th>
                    <th style="width: 10%;">खसरा / गाटा संख्या</th>
                    <th style="width: 10%;">क्षेत्रफल (हेक्टेयर में)</th>
                    <th style="width: 8%;">खातेदार द्वारा देय मालगुजारी या लगान</th>
                    <th style="width: 26%;">आदेश / नामांतरण / बैनामा एवं टिप्पणी का विवरण</th>
                </tr>
                <tr class="col-num-row">
                    <th>1</th>
                    <th>2</th>
                    <th>3</th>
                    <th>4</th>
                    <th>5</th>
                    <th>6</th>
                    <th>7-13 (आदेश एवं टिप्पणी)</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td style="text-align:center; font-weight:bold;">${khata.khataNumber}</td>
                    <td>${khatedarHTML}</td>
                    <td style="text-align:center;">1425 फ.</td>
                    <td style="text-align:center; font-weight:bold;">${gataNoHTML}</td>
                    <td style="text-align:right;">${areaHTML}</td>
                    <td style="text-align:right;">${totalLagan.toFixed(2)}</td>
                    <td style="font-size:13px; line-height:1.4;">${aadeshHTML}</td>
                </tr>
                <tr style="background:#f9f9f9; font-weight:bold;">
                    <td colspan="3" style="text-align:right;">कुल गाटे: ${khata.gatas.length}</td>
                    <td style="text-align:center;">योग:</td>
                    <td style="text-align:right;">${totalArea.toFixed(4)} हे.</td>
                    <td style="text-align:right;">${totalLagan.toFixed(2)}</td>
                    <td></td>
                </tr>
            </tbody>
        </table>

        <div class="aadesh-bottom-box">
            <h4>आदेश / बैनामा / नामांतरण का विस्तृत विवरण (नोट):</h4>
            <div style="font-size:13.5px; line-height:1.5;">${aadeshHTML}</div>
        </div>
    `;

    document.getElementById('khatauni-output').innerHTML = html;
    showPage('page-result', true);
}

// ==========================================
// 2. REPORT PAGES (DISTRICT, TEHSIL, PARGANA, LAND TYPES)
// ==========================================
function filterReportTable() {
    const q = document.getElementById("report-search-input").value.toLowerCase().trim();
    const rows = document.querySelectorAll("#report-data-table tbody tr");
    rows.forEach(row => {
        row.style.display = row.innerText.toLowerCase().includes(q) ? "" : "none";
    });
}

function openReportPage(type) {
    if (type === "govt_login") {
        if (typeof window.openTehsilLoginPage === "function") {
            window.openTehsilLoginPage();
        }
        return;
    }

    const container = document.getElementById("report-container");
    let html = "";

    if (type === "districts") {
        const jilas = Object.keys(bhulekhDatabase).sort();
        let rows = jilas.map((jila, idx) => `
            <tr>
                <td style="text-align:center;">${idx + 1}</td>
                <td>${jila}</td>
                <td style="text-align:center;">${Object.keys(bhulekhDatabase[jila]).length} तहसील</td>
            </tr>
        `).join("");

        html = `
            <div class="report-banner-bar">Uttar Pradesh District List</div>
            <div class="report-toolbar">
                <button class="report-back-btn" onclick="goHome()">&larr; Back</button>
                <input type="text" id="report-search-input" class="report-search" placeholder="🔍 जनपद खोजें..." onkeyup="filterReportTable()">
                <div class="report-count">कुल जनपदों की संख्या :- <b>${jilas.length}</b></div>
            </div>
            <div class="report-table-wrap">
                <table class="report-table" id="report-data-table">
                    <thead>
                        <tr>
                            <th style="width:12%;">Serial No.</th>
                            <th style="width:58%;">District Name (जनपद का नाम)</th>
                            <th style="width:30%;">तहसीलों की संख्या</th>
                        </tr>
                    </thead>
                    <tbody>${rows}</tbody>
                </table>
            </div>
        `;
    } else if (type === "tehsils") {
        let rows = "";
        let count = 0;
        Object.keys(bhulekhDatabase).sort().forEach(jila => {
            Object.keys(bhulekhDatabase[jila]).forEach(tehsil => {
                count++;
                rows += `
                    <tr>
                        <td style="text-align:center;">${count}</td>
                        <td>${jila}</td>
                        <td>${tehsil}</td>
                    </tr>
                `;
            });
        });

        html = `
            <div class="report-banner-bar">Uttar Pradesh Tehsil List</div>
            <div class="report-toolbar">
                <button class="report-back-btn" onclick="goHome()">&larr; Back</button>
                <input type="text" id="report-search-input" class="report-search" placeholder="🔍 जनपद या तहसील खोजें..." onkeyup="filterReportTable()">
                <div class="report-count">कुल तहसीलों की संख्या :- <b>${count}</b></div>
            </div>
            <div class="report-table-wrap">
                <table class="report-table" id="report-data-table">
                    <thead>
                        <tr>
                            <th style="width:12%;">Serial No.</th>
                            <th style="width:44%;">District Name (जनपद)</th>
                            <th style="width:44%;">Tehsil Name (तहसील)</th>
                        </tr>
                    </thead>
                    <tbody>${rows}</tbody>
                </table>
            </div>
        `;
    } else if (type === "parganas") {
        let rows = "";
        let count = 0;
        Object.keys(bhulekhDatabase).sort().forEach(jila => {
            Object.keys(bhulekhDatabase[jila]).forEach(tehsil => {
                ensureParsedGrams(jila, tehsil);
                const gramsObj = bhulekhDatabase[jila][tehsil];
                const parganaSet = new Set();
                Object.values(gramsObj).forEach(g => {
                    if (g && g.pargana) parganaSet.add(g.pargana);
                });
                if (parganaSet.size > 0) {
                    parganaSet.forEach(p => {
                        count++;
                        rows += `
                            <tr>
                                <td style="text-align:center;">${count}</td>
                                <td>${jila}</td>
                                <td>${tehsil}</td>
                                <td>${p}</td>
                            </tr>
                        `;
                    });
                } else {
                    count++;
                    rows += `
                        <tr>
                            <td style="text-align:center;">${count}</td>
                            <td>${jila}</td>
                            <td>${tehsil}</td>
                            <td>${tehsil}</td>
                        </tr>
                    `;
                }
            });
        });

        html = `
            <div class="report-banner-bar">Uttar Pradesh Pargana List</div>
            <div class="report-toolbar">
                <button class="report-back-btn" onclick="goHome()">&larr; Back</button>
                <input type="text" id="report-search-input" class="report-search" placeholder="🔍 जिला, तहसील या परगना खोजें..." onkeyup="filterReportTable()">
                <div class="report-count">कुल परगना प्रविष्टियां :- <b>${count}</b></div>
            </div>
            <div class="report-table-wrap">
                <table class="report-table" id="report-data-table">
                    <thead>
                        <tr>
                            <th style="width:10%;">Serial No.</th>
                            <th style="width:30%;">District Name</th>
                            <th style="width:30%;">Tehsil Name</th>
                            <th style="width:30%;">Pargana Name</th>
                        </tr>
                    </thead>
                    <tbody>${rows}</tbody>
                </table>
            </div>
        `;
    } else if (type === "land_types") {
        const landTypes = [
            { sr: 1, shreni: "1", desc: "ऐसी भूमि, जिसमें सरकार अथवा गाँवसभा या अन्य स्थानीय अधिकारीकी जिसे 1950 ई. के उ. प्र. ज. वि. एवं भू. व्य. अधि. की धारा 117 - क के अधीन भूमि का प्रबन्ध सौंपा गया हो, खेती करता हो।", code: "11" },
            { sr: 2, shreni: "1-क", desc: "भूमि जो संक्रमणीय भूमिधरों के अधिकार में हो।", code: "12" },
            { sr: 3, shreni: "1क(क)", desc: "रिक्त", code: "13" },
            { sr: 4, shreni: "1-ख", desc: "ऐसी भूमि जो गवर्नमेंट ग्रांट एक्ट के अन्तर्गत व्यक्तियों के पारा हो।", code: "14" },
            { sr: 5, shreni: "2", desc: "भूमि जो असंक्रमणीय भूमिधरों के अधिकार में हो।", code: "21" },
            { sr: 6, shreni: "3", desc: "भूमि जो असामियों के अध्यासन या अधिकार में हो।", code: "31" },
            { sr: 7, shreni: "4", desc: "भूमि जो उस दशा में बिना आगम के अध्यासीनों के अधिकार में हो जब खसरे के स्तम्भ 4 में पहले से ही किसी व्यक्ति का नाम अभिलिखित न हो।", code: "41" },
            { sr: 8, shreni: "5-1", desc: "कृषि योग्य भूमि - नई परती (परती जदीद)।", code: "51" },
            { sr: 9, shreni: "5-2", desc: "कृषि योग्य भूमि - पुरानी परती (परती कदीम)।", code: "52" },
            { sr: 10, shreni: "5-3", desc: "कृषि योग्य बंजर भूमि।", code: "53" },
            { sr: 11, shreni: "6-1", desc: "अकृषिक भूमि - जलमग्न भूमि (नदी, तालाब, पोखर, नहर आदि)।", code: "61" },
            { sr: 12, shreni: "6-2", desc: "अकृषिक भूमि - स्थल, सड़कें, रेलवे, भवन और ऐसी दूसरी भूमियां जो अकृषिक उपयोगों के काम में लायी जाती हों।", code: "62" },
            { sr: 13, shreni: "6-3", desc: "कब्रिस्तान और श्मशान (मरघट)।", code: "63" },
            { sr: 14, shreni: "6-4", desc: "जो अन्य कारणों से अकृषिक हो (पहाड़, ऊसर, रेती आदि)।", code: "64" }
        ];

        const rows = landTypes.map(item => `
            <tr>
                <td style="text-align:center;">${item.sr}</td>
                <td style="text-align:center; font-weight:bold;">${item.shreni}</td>
                <td>${item.desc}</td>
                <td style="text-align:center; font-weight:bold;">${item.code}</td>
            </tr>
        `).join("");

        html = `
            <div class="report-banner-bar">उत्तर प्रदेश - भूमि प्रकार सूची</div>
            <div class="report-toolbar">
                <button class="report-back-btn" onclick="goHome()">&larr; Back</button>
                <input type="text" id="report-search-input" class="report-search" placeholder="🔍 श्रेणी या विवरण खोजें..." onkeyup="filterReportTable()">
                <button class="report-print-btn" onclick="window.print()">🖨️ Print</button>
            </div>
            <div class="report-table-wrap">
                <table class="report-table" id="report-data-table">
                    <thead>
                        <tr>
                            <th style="width:8%;">क्रम स.</th>
                            <th style="width:12%;">भूमि प्रकार</th>
                            <th style="width:62%;">भूमि प्रकार का विवरण</th>
                            <th style="width:18%;">भूमि प्रकार का कोड<br>(गाटा यूनिक कोड का 15-16 अंक)</th>
                        </tr>
                    </thead>
                    <tbody>${rows}</tbody>
                </table>
            </div>
        `;
    } else if (type === "cyber_guidelines") {
        html = `
            <div class="report-banner-bar">उत्तर प्रदेश साइबर सिक्योरिटी गाइडलाइन्स</div>
            <div class="report-toolbar">
                <button class="report-back-btn" onclick="goHome()">&larr; Back</button>
            </div>
            <div class="about-portal-box">
                <h3 style="color:#0b3d91; margin-bottom:12px;">नागरिकों के लिए आवश्यक साइबर सुरक्षा निर्देश:</h3>
                <ul style="padding-left:20px; line-height:1.8;">
                    <li>भूलेख पोर्टल पर अपनी खतौनी या भूमि विवरण देखते समय किसी भी अनधिकृत थर्ड-पार्टी वेबसाइट पर अपना व्यक्तिगत डेटा दर्ज न करें।</li>
                    <li>राजस्व विभाग द्वारा कभी भी फोन या मैसेज के माध्यम से पासवर्ड या OTP नहीं मांगा जाता है।</li>
                    <li>सार्वजनिक कंप्यूटर या जनसेवा केंद्र पर कार्य समाप्त करने के बाद ब्राउज़र टैब अवश्य बंद करें।</li>
                </ul>
            </div>
        `;
    }

    container.innerHTML = html;
    showPage("page-report", true);
}

// ==========================================
// 3. UNIFIED VIP PORTAL (LOGIN, DASHBOARD, STAY, TRANSFER, RELEASE, COURT ORDER & AUDIT LOG)
// ==========================================
(function initUnifiedBhulekhPortal() {
    const LOGIN_USER = "pcsarjun225";
    const LOGIN_PASS = "Arjun@pcs5569M";
    const SAVED_CREDS_KEY = "bhulekh_saved_login_credentials_v1";
    const AUDIT_LOGS_KEY = "bhulekh_tehsil_audit_logs_v1";
    const PHOTO_DATA_KEY = "bhulekh_officer_photo_v1";
    const VIP_BANNER_TEXT = "LOGIN PAGE FORMER PCS ARJUN MAURYA / IAAS ARJUN MAURYA UNDER SECRETARIAT";

    let capCode = "H4YA29";
    let loggedIn = false;

    // 1. होम पेज पर किसान-खेत हीरो बैनर लगाना
    function enhanceHomeKisanBanner() {
        const hero = document.querySelector(".hero-banner");
        if (!hero || hero.classList.contains("kisan-hero-enhanced")) return;
        hero.classList.add("kisan-hero-enhanced");
        const svgMarkup = `
            <svg class="kisan-hero-svg-bg" viewBox="0 0 1440 360" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="#0ea5e9"/>
                        <stop offset="55%" stop-color="#bae6fd"/>
                        <stop offset="100%" stop-color="#fef9c3"/>
                    </linearGradient>
                    <linearGradient id="fieldGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="#4d7c0f"/>
                        <stop offset="50%" stop-color="#15803d"/>
                        <stop offset="100%" stop-color="#14532d"/>
                    </linearGradient>
                </defs>
                <rect width="1440" height="360" fill="url(#skyGrad)"/>
                <circle cx="1220" cy="70" r="38" fill="#fde047" opacity="0.85"/>
                <path d="M0 190 Q240 130 520 185 T1040 175 T1440 185 L1440 360 L0 360 Z" fill="#84cc16" opacity="0.75"/>
                <g stroke="#ffffff" stroke-width="3" fill="none" opacity="0.9">
                    <line x1="170" y1="185" x2="170" y2="95"/>
                    <line x1="170" y2="95" x2="145" y2="75"/>
                    <line x1="170" y2="95" x2="195" y2="78"/>
                    <line x1="250" y1="190" x2="250" y2="112"/>
                    <line x1="250" y2="112" x2="228" y2="95"/>
                    <line x1="250" y2="112" x2="272" y2="96"/>
                </g>
                <g fill="#1e3a8a" stroke="#e2e8f0" stroke-width="1.5" opacity="0.92">
                    <polygon points="320,185 375,185 365,205 310,205"/>
                    <polygon points="385,185 440,185 430,205 375,205"/>
                </g>
                <path d="M0 205 Q720 165 1440 205 L1440 360 L0 360 Z" fill="url(#fieldGrad)"/>
                <g stroke="#86efac" stroke-width="3" stroke-dasharray="12 8" opacity="0.7">
                    <line x1="560" y1="200" x2="260" y2="360"/>
                    <line x1="640" y1="198" x2="460" y2="360"/>
                    <line x1="720" y1="196" x2="680" y2="360"/>
                    <line x1="800" y1="198" x2="900" y2="360"/>
                    <line x1="880" y1="200" x2="1140" y2="360"/>
                </g>
                <g transform="translate(1060, 178)" fill="#dc2626">
                    <rect x="20" y="14" width="52" height="26" rx="4"/>
                    <rect x="44" y="0" width="26" height="18" rx="2" fill="#fee2e2"/>
                    <circle cx="26" cy="42" r="11" fill="#1e293b" stroke="#cbd5e1" stroke-width="3"/>
                    <circle cx="64" cy="39" r="16" fill="#1e293b" stroke="#cbd5e1" stroke-width="4"/>
                </g>
            </svg>
        `;
        hero.insertAdjacentHTML("afterbegin", svgMarkup);
    }

    enhanceHomeKisanBanner();
    window.addEventListener("load", enhanceHomeKisanBanner);

    // 2. सेव्ड पासवर्ड व ऑडिट लॉग हेल्पर्स
    function esc(s) {
        return (s || "").toString()
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function getSavedCreds() {
        try {
            const arr = JSON.parse(localStorage.getItem(SAVED_CREDS_KEY) || "[]");
            return Array.isArray(arr) ? arr : [];
        } catch (e) {
            return [];
        }
    }

    function saveCred(userId, password) {
        if (!userId || !password) return;
        const list = getSavedCreds().filter(x => x.userId !== userId);
        list.unshift({ userId, password });
        try {
            localStorage.setItem(SAVED_CREDS_KEY, JSON.stringify(list.slice(0, 10)));
        } catch (e) {}
    }

    function removeCred(userId) {
        const list = getSavedCreds().filter(x => x.userId !== userId);
        try {
            localStorage.setItem(SAVED_CREDS_KEY, JSON.stringify(list));
        } catch (e) {}
    }

    function readAuditLogs() {
        try {
            const arr = JSON.parse(localStorage.getItem(AUDIT_LOGS_KEY) || "[]");
            return Array.isArray(arr) ? arr : [];
        } catch (e) {
            return [];
        }
    }

    function writeAuditLogs(list) {
        try {
            localStorage.setItem(AUDIT_LOGS_KEY, JSON.stringify(list.slice(0, 100)));
        } catch (e) {}
    }

    function addAuditLog(action, summary, status) {
        const logs = readAuditLogs();
        logs.unshift({
            time: new Date().toLocaleString("hi-IN", {
                day: "2-digit", month: "2-digit", year: "numeric",
                hour: "2-digit", minute: "2-digit", second: "2-digit"
            }),
            action: action || "प्रविष्टि",
            summary: summary || "-",
            status: status || "दर्ज किया गया"
        });
        writeAuditLogs(logs);
        renderAuditTableIntoDom();
    }

    function badgeClassFor(action) {
        const a = (action || "").toLowerCase();
        if (a.includes("stay")) return "audit-badge-stay";
        if (a.includes("transfer")) return "audit-badge-transfer";
        if (a.includes("release")) return "audit-badge-release";
        return "audit-badge-other";
    }

    function renderAuditTableIntoDom() {
        const panel = document.getElementById("tehsil-audit-log-panel");
        if (!panel) return;
        const logs = readAuditLogs();
        const rowsHTML = logs.length
            ? logs.map((item, idx) => `
                <tr>
                    <td style="text-align:center;">${idx + 1}</td>
                    <td style="white-space:nowrap;">${esc(item.time)}</td>
                    <td><span class="audit-badge ${badgeClassFor(item.action)}">${esc(item.action)}</span></td>
                    <td>${esc(item.summary)}</td>
                    <td><b>${esc(item.status)}</b></td>
                </tr>
            `).join("")
            : `<tr><td colspan="5" style="text-align:center; color:#64748b; padding:16px;">अभी कोई प्रविष्टि दर्ज नहीं हुई है। Stay, Transfer, Release, Court Order या अन्य विकल्प में प्रविष्टि करते ही यहाँ लाइव सूची दिखेगी।</td></tr>`;

        panel.innerHTML = `
            <div class="audit-log-header">
                <h4>रियल-टाइम लॉग / ऑडिट हिस्ट्री (Live Audit Trail)</h4>
                <button type="button" class="audit-clear-btn" id="audit-clear-history-btn">लॉग साफ़ करें</button>
            </div>
            <div class="audit-table-wrap">
                <table class="audit-table">
                    <thead>
                        <tr>
                            <th style="width:6%;">क्र.</th>
                            <th style="width:20%;">Time (समय)</th>
                            <th style="width:18%;">Action / सेवा</th>
                            <th style="width:36%;">विवरण / स्थान व संख्या</th>
                            <th style="width:20%;">Status (स्थिति)</th>
                        </tr>
                    </thead>
                    <tbody>${rowsHTML}</tbody>
                </table>
            </div>
        `;
        const clr = document.getElementById("audit-clear-history-btn");
        if (clr) {
            clr.onclick = function () {
                writeAuditLogs([]);
                renderAuditTableIntoDom();
            };
        }
    }

    // 3. सभी गाटा व खाता संख्याओं (922, 951, 953, 910, 912, 909, 943, 954, 914, 1166 (झ)) का रिकॉर्ड बैंक
    const SEMARI_ALL_RECORDS = {
        "954": {
            khataNumber: "954",
            shreni: "1-क/भूमि जो संक्रमणीय भूमिधरों के अधिकार में हो।",
            khatedars: ["के लाशनाथ", "1) लाशनाथ / के दारनाथ / नि. ग्राम असवा", "2) प्रभावतीदेवी / भगवतीप्रसाद / नि. ग्राम", "3) सुशीलादेवी / नन्दलाल / नि. ग्राम", "4) कृष्ण कुमार / शिवसरन / नि. ग्राम", "5) प्रकाश कुमार / शिवसरन / नि. ग्राम", "6) महेन्द्र कुमार / शिवसरन / नि. ग्राम"],
            gatas: [{ gataNo: "954", areaHectare: "0.599000", lagan: "14.80" }],
            aadesh: [
                "यूनिक कोड: 2012930954000012 | भौमिक अधिकार प्रारम्भ होने का वर्ष: 1391फ",
                "गाटा संख्या 954 पर अभ्युक्ति एवं पूर्व आदेशों का विवरण अभिलेखानुसार दर्ज।"
            ]
        },
        "137": {
            khataNumber: "00137",
            shreni: "1-क/भूमि जो संक्रमणीय भूमिधरों के अधिकार में हो।",
            khatedars: ["1) कैलाशंकर / केदारनाथ / असवां", "2) मुरतादेवी / राजदेव / नि. ग्राम", "3) रामकरन / माताप्रसाद / नि. ग्राम", "4) रामचन्दर / माताप्रसाद / नि. ग्राम"],
            gatas: [{ gataNo: "953", areaHectare: "0.870000", lagan: "21.50" }],
            aadesh: [
                "यूनिक कोड: 2012930953000012 | भौमिक अधिकार प्रारम्भ होने का वर्ष: 1391फ",
                "आदेशानुसार न्यायालय तहसीलदार महोदय, मछलीशहर, वाद संख्या T202559645236512 दिनांक 23.06.2025 के अनुसार खाता संख्या 910, 912, 909, 943, 922, 953 एवं 951 में श्री रामचन्द्र मौर्य पुत्र माता प्रसाद के साथ उनके पुत्र नवीन कुमार मौर्य का नाम 1/2-1/2 हिस्से में सहखातेदार संक्रमणीय भूमिधर दर्ज।",
                "आदेशानुसार माननीय उच्च न्यायालय, इलाहाबाद के न्यायमूर्ति श्री संजीव कुमार द्वारा दिनांक 11.12.2026 को पारित आदेश के अनुपालन में वाद संख्या T2026798452589 के अनुसार खाता संख्या 953 (0.8700 हे०) में श्री नवीन कुमार मौर्य पुत्र रामचन्द्र मौर्य का नाम बतौर खातेदार दर्ज। आदेश से तहसीलदार मछलीशहर जौनपुर उत्तर प्रदेश।"
            ]
        },
        "570": {
            khataNumber: "00570",
            shreni: "1-क/भूमि जो संक्रमणीय भूमिधरों के अधिकार में हो।",
            khatedars: ["1) रामकरन, रामचन्दर / माताप्रसाद / नि. ग्राम", "2) एस0के0माडर्न हाईस्कूल एव इण्टरमीडिएट कालेज / सेमरी"],
            gatas: [{ gataNo: "943", areaHectare: "0.583000", lagan: "18.20" }],
            aadesh: [
                "यूनिक कोड: 2012930943000012 | वाद संख्या T202559645236512 दिनांक 23.06.2025 के अनुसार श्री नवीन कुमार मौर्य पुत्र रामचन्द्र मौर्य का नाम सहखातेदार संक्रमणीय भूमिधर दर्ज।"
            ]
        },
        "31": {
            khataNumber: "00031",
            shreni: "1-क/भूमि जो संक्रमणीय भूमिधरों के अधिकार में हो।",
            khatedars: ["1) अमित कुमार / कृष्ण कुमार / नि. ग्राम", "2) अतुल कुमार / कृष्ण कुमार / नि. ग्राम", "3) गायत्री देवी / कृष्ण कुमार / नि. ग्राम", "4) रामनरेश / माता प्रसाद / नि. ग्राम", "5) रामचन्द्रर / माता प्रसाद / नि. ग्राम", "6) बाकेलाल / माता प्रसाद / नि. ग्राम", "7) रामकरन / माता प्रसाद / नि. ग्राम"],
            gatas: [{ gataNo: "909", areaHectare: "0.417000", lagan: "10.40" }],
            aadesh: [
                "यूनिक कोड: 2012930009090112 | धारा 38(6) संशोधन एवं वाद संख्या T202559645236512 दिनांक 23.06.2025 के अनुसार नवीन कुमार मौर्य का नाम सहखातेदार दर्ज।"
            ]
        },
        "32": {
            khataNumber: "00032",
            shreni: "1-क/भूमि जो संक्रमणीय भूमिधरों के अधिकार में हो।",
            khatedars: ["1) अमित कुमार / कृष्ण कुमार / नि. ग्राम", "2) अतुल कुमार / कृष्ण कुमार / नि. ग्राम", "3) गायत्री देवी / कृष्ण कुमार / नि. ग्राम", "4) रामनरेश / माता प्रसाद / नि. ग्राम", "5) रामचन्द्रर / माता प्रसाद / नि. ग्राम", "6) बाकेलाल / माता प्रसाद / नि. ग्राम", "7) रामकरन / माता प्रसाद / नि. ग्राम"],
            gatas: [{ gataNo: "912", areaHectare: "0.700000", lagan: "20.00" }],
            aadesh: [
                "यूनिक कोड: 2012930009120112 | धारा 38(6) संशोधन एवं वाद संख्या T202559645236512 दिनांक 23.06.2025 के अनुसार नवीन कुमार मौर्य का नाम सहखातेदार दर्ज।"
            ]
        },
        "569": {
            khataNumber: "00569",
            shreni: "1-क/भूमि जो संक्रमणीय भूमिधरों के अधिकार में हो।",
            khatedars: ["1) राम करन / माता प्रसाद / नि. ग्राम", "7) राम नरेश / माता प्रसाद / नि. ग्राम", "9) राम चन्दर / माता प्रसाद / नि. ग्राम", "12) अमित कुमार / कृष्ण कुमार / नि. ग्राम"],
            gatas: [{ gataNo: "910", areaHectare: "0.170000", lagan: "4.20" }],
            aadesh: [
                "यूनिक कोड: 2012930910000012 | वाद संख्या T202014360303197 (सुनीता देवी व गीता देवी सहखातेदार) एवं वाद संख्या T202559645236512 (नवीन कुमार मौर्य सहखातेदार) दर्ज।"
            ]
        },
        "565": {
            khataNumber: "00565",
            shreni: "1-क/भूमि जो संक्रमणीय भूमिधरों के अधिकार में हो।",
            khatedars: ["1) रामअनुज उर्फ ओमकारनाथ / राजनरायन / नि. ग्राम"],
            gatas: [{ gataNo: "914", areaHectare: "0.008000", lagan: "0.20" }],
            aadesh: ["यूनिक कोड: 2012930914000012 | भौमिक अधिकार प्रारम्भ होने का वर्ष: 1391फ"]
        },
        "29": {
            khataNumber: "00029",
            shreni: "1-क/भूमि जो संक्रमणीय भूमिधरों के अधिकार में हो।",
            khatedars: ["1) अमित कुमार / कृष्ण कुमार / नि. ग्राम", "4) रामकरन / माताप्रसाद / नि. ग्राम", "5) रामनरेश / माताप्रसाद / नि. ग्राम", "7) रामचन्दर / माताप्रसाद / नि. ग्राम"],
            gatas: [{ gataNo: "951", areaHectare: "0.518000", lagan: "12.80" }],
            aadesh: [
                "यूनिक कोड: 2012930951000012 | वाद संख्या T202014360303197 एवं वाद संख्या T202559645236512 के अनुसार सहखातेदार प्रविष्टियां दर्ज।"
            ]
        },
        "30": {
            khataNumber: "00030",
            shreni: "1-क/भूमि जो संक्रमणीय भूमिधरों के अधिकार में हो।",
            khatedars: ["1) अमित कुमार / कृष्ण कुमार / नि. ग्राम", "2) अतुल कुमार / कृष्ण कुमार / नि. ग्राम", "3) गायत्री देवी / कृष्ण कुमार / नि. ग्राम", "4) रामनरेश / माता प्रसाद / नि. ग्राम", "5) राम चन्दर / माता प्रसाद / नि. ग्राम", "6) बाके लाल / माता प्रसाद / नि. ग्राम", "15) एस के मार्डन इण्टरमीडिए कालेज / सेमरी / नि० जंघही"],
            gatas: [{ gataNo: "922", areaHectare: "0.559000", lagan: "41.40" }],
            aadesh: [
                "यूनिक कोड: 2012930922000012 | वाद संख्या T202014360303197 एवं वाद संख्या T202559645236512 (नवीन कुमार मौर्य सहखातेदार) दर्ज।",
                "आदेशानुसार न्यायालय राजस्व नायब तहसीलदार महोदय, मछलीशहर, वाद संख्या T202654698321000 के अनुसार खाता संख्या 922 में दर्ज SK Modern इंटर कॉलेज का नाम निरस्त करते हुए श्रीमती सुनीता मौर्य पत्नी श्री राकेश कुमार मौर्य का नाम दर्ज तथा खाता संख्या 922 (ख) अंकित किए जाने का आदेश।"
            ]
        },
        "1166 (झ)": {
            khataNumber: "1166 (झ)",
            shreni: "1-क/भूमि जो संक्रमणीय भूमिधरों के अधिकार में हो।",
            khatedars: ["1) रामकरन मौर्य / माता प्रसाद / संरक्षक: श्रीमती आशा देवी मौर्य / नि. ग्राम"],
            gatas: [{ gataNo: "1166 (झ)", areaHectare: "अभिलेखानुसार", lagan: "अभिलेखानुसार" }],
            aadesh: [
                "यूनिक कोड: 2012931166000012 | वाद संख्या T202659864581203 के अनुसार खाता संख्या 1166 (झ) में श्री नवीन कुमार मौर्य पुत्र रामचन्द्र मौर्य का नाम बतौर खातेदार दर्ज। आदेश से सब डिविशन ऑफिसर मछलीशहर जौनपुर उत्तर प्रदेश।"
            ]
        }
    };

    const GATA_TO_KHATA_KEY = {
        "954": "954", "953": "137", "943": "570", "909": "31",
        "912": "32", "910": "569", "914": "565", "951": "29",
        "922": "30", "1166 (झ)": "1166 (झ)"
    };

    function norm(s) {
        return (s || "").toString().trim().replace(/\s+/g, "");
    }

    function cleanCap(s) {
        return (s || "").toString().replace(/\s+/g, "").trim().toUpperCase();
    }

    function makeCap() {
        const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        let out = "";
        for (let i = 0; i < 6; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
        capCode = out;
        const box = document.getElementById("t-cap-box");
        if (box) box.textContent = capCode;
    }

    function lookupRecord(jila, tehsil, gram, num) {
        const raw = (num || "").toString().trim();
        const noZero = raw.replace(/^0+/, "");
        let resolvedTehsil = tehsil;
        let gramData = null;

        if (typeof bhulekhDatabase !== "undefined") {
            const jKey = Object.keys(bhulekhDatabase).find(k => norm(k) === norm(jila));
            if (jKey) {
                const tMap = bhulekhDatabase[jKey];
                const tKey = Object.keys(tMap).find(k => norm(k) === norm(tehsil));
                if (tKey) {
                    resolvedTehsil = tKey;
                    ensureParsedGrams(jKey, tKey);
                    const gMap = tMap[tKey];
                    const gKey = Object.keys(gMap).find(k => norm(k) === norm(gram));
                    if (gKey && gMap[gKey]) gramData = gMap[gKey];
                }
            }
        }

        if (gramData && gramData.khatas) {
            if (gramData.khatas[noZero]) return { gramData, khata: gramData.khatas[noZero], resolvedTehsil };
            if (gramData.khatas[raw]) return { gramData, khata: gramData.khatas[raw], resolvedTehsil };
            for (const k of Object.values(gramData.khatas)) {
                if (Array.isArray(k.gatas) && k.gatas.some(g => norm(g.gataNo) === norm(raw) || norm(g.gataNo) === norm(noZero))) {
                    return { gramData, khata: k, resolvedTehsil };
                }
            }
        }

        const key = SEMARI_ALL_RECORDS[noZero] ? noZero : SEMARI_ALL_RECORDS[raw] ? raw : GATA_TO_KHATA_KEY[raw] || GATA_TO_KHATA_KEY[noZero];
        if (key && SEMARI_ALL_RECORDS[key]) {
            const fallbackGram = gramData && gramData.gramCode ? gramData : {
                gramCode: "201293",
                pargana: "मुंगराबादशाहपुर",
                fasliYear: "01 जुलाई, 2026 से 30 जून, 2027 (1427-1432)",
                bhag: "1"
            };
            return { gramData: fallbackGram, khata: SEMARI_ALL_RECORDS[key], resolvedTehsil };
        }
        return null;
    }

    function previewHTML(jila, tehsil, gram, num) {
        const found = lookupRecord(jila, tehsil, gram, num);
        if (!found) {
            return `<div class="gov-record-preview" style="border-left-color:#c62828; color:#991b1b;">
                <b>अभिलेख सूचना:</b> "${esc(jila)} / ${esc(tehsil)} / ${esc(gram)}" में संख्या "${esc(num)}" का मिलान रिकॉर्ड नहीं मिला (उदाहरण: 922, 951, 953, 910, 912, 909, 943, 954, 914, 1166 (झ))।
            </div>`;
        }
        const kh = found.khata;
        const gText = (kh.gatas || []).map(g => `${g.gataNo} (रकबा: ${g.areaHectare} हे., लगान: ${g.lagan})`).join(", ");
        const kText = (kh.khatedars || []).join(" | ");
        return `<div class="gov-record-preview">
            <div style="color:#0b3d91; font-weight:700; margin-bottom:4px;">संबंधित खतौनी अभिलेख मिला — खाता संख्या: ${esc(kh.khataNumber)} (ग्राम कोड: ${esc(found.gramData.gramCode)})</div>
            <div><b>जनपद:</b> ${esc(jila)} | <b>तहसील:</b> ${esc(found.resolvedTehsil)} | <b>परगना:</b> ${esc(found.gramData.pargana || "-")} | <b>ग्राम:</b> ${esc(gram)}</div>
            <div><b>गाटा विवरण:</b> ${esc(gText || "-")}</div>
            <div><b>खातेदार:</b> ${esc(kText || "-")}</div>
        </div>`;
    }

    // 4. लॉग-इन स्क्रीन (Save Password व Choose Password Autofill सहित)
    function renderLogin() {
        const container = document.getElementById("report-container");
        if (!container) return;

        const savedList = getSavedCreds();
        const savedOptions = savedList.map(
            item => `<option value="${esc(item.userId)}">${esc(item.userId)} (Saved Password)</option>`
        ).join("");

        container.innerHTML = `
            <div class="vip-portal-top-banner">
                <h2>${VIP_BANNER_TEXT}</h2>
                <span>राजस्व परिषद एवं प्रशासनिक अभिलेख पोर्टल — उत्तर प्रदेश शासन</span>
            </div>

            <div class="portal-login-wrapper">
                <div class="portal-login-card">
                    <div class="portal-login-top">
                        <h3>भूलेख - तहसील लॉगिन</h3>
                        <p>राजस्व परिषद, उत्तर प्रदेश</p>
                    </div>
                    <div class="portal-login-body">
                        <div class="saved-cred-bar">
                            <label for="choose-saved-password-select">Choose Password (सेव किया हुआ पासवर्ड चुनें)</label>
                            <div class="saved-cred-row">
                                <select id="choose-saved-password-select" class="saved-cred-select">
                                    <option value="">-- Choose Password / सेव्ड आईडी चुनें --</option>
                                    ${savedOptions}
                                </select>
                                <button type="button" class="saved-cred-del-btn" id="delete-saved-password-btn">हटाएं</button>
                            </div>
                        </div>

                        <div class="portal-field">
                            <label>लॉग-इन आईडी (Login ID)</label>
                            <input type="text" id="t-user" name="username" autocomplete="username" placeholder="Login ID दर्ज करें">
                        </div>

                        <div class="portal-field">
                            <label>पासवर्ड (Password)</label>
                            <input type="password" id="t-pass" name="password" autocomplete="current-password" placeholder="Password दर्ज करें">
                        </div>

                        <div class="portal-field">
                            <label>कैप्चा (Captcha)</label>
                            <div class="portal-captcha-box">
                                <span id="t-cap-box" class="portal-captcha-code">${capCode}</span>
                                <button type="button" class="portal-captcha-btn" id="t-cap-ref">↻ Refresh</button>
                            </div>
                            <input type="text" id="t-cap-in" placeholder="ऊपर दिया गया कैप्चा लिखें" autocomplete="off">
                        </div>

                        <label class="save-pass-checkbox-row">
                            <input type="checkbox" id="save-login-password-checkbox" checked>
                            <span>Save Password (अगली बार Choose Password से ID व Password अपने आप भरें)</span>
                        </label>

                        <button type="button" class="portal-login-btn" id="t-login-btn">लॉग-इन करें</button>
                        <div id="t-login-err" class="portal-error-msg"></div>
                    </div>
                </div>
            </div>
        `;

        showPage("page-report", true);
        makeCap();

        const idInput = document.getElementById("t-user");
        const passInput = document.getElementById("t-pass");
        const chooseSelect = document.getElementById("choose-saved-password-select");
        const delBtn = document.getElementById("delete-saved-password-btn");
        const saveChk = document.getElementById("save-login-password-checkbox");

        if (savedList.length > 0) {
            chooseSelect.value = savedList[0].userId;
            idInput.value = savedList[0].userId;
            passInput.value = savedList[0].password;
        }

        chooseSelect.onchange = function () {
            const found = getSavedCreds().find(x => x.userId === chooseSelect.value);
            if (found) {
                idInput.value = found.userId;
                passInput.value = found.password;
            }
        };

        delBtn.onclick = function () {
            if (!chooseSelect.value) return;
            removeCred(chooseSelect.value);
            const updated = getSavedCreds();
            chooseSelect.innerHTML = `<option value="">-- Choose Password / सेव्ड आईडी चुनें --</option>` +
                updated.map(item => `<option value="${esc(item.userId)}">${esc(item.userId)} (Saved Password)</option>`).join("");
            idInput.value = "";
            passInput.value = "";
        };

        document.getElementById("t-cap-ref").onclick = makeCap;

        function attemptLogin() {
            const u = idInput.value.trim();
            const p = passInput.value;
            const c = cleanCap(document.getElementById("t-cap-in").value);
            const err = document.getElementById("t-login-err");

            if (u !== LOGIN_USER || p !== LOGIN_PASS) {
                err.textContent = "लॉग-इन आईडी या पासवर्ड गलत है।";
                return;
            }
            if (!c || c !== cleanCap(capCode)) {
                err.textContent = "कैप्चा सही नहीं है, कृपया ऊपर दिए गए अक्षर लिखें।";
                makeCap();
                return;
            }

            if (saveChk && saveChk.checked) {
                saveCred(u, p);
            }
            loggedIn = true;
            renderDash();
        }

        document.getElementById("t-login-btn").onclick = attemptLogin;
        document.getElementById("t-cap-in").onkeydown = function (ev) {
            if (ev.key === "Enter") attemptLogin();
        };
    }

    // 5. मुख्य डैशबोर्ड (VIP हेडर, प्रोफ़ेशनल साइडबार, सभी कार्ड्स व ऑडिट लॉग)
    function renderDash() {
        const container = document.getElementById("report-container");
        if (!container) return;

        const savedPhoto = localStorage.getItem(PHOTO_DATA_KEY) || "";
        const extraServices = [
            "Mutation Entry / नामांतरण आदेश",
            "Khatauni Correction / अंश निर्धारण",
            "Survey & Map Check / भू-अभिलेख सत्यापन",
            "Court Order Compliance / न्यायालय आदेश अनुपालन",
            "Encumbrance Check / भार स्थिति जांच",
            "Certified Copy Dispatch / प्रमाणित प्रति निर्गम"
        ];

        container.innerHTML = `
            <div class="vip-portal-top-banner">
                <h2>${VIP_BANNER_TEXT}</h2>
                <span>राजस्व परिषद एवं प्रशासनिक अभिलेख पोर्टल — उत्तर प्रदेश शासन</span>
            </div>

            <div style="margin-bottom:10px;">
                <button type="button" class="report-back-btn" id="t-home-btn">&larr; मुख्य पृष्ठ</button>
            </div>

            <div class="tehsil-dashboard-grid">
                <aside class="tehsil-sidebar">
                    <div class="tehsil-photo-box">
                        <span id="t-ph" class="tehsil-photo-placeholder" style="${savedPhoto ? "display:none;" : ""}">👤</span>
                        <img id="t-img" src="${esc(savedPhoto)}" alt="ARJUN MAURYA" style="${savedPhoto ? "display:block;" : ""}">
                    </div>
                    <label class="tehsil-photo-upload-label" for="t-photo-file">फोटो चुनें / बदलें</label>
                    <input type="file" id="t-photo-file" accept="image/*" style="display:none;">

                    <div class="tehsil-profile-meta-list">
                        <div class="tehsil-meta-row">
                            <span class="tehsil-meta-label">NAME :</span>
                            <span class="tehsil-meta-value">ARJUN MAURYA</span>
                        </div>
                        <div class="tehsil-meta-row">
                            <span class="tehsil-meta-label">FATHER'S NAME :</span>
                            <span class="tehsil-meta-value">RAKESH MAURYA</span>
                        </div>
                        <div class="tehsil-meta-row">
                            <span class="tehsil-meta-label">DESIGNATION :</span>
                            <span class="tehsil-meta-value">FORMER TEHSILDAR / SDM</span>
                        </div>
                        <div class="tehsil-meta-row">
                            <span class="tehsil-meta-label">CURRENT DESIGNATION :</span>
                            <span class="tehsil-meta-value">ARJUN MAURYA, UNDER SECRETARIAT</span>
                        </div>
                        <div class="tehsil-meta-badge-row">COURT AND OFFICIAL UPDATE LOGIN PAGE</div>
                    </div>

                    <button type="button" class="tehsil-logout-btn" id="t-logout-btn">लॉग-आउट</button>
                </aside>

                <main class="tehsil-main-panel" id="t-main-area">
                    <h3 style="margin-top:0; color:#0b3d91;">तहसील एवं न्यायालय सेवाएं</h3>
                    <div class="tehsil-options-grid">
                        <button type="button" class="tehsil-option-card" id="opt-khatauni">
                            <div class="tehsil-option-title">प्रमाणित खतौनी देखिए</div>
                            <div class="tehsil-option-sub">जनपद, तहसील और ग्राम चुनकर खतौनी खोलें</div>
                        </button>

                        <button type="button" class="tehsil-option-card" id="opt-stay">
                            <div class="tehsil-option-title">Stay / Lock a Property</div>
                            <div class="tehsil-option-sub">गाटा / खाता विवरण देखकर Stay Order पारित करें</div>
                        </button>

                        <button type="button" class="tehsil-option-card" id="opt-transfer">
                            <div class="tehsil-option-title">Transfer the Property</div>
                            <div class="tehsil-option-sub">रजिस्ट्री धारा, पक्षकार, राशि व स्टाम्प विवरण</div>
                        </button>

                        <button type="button" class="tehsil-option-card" id="opt-release">
                            <div class="tehsil-option-title">Property Release / Release a Property</div>
                            <div class="tehsil-option-sub">संपत्ति विमोचन / रोक हटाने का प्रपत्र</div>
                        </button>

                        <button type="button" class="tehsil-option-card" id="opt-court" style="border-left-color:#b45309;">
                            <div class="tehsil-option-title">Court Order / Official Notice</div>
                            <div class="tehsil-option-sub">न्यायालय आदेश, सरकारी मोहर व डिजिटल हस्ताक्षर</div>
                        </button>

                        ${extraServices.map(title => `
                            <button type="button" class="tehsil-option-card opt-other-service" data-title="${esc(title)}">
                                <div class="tehsil-option-title">${esc(title)}</div>
                                <div class="tehsil-option-sub">सरकारी अभिलेख प्रपत्र खोलें</div>
                            </button>
                        `).join("")}
                    </div>
                </main>
            </div>

            <section id="tehsil-audit-log-panel" class="audit-log-panel"></section>
        `;

        showPage("page-report", true);
        renderAuditTableIntoDom();

        document.getElementById("t-home-btn").onclick = goHome;
        document.getElementById("t-logout-btn").onclick = function () {
            loggedIn = false;
            renderLogin();
        };

        document.getElementById("t-photo-file").onchange = function (e) {
            const f = e.target.files && e.target.files[0];
            if (!f) return;
            const r = new FileReader();
            r.onload = function (ev) {
                const dataUrl = ev.target.result;
                try { localStorage.setItem(PHOTO_DATA_KEY, dataUrl); } catch (err) {}
                const img = document.getElementById("t-img");
                const ph = document.getElementById("t-ph");
                if (img && ph) {
                    img.src = dataUrl;
                    img.style.display = "block";
                    ph.style.display = "none";
                }
            };
            r.readAsDataURL(f);
        };

        document.getElementById("opt-khatauni").onclick = function () {
            openLocationPage("प्रमाणित खतौनी देखिए");
        };
        document.getElementById("opt-stay").onclick = openStayFillDataScreen;
        document.getElementById("opt-transfer").onclick = openTransferPropertyPage;
        document.getElementById("opt-release").onclick = openReleasePropertyPage;
        document.getElementById("opt-court").onclick = function () {
            openCourtOrderAndCertPortal("court");
        };

        document.querySelectorAll(".opt-other-service").forEach(btn => {
            btn.onclick = function () {
                openOtherGovtOptionPage(btn.getAttribute("data-title"));
            };
        });
    }

    // 6. STAY A PROPERTY WORKFLOW
    const STAY_SECTIONS = [
        "उ.प्र. राजस्व संहिता, 2006 — धारा 144 (संक्रमणीय भूमिधर के अधिकार की घोषणा)",
        "उ.प्र. राजस्व संहिता, 2006 — धारा 38 (अभिलेखों में त्रुटि सुधार / संशोधन)",
        "उ.प्र. राजस्व संहिता, 2006 — धारा 116 (विभाजन / अंश निर्धारण)",
        "उ.प्र. राजस्व संहिता, 2006 — धारा 229-ख (घोषणात्मक वाद एवं स्थगन)",
        "सिविल प्रक्रिया संहिता (CPC) — धारा 151 (अंतर्निहित शक्तियों के अंतर्गत स्थगन)",
        "सिविल प्रक्रिया संहिता (CPC) — आदेश 39, नियम 1 व 2 (अस्थायी निषेधाज्ञा / Stay Order)"
    ];

    let stayData = {
        jila: "जौनपुर",
        tehsil: "मछलीशहर",
        gram: "सेमरी",
        num: "922",
        section: STAY_SECTIONS[0],
        details: ""
    };

    function openStayFillDataScreen() {
        const box = document.getElementById("t-main-area");
        if (!box) return;
        box.innerHTML = `
            <div style="margin-bottom:12px;">
                <button type="button" class="report-back-btn" id="st-back-dash">&larr; वापस डैशबोर्ड पर जाएं</button>
            </div>
            <div class="stay-form-card">
                <div class="gov-module-header">
                    <div>
                        <h3 style="color:#0b3d91; margin:0;">Stay a Property — Fill Your Data</h3>
                        <p style="font-size:13px; color:#475569; margin:4px 0 0;">जनपद, तहसील, ग्राम और कोई भी गाटा या खाता संख्या (922, 951, 953, 910, 912, 909, 943, 954, 914, 1166 (झ)) दर्ज करें</p>
                    </div>
                    <span class="gov-module-badge">STAY ORDER PORTAL</span>
                </div>
                <div class="stay-form-grid">
                    <div class="stay-field">
                        <label>जनपद (District)</label>
                        <input type="text" id="st-jila" value="${esc(stayData.jila)}">
                    </div>
                    <div class="stay-field">
                        <label>तहसील (Tehsil)</label>
                        <input type="text" id="st-tehsil" value="${esc(stayData.tehsil)}">
                    </div>
                    <div class="stay-field">
                        <label>ग्राम (Village)</label>
                        <input type="text" id="st-gram" value="${esc(stayData.gram)}">
                    </div>
                    <div class="stay-field">
                        <label>गाटा / खाता संख्या</label>
                        <input type="text" id="st-num" value="${esc(stayData.num)}" placeholder="जैसे: 922, 951, 953">
                    </div>
                </div>
                <button type="button" class="stay-primary-btn" id="st-next-sheet">खतौनी विवरण देखें &rarr;</button>
                <div id="st-err" class="portal-error-msg" style="text-align:left;"></div>
            </div>
        `;
        document.getElementById("st-back-dash").onclick = renderDash;
        document.getElementById("st-next-sheet").onclick = function () {
            stayData.jila = document.getElementById("st-jila").value.trim();
            stayData.tehsil = document.getElementById("st-tehsil").value.trim();
            stayData.gram = document.getElementById("st-gram").value.trim();
            stayData.num = document.getElementById("st-num").value.trim();
            const found = lookupRecord(stayData.jila, stayData.tehsil, stayData.gram, stayData.num);
            if (!found) {
                document.getElementById("st-err").textContent = `"${stayData.jila} / ${stayData.tehsil} / ${stayData.gram}" में संख्या "${stayData.num}" का रिकॉर्ड नहीं मिला।`;
                return;
            }
            openStayKhatauniView(found.gramData, found.khata, found.resolvedTehsil);
        };
    }

    function openStayKhatauniView(gramData, khata, resolvedTehsil) {
        const box = document.getElementById("t-main-area");
        if (!box) return;
        const gataList = Array.isArray(khata.gatas) ? khata.gatas : [];
        let totalArea = 0, totalLagan = 0;
        gataList.forEach(g => {
            totalArea += parseFloat(g.areaHectare) || 0;
            totalLagan += parseFloat(g.lagan) || 0;
        });

        const khatedarHTML = (khata.khatedars || []).map((k, idx) => `${idx + 1}) ${esc(k)}`).join("<br><br>");
        const gataNoHTML = gataList.map(g => esc(g.gataNo)).join("<br>");
        const areaHTML = gataList.map(g => esc(g.areaHectare)).join("<br>");
        const aadeshHTML = (khata.aadesh || []).map(a => `<p style="margin-bottom:8px;">• ${esc(a)}</p>`).join("");
        const parganaLabel = gramData.pargana ? `${gramData.pargana} / ${resolvedTehsil}` : resolvedTehsil;

        box.innerHTML = `
            <div style="margin-bottom:12px;">
                <button type="button" class="report-back-btn" id="st-back-fill">&larr; डेटा बदलें</button>
            </div>
            <div class="khatauni-paper">
                <div class="khatauni-top-title">
                    <h2>उद्धरण खतौनी (प्रमाणित प्रतिलिपि)</h2>
                    <p>प्रपत्र क-11 (अधिकार अभिलेख)</p>
                </div>
                <table class="meta-table">
                    <tr>
                        <td><b>ग्राम का नाम:</b> ${esc(stayData.gram)}</td>
                        <td><b>परगना / तहसील:</b> ${esc(parganaLabel)}</td>
                        <td><b>जनपद:</b> ${esc(stayData.jila)}</td>
                        <td><b>फसली वर्ष:</b> ${esc(gramData.fasliYear)}</td>
                    </tr>
                    <tr>
                        <td><b>ग्राम कोड:</b> ${esc(gramData.gramCode)}</td>
                        <td><b>भाग:</b> ${esc(gramData.bhag)}</td>
                        <td colspan="2"><b>खाता संख्या:</b> <span style="font-size:16px; font-weight:bold; color:#0b3d91;">${esc(khata.khataNumber)}</span></td>
                    </tr>
                    <tr><td colspan="4"><b>श्रेणी:</b> ${esc(khata.shreni)}</td></tr>
                </table>
                <table class="main-khatauni-table">
                    <thead>
                        <tr>
                            <th style="width:8%;">खाता संख्या</th>
                            <th style="width:28%;">खातेदार का नाम / पिता या पति का नाम / निवास स्थान</th>
                            <th style="width:10%;">भौमिक अधिकार प्रारम्भ होने का वर्ष</th>
                            <th style="width:10%;">खसरा / गाटा संख्या</th>
                            <th style="width:10%;">क्षेत्रफल (हेक्टेयर में)</th>
                            <th style="width:8%;">मालगुजारी या लगान</th>
                            <th style="width:26%;">आदेश / नामांतरण एवं टिप्पणी</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td style="text-align:center; font-weight:bold;">${esc(khata.khataNumber)}</td>
                            <td>${khatedarHTML}</td>
                            <td style="text-align:center;">1425 फ.</td>
                            <td style="text-align:center; font-weight:bold;">${gataNoHTML}</td>
                            <td style="text-align:right;">${areaHTML}</td>
                            <td style="text-align:right;">${totalLagan.toFixed(2)}</td>
                            <td style="font-size:13px; line-height:1.4;">${aadeshHTML}</td>
                        </tr>
                        <tr style="background:#f9f9f9; font-weight:bold;">
                            <td colspan="3" style="text-align:right;">कुल गाटे: ${gataList.length}</td>
                            <td style="text-align:center;">योग:</td>
                            <td style="text-align:right;">${totalArea.toFixed(4)} हे.</td>
                            <td style="text-align:right;">${totalLagan.toFixed(2)}</td>
                            <td></td>
                        </tr>
                    </tbody>
                </table>
                <div class="aadesh-bottom-box">
                    <h4>आदेश / बैनामा / नामांतरण का विस्तृत विवरण (नोट):</h4>
                    <div style="font-size:13.5px; line-height:1.5;">${aadeshHTML}</div>
                </div>
            </div>
            <div class="stay-action-footer">
                <button type="button" class="stay-danger-btn" id="st-open-sec">Stay a Property</button>
            </div>
        `;
        document.getElementById("st-back-fill").onclick = openStayFillDataScreen;
        document.getElementById("st-open-sec").onclick = openStaySectionScreen;
    }

    function openStaySectionScreen() {
        const box = document.getElementById("t-main-area");
        if (!box) return;
        const opts = STAY_SECTIONS.map(s => `<option value="${esc(s)}" ${stayData.section === s ? "selected" : ""}>${esc(s)}</option>`).join("");
        box.innerHTML = `
            <div style="margin-bottom:12px;">
                <button type="button" class="report-back-btn" id="st-back-sheet">&larr; वापस खतौनी पर जाएं</button>
            </div>
            <div class="stay-form-card">
                <h3 style="color:#0b3d91; margin-bottom:6px;">Stay a Property — धारा एवं विवरण दर्ज करें</h3>
                <p style="font-size:13.5px; color:#475569;">संपत्ति: <b>${esc(stayData.jila)}</b> | तहसील: <b>${esc(stayData.tehsil)}</b> | ग्राम: <b>${esc(stayData.gram)}</b> | संख्या: <b>${esc(stayData.num)}</b></p>
                <div class="stay-field" style="margin-top:14px;">
                    <label>धारा / सेक्शन (Section / Article)</label>
                    <select id="st-sec-sel">${opts}</select>
                </div>
                <div class="stay-field">
                    <label>विवरण (Details)</label>
                    <textarea id="st-det-ta" placeholder="यहाँ Stay से संबंधित अपना विवरण लिखें...">${esc(stayData.details)}</textarea>
                </div>
                <button type="button" class="stay-danger-btn" id="st-apply-btn">Stay Order लागू करें</button>
            </div>
        `;
        document.getElementById("st-back-sheet").onclick = function () {
            const f = lookupRecord(stayData.jila, stayData.tehsil, stayData.gram, stayData.num);
            if (f) openStayKhatauniView(f.gramData, f.khata, f.resolvedTehsil);
            else openStayFillDataScreen();
        };
        document.getElementById("st-apply-btn").onclick = function () {
            stayData.section = document.getElementById("st-sec-sel").value;
            stayData.details = document.getElementById("st-det-ta").value.trim();
            addAuditLog("Stay Order", `${stayData.jila} / ${stayData.tehsil} / ${stayData.gram} — संख्या ${stayData.num}`, "Stay लगा दिया गया (Active)");
            const safeDet = stayData.details ? esc(stayData.details).replace(/\n/g, "<br>") : "अभिलेखानुसार स्थगन आदेश पारित।";
            box.innerHTML = `
                <div style="margin-bottom:12px;">
                    <button type="button" class="report-back-btn" id="st-edit-again">&larr; धारा / विवरण बदलें</button>
                </div>
                <div class="stay-order-banner">
                    <h3>Stay this property</h3>
                    <p style="font-size:15.5px; font-weight:700; color:#1e293b; margin-top:6px;">
                        इस संपत्ति पर Stay Order पारित किया गया है, इस पर Stay लगा दिया गया है।
                    </p>
                    <div class="stay-order-meta">
                        <div><b>जनपद:</b> ${esc(stayData.jila)} | <b>तहसील:</b> ${esc(stayData.tehsil)} | <b>ग्राम:</b> ${esc(stayData.gram)}</div>
                        <div><b>गाटा / खाता संख्या:</b> ${esc(stayData.num)}</div>
                        <div><b>लागू धारा:</b> ${esc(stayData.section)}</div>
                        <div style="margin-top:8px;"><b>दर्ज विवरण:</b><br>${safeDet}</div>
                    </div>
                </div>
            `;
            document.getElementById("st-edit-again").onclick = openStaySectionScreen;
        };
    }

    // 7. TRANSFER THE PROPERTY
    function openTransferPropertyPage() {
        const box = document.getElementById("t-main-area");
        if (!box) return;
        const sections = [
            "उ.प्र. राजस्व संहिता, 2006 — धारा 34 (नामांतरण / बैनामा पंजीकरण)",
            "उ.प्र. राजस्व संहिता, 2006 — धारा 108 / 109 (हस्तांतरण / उत्तराधिकार)",
            "पंजीकरण अधिनियम, 1908 — धारा 17 / 28 (अचल संपत्ति विक्रय / रजिस्ट्री)"
        ];
        box.innerHTML = `
            <div style="margin-bottom:12px;">
                <button type="button" class="report-back-btn" id="tr-back">&larr; वापस डैशबोर्ड पर जाएं</button>
            </div>
            <div class="stay-form-card">
                <div class="gov-module-header">
                    <div>
                        <h3 style="color:#0b3d91; margin:0;">Transfer the Property — संपत्ति अंतरण एवं रजिस्ट्री प्रपत्र</h3>
                        <p style="font-size:13px; color:#475569; margin:4px 0 0;">रजिस्ट्री धारा, प्रथम व द्वितीय पक्ष, राशि और स्टाम्प विवरण भरें</p>
                    </div>
                    <span class="gov-module-badge">TRANSFER / REGISTRY</span>
                </div>
                <div class="stay-form-grid">
                    <div class="stay-field">
                        <label>Registry Section / धारा</label>
                        <select id="tr-sec">${sections.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join("")}</select>
                    </div>
                    <div class="stay-field">
                        <label>First Party Name (प्रथम पक्ष / विक्रेता)</label>
                        <input type="text" id="tr-p1" placeholder="प्रथम पक्ष का नाम">
                    </div>
                    <div class="stay-field">
                        <label>Second Party Name (द्वितीय पक्ष / क्रेता)</label>
                        <input type="text" id="tr-p2" placeholder="द्वितीय पक्ष का नाम">
                    </div>
                    <div class="stay-field">
                        <label>Amount Transfer (अंतरण राशि ₹)</label>
                        <input type="text" id="tr-amt" placeholder="जैसे: 15,00,000">
                    </div>
                    <div class="stay-field">
                        <label>Stamp Number (स्टाम्प संख्या)</label>
                        <input type="text" id="tr-stp" placeholder="स्टाम्प संख्या">
                    </div>
                    <div class="stay-field">
                        <label>जनपद (District)</label>
                        <input type="text" id="tr-jila" value="जौनपुर">
                    </div>
                    <div class="stay-field">
                        <label>तहसील (Tehsil)</label>
                        <input type="text" id="tr-tehsil" value="मछलीशहर">
                    </div>
                    <div class="stay-field">
                        <label>ग्राम (Village)</label>
                        <input type="text" id="tr-gram" value="सेमरी">
                    </div>
                    <div class="stay-field">
                        <label>खतौनी / गाटा संख्या</label>
                        <input type="text" id="tr-khata" value="922">
                    </div>
                </div>
                <div style="display:flex; gap:10px; flex-wrap:wrap;">
                    <button type="button" class="stay-primary-btn" id="tr-chk">खतौनी रिकॉर्ड देखें</button>
                    <button type="button" class="stay-danger-btn" id="tr-sub">Transfer Order दर्ज करें</button>
                </div>
                <div id="tr-prev"></div>
                <div id="tr-res"></div>
            </div>
        `;
        document.getElementById("tr-back").onclick = renderDash;
        function showPrev() {
            document.getElementById("tr-prev").innerHTML = previewHTML(
                document.getElementById("tr-jila").value.trim(),
                document.getElementById("tr-tehsil").value.trim(),
                document.getElementById("tr-gram").value.trim(),
                document.getElementById("tr-khata").value.trim()
            );
        }
        document.getElementById("tr-chk").onclick = showPrev;
        document.getElementById("tr-sub").onclick = function () {
            showPrev();
            const sec = document.getElementById("tr-sec").value;
            const p1 = document.getElementById("tr-p1").value.trim() || "प्रथम पक्ष";
            const p2 = document.getElementById("tr-p2").value.trim() || "द्वितीय पक्ष";
            const amt = document.getElementById("tr-amt").value.trim() || "-";
            const stp = document.getElementById("tr-stp").value.trim() || "-";
            const j = document.getElementById("tr-jila").value.trim();
            const t = document.getElementById("tr-tehsil").value.trim();
            const g = document.getElementById("tr-gram").value.trim();
            const k = document.getElementById("tr-khata").value.trim();

            addAuditLog("Transfer", `${j} / ${t} / ${g} — संख्या ${k} (${p1} → ${p2})`, "Transfer दर्ज (Recorded)");
            document.getElementById("tr-res").innerHTML = `
                <div class="gov-success-slip">
                    <h4>Property Transfer / Registry Entry Recorded</h4>
                    <div class="gov-slip-grid">
                        <div><b>Registry Section:</b><br>${esc(sec)}</div>
                        <div><b>First Party Name:</b><br>${esc(p1)}</div>
                        <div><b>Second Party Name:</b><br>${esc(p2)}</div>
                        <div><b>Amount Transfer:</b><br>₹ ${esc(amt)}</div>
                        <div><b>Stamp Number:</b><br>${esc(stp)}</div>
                        <div><b>स्थान व संख्या:</b><br>${esc(j)} / ${esc(t)} / ${esc(g)} — <b>${esc(k)}</b></div>
                    </div>
                </div>
            `;
        };
    }

    // 8. PROPERTY RELEASE
    function openReleasePropertyPage() {
        const box = document.getElementById("t-main-area");
        if (!box) return;
        const sections = [
            "संपत्ति अंतरण अधिनियम, 1882 — धारा 83 (बंधक / भार विमोचन)",
            "उ.प्र. राजस्व संहिता, 2006 — धारा 38(6) (अभिलेख से भार / रोक हटाना)",
            "सिविल प्रक्रिया संहिता (CPC) — आदेश 39 नियम 4 (स्थगन / रोक आदेश विमोचन)"
        ];
        box.innerHTML = `
            <div style="margin-bottom:12px;">
                <button type="button" class="report-back-btn" id="rel-back">&larr; वापस डैशबोर्ड पर जाएं</button>
            </div>
            <div class="stay-form-card">
                <div class="gov-module-header">
                    <div>
                        <h3 style="color:#0b3d91; margin:0;">Property Release / Release a Property</h3>
                        <p style="font-size:13px; color:#475569; margin:4px 0 0;">संपत्ति विमोचन एवं रोक हटाने का सरकारी प्रपत्र</p>
                    </div>
                    <span class="gov-module-badge">RELEASE ORDER</span>
                </div>
                <div class="stay-form-grid">
                    <div class="stay-field">
                        <label>Release Section / धारा</label>
                        <select id="rel-sec">${sections.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join("")}</select>
                    </div>
                    <div class="stay-field">
                        <label>आवेदक / पक्षकार का नाम</label>
                        <input type="text" id="rel-party" placeholder="पक्षकार का नाम">
                    </div>
                    <div class="stay-field">
                        <label>संदर्भ / आदेश संख्या</label>
                        <input type="text" id="rel-ref" placeholder="वाद या आदेश संख्या">
                    </div>
                    <div class="stay-field">
                        <label>जनपद (District)</label>
                        <input type="text" id="rel-jila" value="जौनपुर">
                    </div>
                    <div class="stay-field">
                        <label>तहसील (Tehsil)</label>
                        <input type="text" id="rel-tehsil" value="मछलीशहर">
                    </div>
                    <div class="stay-field">
                        <label>ग्राम (Village)</label>
                        <input type="text" id="rel-gram" value="सेमरी">
                    </div>
                    <div class="stay-field">
                        <label>खतौनी / गाटा संख्या</label>
                        <input type="text" id="rel-khata" value="922">
                    </div>
                </div>
                <div style="display:flex; gap:10px; flex-wrap:wrap;">
                    <button type="button" class="stay-primary-btn" id="rel-chk">खतौनी रिकॉर्ड देखें</button>
                    <button type="button" class="stay-primary-btn" style="background:#1b5e20;" id="rel-sub">Release Order लागू करें</button>
                </div>
                <div id="rel-prev"></div>
                <div id="rel-res"></div>
            </div>
        `;
        document.getElementById("rel-back").onclick = renderDash;
        function showPrev() {
            document.getElementById("rel-prev").innerHTML = previewHTML(
                document.getElementById("rel-jila").value.trim(),
                document.getElementById("rel-tehsil").value.trim(),
                document.getElementById("rel-gram").value.trim(),
                document.getElementById("rel-khata").value.trim()
            );
        }
        document.getElementById("rel-chk").onclick = showPrev;
        document.getElementById("rel-sub").onclick = function () {
            showPrev();
            const sec = document.getElementById("rel-sec").value;
            const party = document.getElementById("rel-party").value.trim() || "आवेदक";
            const ref = document.getElementById("rel-ref").value.trim() || "-";
            const j = document.getElementById("rel-jila").value.trim();
            const t = document.getElementById("rel-tehsil").value.trim();
            const g = document.getElementById("rel-gram").value.trim();
            const k = document.getElementById("rel-khata").value.trim();

            addAuditLog("Release", `${j} / ${t} / ${g} — संख्या ${k} (${party})`, "Release लागू (Released)");
            document.getElementById("rel-res").innerHTML = `
                <div class="gov-success-slip">
                    <h4>Property Release Order Processed</h4>
                    <div class="gov-slip-grid">
                        <div><b>Release Section:</b><br>${esc(sec)}</div>
                        <div><b>पक्षकार का नाम:</b><br>${esc(party)}</div>
                        <div><b>संदर्भ संख्या:</b><br>${esc(ref)}</div>
                        <div><b>स्थान व संख्या:</b><br>${esc(j)} / ${esc(t)} / ${esc(g)} — <b>${esc(k)}</b></div>
                    </div>
                </div>
            `;
        };
    }

    // 9. COURT ORDER & OFFICIAL CERTIFICATE NOTICE / TEHSIL & COURT
    let savedCourtText = "";
    let savedCertText = "";

    function countWords(t) {
        const s = (t || "").trim();
        return s ? s.split(/\s+/).length : 0;
    }

    function openCourtOrderAndCertPortal(tab) {
        const box = document.getElementById("t-main-area");
        if (!box) return;
        const isCourt = tab !== "cert";

        box.innerHTML = `
            <div class="court-no-print" style="margin-bottom:12px;">
                <button type="button" class="report-back-btn" id="ct-back">&larr; वापस डैशबोर्ड पर जाएं</button>
            </div>
            <div class="stay-form-card">
                <div class="gov-module-header">
                    <div>
                        <h3 style="color:#0b3d91; margin:0;">Court Order &amp; Official Certificate Notice Portal</h3>
                        <p style="font-size:13px; color:#475569; margin:4px 0 0;">राजस्व न्यायालय एवं तहसील प्रशासन — जौनपुर, उत्तर प्रदेश</p>
                    </div>
                    <span class="gov-module-badge">न्यायालय एवं प्रमाणित आदेश</span>
                </div>

                <div class="court-tabs-bar">
                    <button type="button" class="court-subtab-btn ${isCourt ? "active" : ""}" id="ct-tab-1">1. Court Order (न्यायालय आदेश)</button>
                    <button type="button" class="court-subtab-btn ${!isCourt ? "active" : ""}" id="ct-tab-2">2. Official Certificate Notice / Tehsil &amp; Court</button>
                </div>

                <div id="ct-body"></div>
            </div>
        `;
        document.getElementById("ct-back").onclick = renderDash;
        document.getElementById("ct-tab-1").onclick = () => openCourtOrderAndCertPortal("court");
        document.getElementById("ct-tab-2").onclick = () => openCourtOrderAndCertPortal("cert");

        const body = document.getElementById("ct-body");
        if (isCourt) {
            body.innerHTML = `
                <div class="court-no-print">
                    <div class="stay-form-grid" style="margin-top:0;">
                        <div class="stay-field">
                            <label>न्यायालय / आदेश संख्या (Case Ref.)</label>
                            <input type="text" id="ct-ref" value="वाद संख्या: CO/2026/JNP-922">
                        </div>
                        <div class="stay-field">
                            <label>पीठासीन अधिकारी (Presiding Authority)</label>
                            <input type="text" id="ct-auth" value="District Magistrate, Jaunpur (जिलाधिकारी, जौनपुर)">
                        </div>
                    </div>
                    <div class="stay-field">
                        <label>Court Order विवरण लिखें (10,000 से 15,000+ शब्दों तक विस्तृत आदेश दर्ज करें)</label>
                        <textarea id="ct-ta" class="court-large-textarea" placeholder="यहाँ न्यायालय का विस्तृत आदेश लिखें...">${esc(savedCourtText)}</textarea>
                        <div class="word-counter-bar">
                            <span id="ct-wc">शब्द संख्या: ${countWords(savedCourtText)} शब्द</span>
                            <span>क्षमता: 15,000+ शब्द समर्थित</span>
                        </div>
                    </div>
                    <div style="display:flex; gap:10px; flex-wrap:wrap;">
                        <button type="button" class="stay-danger-btn" id="ct-pub">Court Order जारी करें</button>
                        <button type="button" class="stay-primary-btn" onclick="window.print()">🖨️ प्रिंट / PDF</button>
                    </div>
                </div>
                <div id="ct-out"></div>
            `;
            const ta = document.getElementById("ct-ta");
            const wc = document.getElementById("ct-wc");
            ta.oninput = function () {
                savedCourtText = ta.value;
                wc.textContent = `शब्द संख्या: ${countWords(savedCourtText)} शब्द`;
            };
            document.getElementById("ct-pub").onclick = function () {
                savedCourtText = ta.value;
                const ref = document.getElementById("ct-ref").value.trim() || "CO/2026/JNP-922";
                const auth = document.getElementById("ct-auth").value.trim() || "District Magistrate, Jaunpur";
                const txt = savedCourtText.trim() || "न्यायालय द्वारा पारित आदेश अभिलेख में दर्ज किया गया।";
                const now = new Date().toLocaleString("hi-IN");

                addAuditLog("Court Order", `${ref} — ${auth} (${countWords(txt)} शब्द)`, "अटल न्यायालय आदेश जारी");
                document.getElementById("ct-out").innerHTML = `
                    <div class="court-official-notice-box">
                        <div class="court-legal-header">
                            <h3>THIS IS A COURT ORDER — OFFICIAL LEGAL NOTICE</h3>
                            <p>न्यायालय राजस्व एवं प्रशासनिक अभिलेख, उत्तर प्रदेश शासन | ${esc(ref)}</p>
                        </div>
                        <div class="court-legal-declaration">
                            विधि एवं राजस्व अभिलेख सूचना: This is a Court Order &amp; Official Notice. यह आदेश सक्षम न्यायालय द्वारा पारित विधिक रूप से बाध्यकारी एवं <b>अटल (Final &amp; Binding)</b> आदेश है। बिना सक्षम अपीलीय न्यायालय के स्थगन के इसमें कोई परिवर्तन अनुमन्य नहीं है।
                        </div>
                        <div class="court-order-body-text">${esc(txt)}</div>
                        <div class="gov-seal-sign-footer" style="margin-top:18px;">
                            <div class="gov-round-stamp">
                                <span>न्यायालय मुहर</span>
                                <span class="stamp-star">★ उ.प्र. शासन ★</span>
                                <span>राजस्व न्यायालय</span>
                                <span>जौनपुर (उ.प्र.)</span>
                            </div>
                            <div class="gov-esign-box">
                                <div class="gov-esign-title">✔ Digitally Signed / e-Signature Verified</div>
                                <div><b>दिनांक व समय:</b> ${esc(now)}</div>
                                <div><b>आदेश स्थिति:</b> अटल एवं प्रमाणित (Immutable Court Order)</div>
                                <div class="gov-officer-title">${esc(auth)}</div>
                            </div>
                        </div>
                    </div>
                `;
            };
        } else {
            body.innerHTML = `
                <div class="court-no-print">
                    <div class="stay-form-grid" style="margin-top:0;">
                        <div class="stay-field">
                            <label>अधिकारी का पद व जनपद (Issuing Officer)</label>
                            <select id="cert-off">
                                <option value="District Magistrate, Jaunpur (जिलाधिकारी, जौनपुर)">District Magistrate, Jaunpur (जिलाधिकारी, जौनपुर)</option>
                                <option value="Sub-Divisional Magistrate, Machhlishahr, Jaunpur (उपजिलाधिकारी, मछलीशहर, जौनपुर)">Sub-Divisional Magistrate, Machhlishahr, Jaunpur</option>
                                <option value="Tehsildar &amp; Revenue Court, Machhlishahr, Jaunpur (तहसीलदार एवं राजस्व न्यायालय)">Tehsildar &amp; Revenue Court, Machhlishahr, Jaunpur</option>
                            </select>
                        </div>
                        <div class="stay-field">
                            <label>प्रमाण-पत्र / नोटिस संख्या (Notice No.)</label>
                            <input type="text" id="cert-no" value="UP/JNP/REV/2026/CERT-089">
                        </div>
                    </div>
                    <div class="stay-field">
                        <label>Official Certificate Notice / Tehsil &amp; Court टेक्स्ट लिखें</label>
                        <textarea id="cert-ta" class="court-large-textarea" placeholder="यहाँ अपना सरकारी प्रमाण-पत्र नोटिस या तहसील एवं कोर्ट आदेश का विवरण लिखें...">${esc(savedCertText)}</textarea>
                    </div>
                    <div style="display:flex; gap:10px; flex-wrap:wrap;">
                        <button type="button" class="stay-primary-btn" style="background:#1b5e20;" id="cert-pub">सरकारी मोहर व डिजिटल हस्ताक्षर सहित जारी करें</button>
                        <button type="button" class="stay-primary-btn" onclick="window.print()">🖨️ प्रिंट / PDF</button>
                    </div>
                </div>
                <div id="cert-out"></div>
            `;
            const cta = document.getElementById("cert-ta");
            cta.oninput = function () { savedCertText = cta.value; };
            document.getElementById("cert-pub").onclick = function () {
                savedCertText = cta.value;
                const off = document.getElementById("cert-off").value;
                const no = document.getElementById("cert-no").value.trim() || "UP/JNP/REV/2026/CERT-089";
                const txt = savedCertText.trim() || "प्रमाणित किया जाता है कि उक्त राजस्व अभिलेख एवं न्यायालय विवरण तहसील व जनपद अभिलेखागार के अनुसार सत्य एवं प्रमाणित है।";
                const now = new Date().toLocaleString("hi-IN");

                addAuditLog("Official Certificate Notice", `${no} — ${off}`, "डिजिटल हस्ताक्षर व मोहर सहित जारी");
                document.getElementById("cert-out").innerHTML = `
                    <div class="gov-cert-sheet">
                        <div class="gov-cert-top">
                            <h3>OFFICIAL CERTIFICATE NOTICE — TEHSIL &amp; COURT</h3>
                            <p>उत्तर प्रदेश शासन | राजस्व विभाग एवं न्यायालय अभिलेख | पत्रांक: ${esc(no)}</p>
                        </div>
                        <div class="gov-cert-content">${esc(txt)}</div>
                        <div class="gov-seal-sign-footer">
                            <div class="gov-round-stamp">
                                <span>सरकारी मोहर</span>
                                <span class="stamp-star">★ उत्तर प्रदेश सरकार ★</span>
                                <span>TEHSIL &amp; COURT</span>
                                <span>JAUNPUR (U.P.)</span>
                            </div>
                            <div class="gov-esign-box">
                                <div class="gov-esign-title">✔ डिजिटल सिग्नेचर / e-Signature</div>
                                <div><b>हस्ताक्षरकर्ता:</b> ${esc(off)}</div>
                                <div><b>सत्यापन तिथि:</b> ${esc(now)}</div>
                                <div><b>दस्तावेज़ स्थिति:</b> सरकारी मोहर एवं ई-हस्ताक्षर से प्रमाणित</div>
                                <div class="gov-officer-title">${esc(off)}</div>
                            </div>
                        </div>
                    </div>
                `;
            };
        }
    }

    // 10. अन्य 6 सरकारी सेवा विकल्प
    function openOtherGovtOptionPage(title) {
        const box = document.getElementById("t-main-area");
        if (!box) return;
        box.innerHTML = `
            <div style="margin-bottom:12px;">
                <button type="button" class="report-back-btn" id="oth-back">&larr; वापस डैशबोर्ड पर जाएं</button>
            </div>
            <div class="stay-form-card">
                <div class="gov-module-header">
                    <div>
                        <h3 style="color:#0b3d91; margin:0;">${esc(title)}</h3>
                        <p style="font-size:13px; color:#475569; margin:4px 0 0;">राजस्व अभिलेख एवं तहसील सेवा प्रपत्र</p>
                    </div>
                    <span class="gov-module-badge">GOVT PORTAL</span>
                </div>
                <div class="stay-form-grid">
                    <div class="stay-field">
                        <label>संबंधित धारा / नियम</label>
                        <select id="oth-sec">
                            <option value="उ.प्र. राजस्व संहिता, 2006 — धारा 34 / 35 (नामांतरण एवं आदेश)">उ.प्र. राजस्व संहिता, 2006 — धारा 34 / 35 (नामांतरण एवं आदेश)</option>
                            <option value="उ.प्र. राजस्व संहिता, 2006 — धारा 38 / 116 (अभिलेख दुरुस्ती एवं अंश निर्धारण)">उ.प्र. राजस्व संहिता, 2006 — धारा 38 / 116 (अभिलेख दुरुस्ती एवं अंश निर्धारण)</option>
                            <option value="उ.प्र. राजस्व संहिता, 2006 — धारा 24 / 30 (सीमांकन एवं अधिकार अभिलेख)">उ.प्र. राजस्व संहिता, 2006 — धारा 24 / 30 (सीमांकन एवं अधिकार अभिलेख)</option>
                        </select>
                    </div>
                    <div class="stay-field">
                        <label>आवेदक / वाद या संदर्भ संख्या</label>
                        <input type="text" id="oth-ref" placeholder="नाम या वाद संख्या लिखें">
                    </div>
                    <div class="stay-field">
                        <label>जनपद (District)</label>
                        <input type="text" id="oth-jila" value="जौनपुर">
                    </div>
                    <div class="stay-field">
                        <label>तहसील (Tehsil)</label>
                        <input type="text" id="oth-tehsil" value="मछलीशहर">
                    </div>
                    <div class="stay-field">
                        <label>ग्राम (Village)</label>
                        <input type="text" id="oth-gram" value="सेमरी">
                    </div>
                    <div class="stay-field">
                        <label>खतौनी / गाटा संख्या</label>
                        <input type="text" id="oth-khata" value="922">
                    </div>
                </div>
                <div class="stay-field">
                    <label>टिप्पणी / विवरण</label>
                    <textarea id="oth-note" placeholder="संबंधित टिप्पणी या आदेश विवरण लिखें..."></textarea>
                </div>
                <button type="button" class="stay-primary-btn" id="oth-sub">अभिलेख विवरण दर्ज करें</button>
                <div id="oth-prev"></div>
                <div id="oth-res"></div>
            </div>
        `;
        document.getElementById("oth-back").onclick = renderDash;
        document.getElementById("oth-sub").onclick = function () {
            const sec = document.getElementById("oth-sec").value;
            const ref = document.getElementById("oth-ref").value.trim() || "अभिलेखानुसार";
            const j = document.getElementById("oth-jila").value.trim();
            const t = document.getElementById("oth-tehsil").value.trim();
            const g = document.getElementById("oth-gram").value.trim();
            const k = document.getElementById("oth-khata").value.trim();
            const note = document.getElementById("oth-note").value.trim() || "अभिलेखानुसार कार्यवाही दर्ज।";

            document.getElementById("oth-prev").innerHTML = previewHTML(j, t, g, k);
            addAuditLog(title, `${j} / ${t} / ${g} — संख्या ${k} (संदर्भ: ${ref})`, "प्रविष्टि अद्यतन (Updated)");
            document.getElementById("oth-res").innerHTML = `
                <div class="gov-success-slip">
                    <h4>${esc(title)} — विवरण दर्ज</h4>
                    <div class="gov-slip-grid">
                        <div><b>धारा / नियम:</b><br>${esc(sec)}</div>
                        <div><b>संदर्भ / नाम:</b><br>${esc(ref)}</div>
                        <div><b>स्थान व संख्या:</b><br>${esc(j)} / ${esc(t)} / ${esc(g)} — <b>${esc(k)}</b></div>
                        <div><b>टिप्पणी:</b><br>${esc(note)}</div>
                    </div>
                </div>
            `;
        };
    }

    window.openTehsilLoginPage = function () {
        if (loggedIn) renderDash();
        else renderLogin();
    };
})();
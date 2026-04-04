// ── Holiday data (Hamburg / HH) ───────────────────────────────────────────────
const germanHolidays = [
    { date: '2025-01-01', name: 'Neujahr', fullDay: true },
    { date: '2025-04-18', name: 'Karfreitag', fullDay: true },
    { date: '2025-04-21', name: 'Ostermontag', fullDay: true },
    { date: '2025-05-01', name: 'Tag der Arbeit', fullDay: true },
    { date: '2025-05-29', name: 'Christi Himmelfahrt', fullDay: true },
    { date: '2025-06-09', name: 'Pfingstmontag', fullDay: true },
    { date: '2025-10-03', name: 'Tag der Deutschen Einheit', fullDay: true },
    { date: '2025-10-31', name: 'Reformationstag', fullDay: true },
    { date: '2025-12-24', name: 'Heiligabend', fullDay: false },
    { date: '2025-12-25', name: '1. Weihnachtstag', fullDay: true },
    { date: '2025-12-26', name: '2. Weihnachtstag', fullDay: true },
    { date: '2025-12-31', name: 'Silvester', fullDay: false },
    { date: '2026-01-01', name: 'Neujahr', fullDay: true },
    { date: '2026-04-03', name: 'Karfreitag', fullDay: true },
    { date: '2026-04-06', name: 'Ostermontag', fullDay: true },
    { date: '2026-05-01', name: 'Tag der Arbeit', fullDay: true },
    { date: '2026-05-14', name: 'Christi Himmelfahrt', fullDay: true },
    { date: '2026-05-25', name: 'Pfingstmontag', fullDay: true },
    { date: '2026-10-03', name: 'Tag der Deutschen Einheit', fullDay: true },
    { date: '2026-10-31', name: 'Reformationstag', fullDay: true },
    { date: '2026-12-24', name: 'Heiligabend', fullDay: false },
    { date: '2026-12-25', name: '1. Weihnachtstag', fullDay: true },
    { date: '2026-12-26', name: '2. Weihnachtstag', fullDay: true },
    { date: '2026-12-31', name: 'Silvester', fullDay: false }
];

const germanMonths = [
    'Januar','Februar','März','April','Mai','Juni',
    'Juli','August','September','Oktober','November','Dezember'
];
const germanMonthsShort = [
    'Jan','Feb','Mär','Apr','Mai','Jun',
    'Jul','Aug','Sep','Okt','Nov','Dez'
];

// ── State ─────────────────────────────────────────────────────────────────────
let workdaysSource = 'offline';
let currentCalculatedWorkdays = 0;
let currentHolidays = 0;
let lastCalculatedOvertime = null;

// ── Utility helpers ───────────────────────────────────────────────────────────
function hoursToHoursMinutes(decimalHours) {
    const abs = Math.abs(decimalHours);
    const hours = Math.floor(abs);
    const minutes = Math.round((abs - hours) * 60);
    return { hours, minutes, isNegative: decimalHours < 0 };
}

function hoursMinutesToDecimal(hours, minutes) {
    return parseFloat(hours || 0) + parseFloat(minutes || 0) / 60;
}

function isHalfDay(dateString) {
    return dateString.endsWith('-12-24') || dateString.endsWith('-12-31');
}

// toISOString() converts to UTC which shifts the date in non-UTC timezones.
// Use local year/month/day to avoid this.
function toLocalDateString(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function formatGermanDate(timestamp) {
    const date = new Date(timestamp);
    return date.toLocaleDateString('de-DE', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
    }).replace(',', ' um');
}

function toggleConfig() {
    document.getElementById('configContent').classList.toggle('collapsed');
    document.getElementById('configToggle').classList.toggle('collapsed');
}

// ── Year select population ────────────────────────────────────────────────────
function populateYearOptions() {
    const yearSelect = document.getElementById('selectedYear');
    const currentYear = new Date().getFullYear();
    yearSelect.innerHTML = '';
    for (let y = 2023; y <= currentYear + 1; y++) {
        const opt = document.createElement('option');
        opt.value = y;
        opt.textContent = y;
        yearSelect.appendChild(opt);
    }
}

// ── Month / year select helpers ───────────────────────────────────────────────
function getSelectedMonthYear() {
    const month = parseInt(document.getElementById('selectedMonth').value, 10); // 0-indexed
    const year  = parseInt(document.getElementById('selectedYear').value, 10);
    return { month, year };
}

function setMonthYearSelects(year, month) { // month 0-indexed
    document.getElementById('selectedMonth').value = month;
    document.getElementById('selectedYear').value  = year;
}

// ── Mode helper ───────────────────────────────────────────────────────────────
function getSelectedMode() {
    for (const radio of document.getElementsByName('workdaysMode')) {
        if (radio.checked) return radio.value;
    }
    return 'fullMonth';
}

// ── Workday calculation ───────────────────────────────────────────────────────
// year/month are explicit (month 0-indexed).
// mode 'untilYesterday' always uses the real current month regardless of params.

function calculateWorkdaysOffline(year, month, mode = 'fullMonth') {
    const today = new Date();
    let startDate, endDate;

    if (mode === 'untilYesterday') {
        const y = today.getFullYear();
        const m = today.getMonth();
        startDate = new Date(y, m, 1);
        endDate   = new Date(y, m, today.getDate() - 1);
    } else {
        startDate = new Date(year, month, 1);
        endDate   = new Date(year, month + 1, 0); // last day of selected month
    }

    let workdays = 0;
    let holidays = 0;
    let current  = new Date(startDate);
    while (current <= endDate) {
        const dow        = current.getDay();
        const dateString = toLocalDateString(current);
        if (dow >= 1 && dow <= 5) {
            const holiday = germanHolidays.find(h => h.date === dateString);
            if (!holiday) {
                if (isHalfDay(dateString)) {
                    workdays += 0.5;
                    holidays += 0.5;
                } else {
                    workdays += 1;
                }
            } else if (!holiday.fullDay) {
                workdays += 0.5;
                holidays += 0.5;
            } else {
                holidays += 1;
            }
        }
        current.setDate(current.getDate() + 1);
    }
    return { workdays, holidays };
}

async function fetchWorkdaysFromAPI(year, month, mode = 'fullMonth') {
    try {
        const today = new Date();
        let apiYear, startDate, endDate;

        if (mode === 'untilYesterday') {
            apiYear   = today.getFullYear();
            const m   = today.getMonth();
            startDate = new Date(apiYear, m, 1);
            endDate   = new Date(apiYear, m, today.getDate() - 1);
        } else {
            apiYear   = year;
            startDate = new Date(year, month, 1);
            endDate   = new Date(year, month + 1, 0);
        }

        const response = await fetch(`https://feiertage-api.de/api/?jahr=${apiYear}&nur_land=HH`);
        if (!response.ok) throw new Error('API not available');

        const apiHolidays = await response.json();
        workdaysSource = 'api';

        let workdays = 0;
        let holidays = 0;
        let current  = new Date(startDate);
        while (current <= endDate) {
            const dow        = current.getDay();
            const dateString = toLocalDateString(current);
            if (dow >= 1 && dow <= 5) {
                const isHoliday = Object.values(apiHolidays).some(h => h.datum === dateString);
                if (isHalfDay(dateString)) {
                    workdays += 0.5;
                    holidays += 0.5;
                } else if (isHoliday) {
                    holidays += 1;
                } else {
                    workdays += 1;
                }
            }
            current.setDate(current.getDate() + 1);
        }
        return { workdays, holidays };
    } catch (error) {
        console.log('API fetch failed, using offline calculation:', error.message);
        workdaysSource = 'offline';
        return calculateWorkdaysOffline(year, month, mode);
    }
}

async function recalculateWorkdays() {
    const mode = getSelectedMode();
    const { year, month } = getSelectedMonthYear();
    const { workdays, holidays } = await fetchWorkdaysFromAPI(year, month, mode);
    currentCalculatedWorkdays = workdays;
    currentHolidays = holidays;
    document.getElementById('workdays').value = workdays;
    document.getElementById('holidays').value = holidays;
    updateWorkdaysLabel(workdays);
    updateHolidaysLabel(holidays);
}

function updateWorkdaysLabel(calculatedValue) {
    const label        = document.getElementById('workdaysLabel');
    const currentValue = parseFloat(document.getElementById('workdays').value);
    const isApi        = workdaysSource === 'api';

    if (currentValue === calculatedValue) {
        label.className   = `label-info ${workdaysSource}`;
        label.textContent = `${isApi ? 'von API' : 'offline'}: ${calculatedValue}`;
    } else {
        label.className   = `label-info ${workdaysSource}`;
        label.textContent = `${isApi ? 'API' : 'offline'}: ${calculatedValue}, überschrieben`;
    }
}

function updateHolidaysLabel(calculatedValue) {
    const label        = document.getElementById('holidaysLabel');
    const currentValue = parseFloat(document.getElementById('holidays').value);
    const isApi        = workdaysSource === 'api';

    if (currentValue === calculatedValue) {
        label.className   = `label-info ${workdaysSource}`;
        label.textContent = `${isApi ? 'von API' : 'offline'}: ${calculatedValue}`;
    } else {
        label.className   = `label-info ${workdaysSource}`;
        label.textContent = `${isApi ? 'API' : 'offline'}: ${calculatedValue}, überschrieben`;
    }
}

// ── Event handlers for selects / radio ───────────────────────────────────────
function onMonthYearChange() {
    // If the user touched the dropdowns, a pending calculation is stale
    lastCalculatedOvertime = null;
    recalculateWorkdays();
}

function onRadioChange() {
    const mode  = getSelectedMode();
    const today = new Date();
    const monthSel = document.getElementById('selectedMonth');
    const yearSel  = document.getElementById('selectedYear');

    if (mode === 'untilYesterday') {
        // Lock selects to current month / year
        setMonthYearSelects(today.getFullYear(), today.getMonth());
        monthSel.disabled = true;
        yearSel.disabled  = true;
    } else {
        monthSel.disabled = false;
        yearSel.disabled  = false;
    }
    recalculateWorkdays();
}

// ── History rendering (inside Basiskonfiguration) ─────────────────────────────
function renderHistory(history) {
    const section = document.getElementById('historySection');
    if (!history || history.length === 0) {
        section.innerHTML = '';
        return;
    }

    const totalOT   = history.reduce((sum, e) => sum + e.overtime, 0);
    const totalD    = hoursToHoursMinutes(totalOT);
    const totalSign = totalOT >= 0 ? '+' : '-';
    const totalCls  = totalOT >= 0 ? 'history-overtime-positive' : 'history-overtime-negative';

    // Group entries by year-month
    const groups = {};
    history.forEach(entry => {
        const key = `${entry.year}-${String(entry.month).padStart(2, '0')}`;
        if (!groups[key]) {
            groups[key] = { year: entry.year, month: entry.month, entries: [], subtotal: 0 };
        }
        groups[key].entries.push(entry);
        groups[key].subtotal += entry.overtime;
    });

    // Sort groups newest first
    const sortedGroups = Object.values(groups).sort((a, b) =>
        a.year !== b.year ? b.year - a.year : b.month - a.month
    );

    let html = `
        <div class="history-section">
            <!-- <div class="history-total">
                Gesamt: <span class="${totalCls}">${totalSign}${totalD.hours}h&nbsp;${totalD.minutes}min</span>
            </div> -->
            <div class="history-months">`;

    sortedGroups.forEach(group => {
        const subD    = hoursToHoursMinutes(group.subtotal);
        const subSign = group.subtotal >= 0 ? '+' : '-';
        const subCls  = group.subtotal >= 0 ? 'history-overtime-positive' : 'history-overtime-negative';
        const mName   = germanMonths[group.month - 1]; // month stored as 1-indexed

        html += `
            <div class="history-month-group">
                <div class="history-month-header">
                    ${mName} ${group.year}&ensp;<span class="${subCls}">${subSign}${subD.hours}h&nbsp;${subD.minutes}min</span>
                </div>`;

        // Entries newest first within group
        [...group.entries]
            .sort((a, b) => b.savedAt - a.savedAt)
            .forEach(entry => {
                const d       = hoursToHoursMinutes(entry.overtime);
                const sign    = entry.overtime >= 0 ? '+' : '-';
                const cls     = entry.overtime >= 0 ? 'history-overtime-positive' : 'history-overtime-negative';
                const actualD = hoursToHoursMinutes(entry.actualHours);
                const saved   = formatGermanDate(entry.savedAt);

                const abbauStr   = entry.abbauTage   ? `&nbsp;(−${entry.abbauTage}T)` : '';
                const holidayStr = entry.holidays     ? `&nbsp;(+${entry.holidays}F&thinsp;${entry.holidaysIncluded ? '☑' : '☐'})` : '';

                html += `
                    <div class="history-entry">
                        <span class="history-entry-date">${saved}</span>
                        <span class="history-entry-hours">${actualD.hours}h&nbsp;${actualD.minutes}min${abbauStr}${holidayStr}</span>
                        <span class="history-entry-overtime ${cls}">${sign}${d.hours}h&nbsp;${d.minutes}min</span>
                    </div>`;
            });

        html += `</div>`;
    });

    html += `</div></div>`;
    section.innerHTML = html;
}

// ── SVG Graph rendering ───────────────────────────────────────────────────────
function renderGraph() {
    const container = document.getElementById('graphContainer');
    const graphCard = document.getElementById('graphCard');

    const raw = localStorage.getItem('overtimeConfig');
    const history = raw ? (JSON.parse(raw).history || []) : [];

    if (history.length === 0) {
        graphCard.style.display = 'none';
        return;
    }
    graphCard.style.display = 'block';

    // Aggregate overtime per month/year
    const monthMap = {};
    history.forEach(entry => {
        const key = `${entry.year}-${String(entry.month).padStart(2, '0')}`;
        if (!monthMap[key]) {
            monthMap[key] = { year: entry.year, month: entry.month, overtime: 0 };
        }
        monthMap[key].overtime += entry.overtime;
    });

    const months   = Object.values(monthMap).sort((a, b) =>
        a.year !== b.year ? a.year - b.year : a.month - b.month
    );
    const overtimes = months.map(m => m.overtime);
    const totalOT   = overtimes.reduce((s, v) => s + v, 0);
    const totalD    = hoursToHoursMinutes(totalOT);
    const totalSign = totalOT >= 0 ? '+' : '-';
    const totalColor = totalOT >= 0 ? '#48bb78' : '#fc8181';

    // SVG layout
    const W  = 540, H  = 220;
    const pL = 46,  pR = 12, pT = 28, pB = 36;
    const chartW = W - pL - pR;
    const chartH = H - pT - pB;

    // Scale — always show 0
    const displayMin   = Math.min(0, ...overtimes);
    const displayMax   = Math.max(0, ...overtimes);
    const displayRange = displayMax - displayMin || 1;

    const mapY = val => pT + chartH * (displayMax - val) / displayRange;
    const baselineY = mapY(0);

    // Nice grid values
    const rawStep  = displayRange / 4;
    const mag      = Math.pow(10, Math.floor(Math.log10(rawStep || 1)));
    const niceStep = Math.ceil(rawStep / mag) * mag || 1;
    const gridSet  = new Set([0]);
    for (let v = niceStep; v <= displayMax + niceStep * 0.1; v += niceStep) gridSet.add(parseFloat(v.toFixed(6)));
    for (let v = -niceStep; v >= displayMin - niceStep * 0.1; v -= niceStep) gridSet.add(parseFloat(v.toFixed(6)));
    const gridVals = [...gridSet]
        .filter(v => v >= displayMin - 0.001 && v <= displayMax + 0.001)
        .sort((a, b) => a - b);

    const barW       = Math.max(14, Math.min(56, (chartW / months.length) * 0.65));
    const barSpacing = chartW / months.length;

    let svg = `<svg viewBox="0 0 ${W} ${H}" class="graph-svg" xmlns="http://www.w3.org/2000/svg">`;

    // Grid lines + Y labels
    gridVals.forEach(val => {
        const y      = mapY(val).toFixed(1);
        const isBase = Math.abs(val) < 0.001;
        svg += `<line x1="${pL}" y1="${y}" x2="${W - pR}" y2="${y}" class="${isBase ? 'graph-baseline' : 'graph-gridline'}"/>`;
        svg += `<text x="${pL - 5}" y="${(+y + 4).toFixed(1)}" text-anchor="end" font-size="11" class="graph-label">${val >= 0 ? '+' : ''}${val.toFixed(0)}h</text>`;
    });

    // Bars + value labels + X labels
    months.forEach((m, i) => {
        const cx       = pL + barSpacing * i + barSpacing / 2;
        const barX     = (cx - barW / 2).toFixed(1);
        const barTop   = (m.overtime >= 0 ? mapY(m.overtime) : baselineY).toFixed(1);
        const barH     = Math.max(Math.abs(mapY(m.overtime) - baselineY), 1).toFixed(1);
        const barColor = m.overtime >= 0 ? '#48bb78' : '#fc8181';
        const sign     = m.overtime >= 0 ? '+' : '';

        // Bar
        svg += `<rect x="${barX}" y="${barTop}" width="${barW.toFixed(1)}" height="${barH}" fill="${barColor}" rx="3" opacity="0.9"/>`;

        // Value label (above positive bar / below negative bar)
        const valY = m.overtime >= 0
            ? (+barTop - 5).toFixed(1)
            : (+barTop + +barH + 13).toFixed(1);
        svg += `<text x="${cx.toFixed(1)}" y="${valY}" text-anchor="middle" font-size="10" fill="${barColor}" font-weight="600">${sign}${m.overtime.toFixed(1)}h</text>`;

        // X-axis label
        const xLabel = `${germanMonthsShort[m.month - 1]} '${String(m.year).slice(2)}`;
        svg += `<text x="${cx.toFixed(1)}" y="${(H - pB + 16).toFixed(1)}" text-anchor="middle" font-size="11" class="graph-xlabel">${xLabel}</text>`;
    });

    // Total label top-right
    svg += `<text x="${W - pR}" y="17" text-anchor="end" font-size="12" fill="${totalColor}" font-weight="700" class="graph-total-label">Gesamt: ${totalSign}${totalD.hours}h ${totalD.minutes}min</text>`;

    svg += '</svg>';
    container.innerHTML = svg;
}

// ── Load config ───────────────────────────────────────────────────────────────
async function loadConfig() {
    // Default selects to previous calendar month
    const today = new Date();
    const defaultMonth = today.getMonth() === 0 ? 11 : today.getMonth() - 1;
    const defaultYear  = today.getMonth() === 0 ? today.getFullYear() - 1 : today.getFullYear();
    setMonthYearSelects(defaultYear, defaultMonth);

    const raw = localStorage.getItem('overtimeConfig');
    if (raw) {
        const data = JSON.parse(raw);
        if (data.carryover !== undefined) {
            const { hours, minutes } = hoursToHoursMinutes(data.carryover);
            document.getElementById('carryoverHours').value  = hours   || '';
            document.getElementById('carryoverMinutes').value = minutes || '';
        }
        document.getElementById('hoursPerWeek').value = data.hoursPerWeek || '';
        if (data.lastSaved) {
            document.getElementById('lastSaved').textContent = formatGermanDate(data.lastSaved);
        }
        renderHistory(data.history || []);
    }

    // Fetch workdays for the default selection
    const { year, month } = getSelectedMonthYear();
    const { workdays: calculated, holidays: calcHolidays } = await fetchWorkdaysFromAPI(year, month, getSelectedMode());
    currentCalculatedWorkdays = calculated;
    currentHolidays = calcHolidays;
    document.getElementById('workdays').value = calculated;
    document.getElementById('holidays').value = calcHolidays;
    updateWorkdaysLabel(calculated);
    updateHolidaysLabel(calcHolidays);

    renderGraph();
}

// ── Save config ───────────────────────────────────────────────────────────────
function saveConfig() {
    let wasCalculated = false;
    let historyEntry  = null;

    if (lastCalculatedOvertime !== null) {
        // Capture before clearing inputs
        const { year, month } = getSelectedMonthYear();
        const ah = parseFloat(document.getElementById('actualHours').value)   || 0;
        const am = parseFloat(document.getElementById('actualMinutes').value)  || 0;

        historyEntry = {
            year,
            month:            month + 1,   // store as 1-indexed
            actualHours:      hoursMinutesToDecimal(ah, am),
            abbauTage:        parseFloat(document.getElementById('abbauTage').value)     || 0,
            holidays:         parseFloat(document.getElementById('holidays').value)      || 0,
            holidaysIncluded: document.getElementById('holidaysIncluded').checked,
            overtime:         lastCalculatedOvertime,
            hoursPerWeek:     parseFloat(document.getElementById('hoursPerWeek').value)  || 0,
            savedAt:          Date.now()
        };

        // Move overtime into carryover fields
        const { hours, minutes } = hoursToHoursMinutes(lastCalculatedOvertime);
        document.getElementById('carryoverHours').value  = hours;
        document.getElementById('carryoverMinutes').value = minutes;

        wasCalculated          = true;
        lastCalculatedOvertime = null;
        document.getElementById('actualHours').value   = '';
        document.getElementById('actualMinutes').value = '';
        document.getElementById('abbauTage').value     = '';
        document.getElementById('holidaysIncluded').checked = true;
        document.getElementById('resultBox').classList.remove('show');
    }

    const carryoverDecimal = hoursMinutesToDecimal(
        parseFloat(document.getElementById('carryoverHours').value)   || 0,
        parseFloat(document.getElementById('carryoverMinutes').value) || 0
    );

    // Preserve existing history, append new entry if present
    const existing = JSON.parse(localStorage.getItem('overtimeConfig') || '{}');
    const history  = existing.history || [];
    if (historyEntry) history.push(historyEntry);

    const config = {
        carryover:    carryoverDecimal,
        hoursPerWeek: parseFloat(document.getElementById('hoursPerWeek').value) || 0,
        lastSaved:    Date.now(),
        history
    };

    localStorage.setItem('overtimeConfig', JSON.stringify(config));
    document.getElementById('lastSaved').textContent = formatGermanDate(config.lastSaved);

    renderHistory(history);
    renderGraph();

    const toast = document.getElementById('toast');
    toast.textContent = wasCalculated
        ? 'Überstunden in Übertrag übernommen! ✓'
        : 'Konfiguration gespeichert! ✓';
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}

// ── Calculate ─────────────────────────────────────────────────────────────────
function calculate() {
    const carryover = hoursMinutesToDecimal(
        parseFloat(document.getElementById('carryoverHours').value)   || 0,
        parseFloat(document.getElementById('carryoverMinutes').value) || 0
    );
    const actualHours = hoursMinutesToDecimal(
        parseFloat(document.getElementById('actualHours').value)   || 0,
        parseFloat(document.getElementById('actualMinutes').value) || 0
    );
    const hoursPerWeek     = parseFloat(document.getElementById('hoursPerWeek').value) || 0;
    const workdays         = parseFloat(document.getElementById('workdays').value)      || 0;
    const abbauTage        = parseFloat(document.getElementById('abbauTage').value)     || 0;
    const holidays         = parseFloat(document.getElementById('holidays').value)      || 0;
    const holidaysIncluded = document.getElementById('holidaysIncluded').checked;

    if (hoursPerWeek <= 0 || workdays <= 0) {
        alert('Bitte gib gültige Werte für Sollarbeitszeit und Arbeitstage ein.');
        return;
    }

    const hoursPerDay       = hoursPerWeek / 5;
    const effectiveWorkdays = workdays + abbauTage + (holidaysIncluded ? holidays : 0);
    const expectedHours     = hoursPerDay * effectiveWorkdays;
    const overtime          = actualHours - expectedHours + carryover;
    lastCalculatedOvertime  = overtime;

    const absOT   = Math.abs(overtime);
    const hours   = Math.floor(absOT);
    const minutes = Math.round((absOT - hours) * 60);
    const days    = (absOT / hoursPerDay).toFixed(2);
    const sign    = overtime >= 0 ? '+' : '-';

    const carryoverDisplay = hoursToHoursMinutes(carryover);
    const actualDisplay    = hoursToHoursMinutes(actualHours);
    const expectedDisplay  = hoursToHoursMinutes(expectedHours);

    const abbauLine = abbauTage > 0
        ? `Freizeitausgleich: ${abbauTage} Tag${abbauTage !== 1 ? 'e' : ''} (−${hoursToHoursMinutes(abbauTage * hoursPerDay).hours}h ${hoursToHoursMinutes(abbauTage * hoursPerDay).minutes}min)<br>`
        : '';

    const holidayLine = (holidays > 0 && holidaysIncluded)
        ? `Feiertage eingerechnet: ${holidays} Tag${holidays !== 1 ? 'e' : ''} (+${hoursToHoursMinutes(holidays * hoursPerDay).hours}h ${hoursToHoursMinutes(holidays * hoursPerDay).minutes}min)<br>`
        : '';

    document.getElementById('resultTime').textContent = `${sign}${hours} Stunden ${minutes} Minuten`;
    document.getElementById('resultDays').textContent = `(${sign}${days} Arbeitstage)`;
    document.getElementById('resultBreakdown').innerHTML = `
        <strong>Berechnung:</strong><br>
        Gearbeitete Stunden: ${actualDisplay.hours}h ${actualDisplay.minutes}min (${actualHours.toFixed(2)}h)<br>
        Sollstunden (${workdays} Arbeitstage × ${hoursPerDay.toFixed(2)}h): ${hoursToHoursMinutes(hoursPerDay * workdays).hours}h ${hoursToHoursMinutes(hoursPerDay * workdays).minutes}min<br>
        ${abbauLine}${holidayLine}Erwartete Stunden gesamt (${effectiveWorkdays} Tage): ${expectedDisplay.hours}h ${expectedDisplay.minutes}min (${expectedHours.toFixed(2)}h)<br>
        Übertrag: ${carryoverDisplay.isNegative ? '-' : '+'}${carryoverDisplay.hours}h ${carryoverDisplay.minutes}min (${carryover >= 0 ? '+' : ''}${carryover.toFixed(2)}h)<br>
        <strong>Gesamt: ${sign}${hours}h ${minutes}min (${sign}${absOT.toFixed(2)}h)</strong>
    `;
    document.getElementById('resultBox').classList.add('show');
}

// ── Initialisation ────────────────────────────────────────────────────────────
window.addEventListener('load', () => {
    initializeTracker();

    // Populate year <select> before loadConfig sets its value
    populateYearOptions();

    loadConfig();

    // Radio buttons → lock/unlock selects + recalculate
    document.getElementsByName('workdaysMode').forEach(radio => {
        radio.addEventListener('change', onRadioChange);
    });

    // Month / year dropdowns → recalculate workdays
    document.getElementById('selectedMonth').addEventListener('change', onMonthYearChange);
    document.getElementById('selectedYear').addEventListener('change', onMonthYearChange);
});

// Workdays manual override → update badge
document.getElementById('workdays').addEventListener('input', function () {
    updateWorkdaysLabel(currentCalculatedWorkdays);
});

// Holidays manual override → update badge
document.getElementById('holidays').addEventListener('input', function () {
    updateHolidaysLabel(currentHolidays);
});

// ── Decimal-to-minutes convenience for hours inputs ───────────────────────────
function handleDecimalHours(hoursInputId, minutesInputId) {
    document.getElementById(hoursInputId).addEventListener('input', function () {
        const value = parseFloat(this.value);
        if (!isNaN(value) && value !== Math.floor(value)) {
            const hours   = Math.floor(value);
            const minutes = Math.round((value - hours) * 60);
            document.getElementById(hoursInputId).value  = hours;
            document.getElementById(minutesInputId).value = minutes;
        }
    });
}

handleDecimalHours('carryoverHours', 'carryoverMinutes');
handleDecimalHours('actualHours',    'actualMinutes');

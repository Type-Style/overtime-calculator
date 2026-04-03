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

let workdaysSource = 'offline';
let currentCalculatedWorkdays = 0;
let lastCalculatedOvertime = null;

function hoursToHoursMinutes(decimalHours) {
    const hours = Math.floor(Math.abs(decimalHours));
    const minutes = Math.round((Math.abs(decimalHours) - hours) * 60);
    return { hours, minutes, isNegative: decimalHours < 0 };
}

function hoursMinutesToDecimal(hours, minutes) {
    return parseFloat(hours || 0) + parseFloat(minutes || 0) / 60;
}

function toggleConfig() {
    const content = document.getElementById('configContent');
    const icon = document.getElementById('configToggle');
    content.classList.toggle('collapsed');
    icon.classList.toggle('collapsed');
}

function formatGermanDate(timestamp) {
    const date = new Date(timestamp);
    const options = {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };
    return date.toLocaleDateString('de-DE', options).replace(',', ' um');
}

function isHalfDay(dateString) {
    return dateString.endsWith('-12-24') || dateString.endsWith('-12-31');
}

function calculateWorkdaysOffline(mode = 'lastMonth') {
    const today = new Date();
    let year, month, endDate;
    
    if (mode === 'lastMonth') {
        // Calculate for the previous month
        const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        year = lastMonth.getFullYear();
        month = lastMonth.getMonth();
        endDate = new Date(year, month + 1, 0); // Last day of last month
    } else {
        // Calculate until yesterday of current month
        year = today.getFullYear();
        month = today.getMonth();
        endDate = new Date(year, month, today.getDate() - 1);
    }
    
    let workdays = 0;
    let current = new Date(year, month, 1);

    while (current <= endDate) {
        const dayOfWeek = current.getDay();
        const dateString = current.toISOString().split('T')[0];
        
        if (dayOfWeek >= 1 && dayOfWeek <= 5) {
            const holiday = germanHolidays.find(h => h.date === dateString);
            
            if (!holiday) {
                if (isHalfDay(dateString)) {
                    workdays += 0.5;
                } else {
                    workdays += 1;
                }
            } else if (!holiday.fullDay) {
                workdays += 0.5;
            }
        }
        
        current.setDate(current.getDate() + 1);
    }

    return workdays;
}

async function fetchWorkdaysFromAPI(mode = 'lastMonth') {
    try {
        const today = new Date();
        let year, month, endDate;
        
        if (mode === 'lastMonth') {
            // Calculate for the previous month
            const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
            year = lastMonth.getFullYear();
            month = lastMonth.getMonth();
            endDate = new Date(year, month + 1, 0); // Last day of last month
        } else {
            // Calculate until yesterday of current month
            year = today.getFullYear();
            month = today.getMonth();
            endDate = new Date(year, month, today.getDate() - 1);
        }
        
        const response = await fetch(`https://feiertage-api.de/api/?jahr=${year}&nur_land=HH`);
        
        if (!response.ok) {
            throw new Error('API not available');
        }
        
        const holidays = await response.json();
        workdaysSource = 'api';
        
        let workdays = 0;
        let current = new Date(year, month, 1);

        while (current <= endDate) {
            const dayOfWeek = current.getDay();
            const dateString = current.toISOString().split('T')[0];
            
            if (dayOfWeek >= 1 && dayOfWeek <= 5) {
                const isHoliday = Object.values(holidays).some(h => h.datum === dateString);
                
                if (isHalfDay(dateString)) {
                    workdays += 0.5;
                } else if (!isHoliday) {
                    workdays += 1;
                }
            }
            
            current.setDate(current.getDate() + 1);
        }
        
        return workdays;
    } catch (error) {
        console.log('API fetch failed, using offline calculation:', error.message);
        workdaysSource = 'offline';
        return calculateWorkdaysOffline(mode);
    }
}

async function loadConfig() {
    const config = localStorage.getItem('overtimeConfig');
    if (config) {
        const data = JSON.parse(config);
        
        if (data.carryover !== undefined) {
            const { hours, minutes } = hoursToHoursMinutes(data.carryover);
            document.getElementById('carryoverHours').value = hours || '';
            document.getElementById('carryoverMinutes').value = minutes || '';
        }
        
        document.getElementById('hoursPerWeek').value = data.hoursPerWeek || '';
        
        if (data.lastSaved) {
            document.getElementById('lastSaved').textContent = formatGermanDate(data.lastSaved);
        }
    }

    const mode = getSelectedMode();
    const calculatedWorkdays = await fetchWorkdaysFromAPI(mode);
    currentCalculatedWorkdays = calculatedWorkdays;
    
    const workdaysInput = document.getElementById('workdays');
    workdaysInput.value = calculatedWorkdays;
    
    updateWorkdaysLabel(calculatedWorkdays);
}

function getSelectedMode() {
    const modeRadios = document.getElementsByName('workdaysMode');
    for (const radio of modeRadios) {
        if (radio.checked) {
            return radio.value;
        }
    }
    return 'lastMonth';
}

async function recalculateWorkdays() {
    const mode = getSelectedMode();
    const calculatedWorkdays = await fetchWorkdaysFromAPI(mode);
    currentCalculatedWorkdays = calculatedWorkdays;
    
    const workdaysInput = document.getElementById('workdays');
    workdaysInput.value = calculatedWorkdays;
    
    updateWorkdaysLabel(calculatedWorkdays);
}

function updateWorkdaysLabel(calculatedValue) {
    const label = document.getElementById('workdaysLabel');
    const currentValue = parseFloat(document.getElementById('workdays').value);
    
    if (workdaysSource === 'api') {
        if (currentValue === calculatedValue) {
            label.className = 'label-info api';
            label.textContent = `von API: ${calculatedValue}`;
        } else {
            label.className = 'label-info api';
            label.textContent = `API: ${calculatedValue}, überschrieben`;
        }
    } else {
        if (currentValue === calculatedValue) {
            label.className = 'label-info offline';
            label.textContent = `offline: ${calculatedValue}`;
        } else {
            label.className = 'label-info offline';
            label.textContent = `offline: ${calculatedValue}, überschrieben`;
        }
    }
}

function saveConfig() {
    let wasCalculated = false;
    
    if (lastCalculatedOvertime !== null) {
        const { hours, minutes } = hoursToHoursMinutes(lastCalculatedOvertime);
        document.getElementById('carryoverHours').value = hours;
        document.getElementById('carryoverMinutes').value = minutes;
        wasCalculated = true;
        lastCalculatedOvertime = null;
        document.getElementById('actualHours').value = '';
        document.getElementById('actualMinutes').value = '';
        document.getElementById('resultBox').classList.remove('show');
    }
    
    const carryoverHours = parseFloat(document.getElementById('carryoverHours').value) || 0;
    const carryoverMinutes = parseFloat(document.getElementById('carryoverMinutes').value) || 0;
    const carryoverDecimal = hoursMinutesToDecimal(carryoverHours, carryoverMinutes);
    
    const config = {
        carryover: carryoverDecimal,
        hoursPerWeek: parseFloat(document.getElementById('hoursPerWeek').value) || 0,
        lastSaved: Date.now()
    };

    localStorage.setItem('overtimeConfig', JSON.stringify(config));
    
    document.getElementById('lastSaved').textContent = formatGermanDate(config.lastSaved);
    
    const toast = document.getElementById('toast');
    if (wasCalculated) {
        toast.textContent = 'Überstunden in Übertrag übernommen! ✓';
    } else {
        toast.textContent = 'Konfiguration gespeichert! ✓';
    }
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

function calculate() {
    const carryoverHours = parseFloat(document.getElementById('carryoverHours').value) || 0;
    const carryoverMinutes = parseFloat(document.getElementById('carryoverMinutes').value) || 0;
    const carryover = hoursMinutesToDecimal(carryoverHours, carryoverMinutes);
    
    const actualHoursInput = parseFloat(document.getElementById('actualHours').value) || 0;
    const actualMinutesInput = parseFloat(document.getElementById('actualMinutes').value) || 0;
    const actualHours = hoursMinutesToDecimal(actualHoursInput, actualMinutesInput);
    
    const hoursPerWeek = parseFloat(document.getElementById('hoursPerWeek').value) || 0;
    const workdays = parseFloat(document.getElementById('workdays').value) || 0;

    if (hoursPerWeek <= 0 || workdays <= 0) {
        alert('Bitte gib gültige Werte für Sollarbeitszeit und Arbeitstage ein.');
        return;
    }

    const hoursPerDay = hoursPerWeek / 5;
    const expectedHours = hoursPerDay * workdays;
    const overtime = actualHours - expectedHours + carryover;
    
    lastCalculatedOvertime = overtime;

    const absOvertime = Math.abs(overtime);
    const hours = Math.floor(absOvertime);
    const minutes = Math.round((absOvertime - hours) * 60);
    const days = (absOvertime / hoursPerDay).toFixed(2);

    const sign = overtime >= 0 ? '+' : '-';

    const carryoverDisplay = hoursToHoursMinutes(carryover);
    const actualDisplay = hoursToHoursMinutes(actualHours);
    const expectedDisplay = hoursToHoursMinutes(expectedHours);

    document.getElementById('resultTime').textContent = `${sign}${hours} Stunden ${minutes} Minuten`;
    document.getElementById('resultDays').textContent = `(${sign}${days} Arbeitstage)`;
    
    document.getElementById('resultBreakdown').innerHTML = `
        <strong>Berechnung:</strong><br>
        Gearbeitete Stunden: ${actualDisplay.hours}h ${actualDisplay.minutes}min (${actualHours.toFixed(2)}h)<br>
        Sollstunden (${workdays} Tage × ${hoursPerDay.toFixed(2)}h): ${expectedDisplay.hours}h ${expectedDisplay.minutes}min (${expectedHours.toFixed(2)}h)<br>
        Übertrag: ${carryoverDisplay.isNegative ? '-' : '+'}${carryoverDisplay.hours}h ${carryoverDisplay.minutes}min (${carryover >= 0 ? '+' : ''}${carryover.toFixed(2)}h)<br>
        <strong>Gesamt: ${sign}${hours}h ${minutes}min (${sign}${absOvertime.toFixed(2)}h)</strong>
    `;

    document.getElementById('resultBox').classList.add('show');
}

window.addEventListener('load', () => {
    initializeTracker();
    loadConfig();
    
    // Add event listeners for workdays mode radio buttons
    const modeRadios = document.getElementsByName('workdaysMode');
    modeRadios.forEach(radio => {
        radio.addEventListener('change', recalculateWorkdays);
    });
});

document.getElementById('workdays').addEventListener('input', function() {
    updateWorkdaysLabel(currentCalculatedWorkdays);
});

// Decimal to minutes conversion for hours fields
function handleDecimalHours(hoursInputId, minutesInputId) {
    const hoursInput = document.getElementById(hoursInputId);
    const minutesInput = document.getElementById(minutesInputId);
    
    hoursInput.addEventListener('input', function() {
        const value = parseFloat(this.value);
        if (!isNaN(value) && value !== Math.floor(value)) {
            // Has decimal part
            const hours = Math.floor(value);
            const decimalPart = value - hours;
            const minutes = Math.round(decimalPart * 60);
            
            hoursInput.value = hours;
            minutesInput.value = minutes;
        }
    });
}

// Apply decimal conversion to relevant fields
handleDecimalHours('carryoverHours', 'carryoverMinutes');
handleDecimalHours('actualHours', 'actualMinutes');

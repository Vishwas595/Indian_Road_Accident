let rawData = [];
let charts = {};

// Global White Font Settings for Chart.js
Chart.defaults.color = '#ffffff';
Chart.defaults.borderColor = 'rgba(255, 255, 255, 0.1)';

window.onload = async () => {
    try {
        const res = await fetch('/api/data');
        rawData = await res.json();
        
        // Hide Loader
        document.getElementById('loader').style.display = 'none';
        
        // Initialize Filter Options
        const states = [...new Set(rawData.map(d => d['State Name']))].sort();
        const stateEl = document.getElementById('stateFilter');
        states.forEach(s => stateEl.add(new Option(s, s)));
        
        const weather = [...new Set(rawData.map(d => d['Weather Conditions']))].sort();
        const weatherEl = document.getElementById('weatherFilter');
        weather.forEach(w => weatherEl.add(new Option(w, w)));

        applyFilters();
    } catch (error) {
        console.error("Data Fetch Error:", error);
    }
};

function applyFilters() {
    const state = document.getElementById('stateFilter').value;
    const sev = document.getElementById('sevFilter').value;
    const weather = document.getElementById('weatherFilter').value;

    const filtered = rawData.filter(d => 
        (state === 'All' || d['State Name'] === state) &&
        (sev === 'All' || d['Accident Severity'] === sev) &&
        (weather === 'All' || d['Weather Conditions'] === weather)
    );

    updateKPIs(filtered);
    renderVisuals(filtered);
}

function updateKPIs(data) {
    document.getElementById('kpiTotal').innerText = data.length.toLocaleString();
    
    const fatalities = data.reduce((s, d) => s + (d['Number of Fatalities'] || 0), 0);
    document.getElementById('kpiFatal').innerText = fatalities.toLocaleString();
    
    const alcRate = (data.filter(d => d['Alcohol Involvement'] === 'Yes').length / data.length) * 100;
    document.getElementById('kpiAlcohol').innerText = alcRate.toFixed(1) + "%";
    
    const avgAge = data.reduce((s, d) => s + (d['Driver Age'] || 0), 0) / data.length;
    document.getElementById('kpiAge').innerText = Math.round(avgAge) + " yrs";
}

function renderVisuals(data) {
    // 1. AGE GROUPS (18-70+)
    const ageBins = { "18-25": 0, "26-35": 0, "36-45": 0, "46-55": 0, "56-65": 0, "65+": 0 };
    data.forEach(d => {
        const age = d['Driver Age'];
        if(age <= 25) ageBins["18-25"]++;
        else if(age <= 35) ageBins["26-35"]++;
        else if(age <= 45) ageBins["36-45"]++;
        else if(age <= 55) ageBins["46-55"]++;
        else if(age <= 65) ageBins["56-65"]++;
        else ageBins["65+"]++;
    });
    createChart('ageChart', 'bar', Object.keys(ageBins), Object.values(ageBins), '#3b82f6');

    // 2. ROAD CATEGORIES
    const roads = {};
    data.forEach(d => roads[d['Road Type']] = (roads[d['Road Type']] || 0) + 1);
    createChart('roadChart', 'doughnut', Object.keys(roads), Object.values(roads));

    // 3. TEMPORAL TREND (24H)
    const hours = Array(24).fill(0);
    data.forEach(d => hours[d.Hour]++);
    createChart('timeChart', 'line', Array.from({length: 24}, (_, i) => i + ":00"), hours, '#10b981');
}

function createChart(id, type, labels, dataArr, color) {
    if(charts[id]) charts[id].destroy();
    
    const ctx = document.getElementById(id).getContext('2d');
    charts[id] = new Chart(ctx, {
        type: type,
        data: {
            labels: labels,
            datasets: [{
                data: dataArr,
                backgroundColor: type === 'doughnut' ? ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'] : color,
                borderColor: 'transparent',
                tension: 0.4,
                fill: type === 'line'
            }]
        },
        options: { 
            maintainAspectRatio: false, 
            plugins: { 
                legend: { 
                    display: type === 'doughnut', 
                    labels: { color: '#ffffff' } 
                } 
            },
            scales: type !== 'doughnut' ? { 
                y: { grid: { color: 'rgba(255,255,255,0.1)' }, ticks: { color: '#ffffff' } },
                x: { grid: { display: false }, ticks: { color: '#ffffff' } }
            } : {}
        }
    });
}
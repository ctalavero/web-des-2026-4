// ========================================
// charts.js — Логіка відмальовки графіків (Lab3)
// ========================================

const ctx = document.getElementById('myChart');
const tabs = document.querySelectorAll('.chart-tab');
let chartInstance = null;
let currentChartType = 'pie';
let currentData = [];

// Кольори для графіків (підібрані під Dark Elegant тему)
const COLORS = [
    'rgba(124, 58, 237, 0.8)', // accent
    'rgba(6, 182, 212, 0.8)',  // cyan
    'rgba(245, 158, 11, 0.8)', // warning
    'rgba(34, 197, 94, 0.8)',  // success
    'rgba(239, 68, 68, 0.8)'   // error
];

const BORDER_COLORS = COLORS.map(c => c.replace('0.8', '1'));

// Глобальні налаштування Chart.js для темної теми
Chart.defaults.color = '#94a3b8'; // text-secondary
Chart.defaults.font.family = "'Inter', system-ui, sans-serif";

const destroyChart = () => {
    if (chartInstance) {
        chartInstance.destroy();
    }
};

// 1. Кругова діаграма (Кількість ігор за категоріями)
const renderPieChart = (products) => {
    const categoryCount = {};
    products.forEach(p => {
        categoryCount[p.type] = (categoryCount[p.type] || 0) + 1;
    });

    const labels = Object.keys(categoryCount).map(type => {
        const types = { 'strategy': 'Стратегії', 'card': 'Карткові', 'coop': 'Кооперативні', 'party': 'Паті' };
        return types[type] || type;
    });
    const data = Object.values(categoryCount);

    chartInstance = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: COLORS,
                borderColor: '#1a1a2e', // bg-card
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'right' },
                title: {
                    display: true,
                    text: 'Розподіл ігор за категоріями',
                    color: '#e2e8f0', // text-primary
                    font: { size: 16 }
                }
            }
        }
    });
};

// 2. Гістограма (Кількість ігор за ціновими діапазонами)
const renderBarChart = (products) => {
    const ranges = {
        'До 500 грн': 0,
        '500 - 1500 грн': 0,
        '1500 - 3000 грн': 0,
        'Більше 3000 грн': 0
    };

    products.forEach(p => {
        if (p.price <= 500) ranges['До 500 грн']++;
        else if (p.price <= 1500) ranges['500 - 1500 грн']++;
        else if (p.price <= 3000) ranges['1500 - 3000 грн']++;
        else ranges['Більше 3000 грн']++;
    });

    chartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: Object.keys(ranges),
            datasets: [{
                label: 'Кількість ігор',
                data: Object.values(ranges),
                backgroundColor: 'rgba(124, 58, 237, 0.6)',
                borderColor: 'rgba(124, 58, 237, 1)',
                borderWidth: 1,
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { stepSize: 1 }
                }
            },
            plugins: {
                legend: { display: false },
                title: {
                    display: true,
                    text: 'Кількість ігор у цінових діапазонах',
                    color: '#e2e8f0',
                    font: { size: 16 }
                }
            }
        }
    });
};

// 3. Графік (Залежність Ціни від Рейтингу, або Середня ціна)
// Для різноманітності візьмемо всі ігри і покажемо їх як точки (Scatter) або просто лінію
// Але краще: Середня ціна за категорією
const renderLineChart = (products) => {
    const categoryPrices = {};
    const categoryCount = {};
    
    products.forEach(p => {
        categoryPrices[p.type] = (categoryPrices[p.type] || 0) + p.price;
        categoryCount[p.type] = (categoryCount[p.type] || 0) + 1;
    });

    const labels = Object.keys(categoryPrices).map(type => {
        const types = { 'strategy': 'Стратегії', 'card': 'Карткові', 'coop': 'Кооперативні', 'party': 'Паті' };
        return types[type] || type;
    });
    
    const data = Object.keys(categoryPrices).map(type => {
        return Math.round(categoryPrices[type] / categoryCount[type]);
    });

    chartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Середня ціна (грн)',
                data: data,
                borderColor: 'rgba(6, 182, 212, 1)', // cyan
                backgroundColor: 'rgba(6, 182, 212, 0.2)',
                borderWidth: 3,
                tension: 0.4,
                fill: true,
                pointBackgroundColor: 'rgba(124, 58, 237, 1)',
                pointRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: 'Середня ціна гри в категорії',
                    color: '#e2e8f0',
                    font: { size: 16 }
                }
            }
        }
    });
};

const drawCurrentChart = () => {
    if (!ctx) return;
    destroyChart();
    
    if (currentData.length === 0) {
        // Якщо немає даних (фільтр порожній)
        return;
    }

    if (currentChartType === 'pie') {
        renderPieChart(currentData);
    } else if (currentChartType === 'bar') {
        renderBarChart(currentData);
    } else if (currentChartType === 'line') {
        renderLineChart(currentData);
    }
};

// Обробка кліків по табах
tabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
        // Зняти активний клас з усіх
        tabs.forEach(t => t.classList.remove('active'));
        // Додати поточному
        e.target.classList.add('active');
        
        currentChartType = e.target.getAttribute('data-chart');
        drawCurrentChart();
    });
});

// Слухаємо подію від каталогу (коли змінюються фільтри)
document.addEventListener('filtersChanged', (e) => {
    currentData = e.detail.filtered;
    drawCurrentChart();
});

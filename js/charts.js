/**
 * SpendScope – Chart.js Visualization Manager
 */

const chartInstances = {};

function renderOrUpdateChart(canvasId, config) {
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;
  if (chartInstances[canvasId]) {
    chartInstances[canvasId].destroy();
  }
  chartInstances[canvasId] = new Chart(ctx, config);
}

const commonChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      labels: {
        font: { family: '-apple-system, BlinkMacSystemFont, sans-serif', size: 12 },
        usePointStyle: true
      }
    },
    tooltip: {
      backgroundColor: 'rgba(29, 29, 31, 0.92)',
      padding: 10,
      cornerRadius: 8,
      titleFont: { size: 13, weight: '600' },
      bodyFont: { size: 12.5 }
    }
  }
};

function renderDashboardCharts(series, transactions, monthKey) {
  // 1. Daily Expense Line Chart
  renderOrUpdateChart('dashDailyChart', {
    type: 'line',
    data: {
      labels: series.map((s) => s.dateLabel),
      datasets: [
        {
          label: 'Daily Expense (Rs.)',
          data: series.map((s) => s.daily),
          borderColor: '#007AFF',
          backgroundColor: 'rgba(0, 122, 255, 0.12)',
          fill: true,
          tension: 0.35,
          pointRadius: 3
        }
      ]
    },
    options: {
      ...commonChartOptions,
      plugins: { ...commonChartOptions.plugins, legend: { display: false } },
      scales: {
        y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,0.04)' } },
        x: { grid: { display: false } }
      }
    }
  });

  // 2. Monthly Expense Bar Chart
  const monthlyTotals = {};
  transactions.forEach((tx) => {
    const mk = getMonthKey(tx.date);
    monthlyTotals[mk] = (monthlyTotals[mk] || 0) + Number(tx.amount);
  });
  const sortedMonths = Object.keys(monthlyTotals).sort();

  renderOrUpdateChart('dashMonthlyChart', {
    type: 'bar',
    data: {
      labels: sortedMonths.map((m) => formatMonthLabel(m)),
      datasets: [
        {
          label: 'Monthly Total (Rs.)',
          data: sortedMonths.map((m) => monthlyTotals[m]),
          backgroundColor: sortedMonths.map((m) =>
            m === monthKey ? '#007AFF' : 'rgba(0, 122, 255, 0.3)'
          ),
          borderRadius: 8
        }
      ]
    },
    options: {
      ...commonChartOptions,
      plugins: { ...commonChartOptions.plugins, legend: { display: false } },
      scales: {
        y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,0.04)' } },
        x: { grid: { display: false } }
      }
    }
  });

  // 3. Category Doughnut Chart
  const catTotals = {};
  transactions
    .filter((t) => t.date.startsWith(monthKey))
    .forEach((t) => {
      catTotals[t.category] = (catTotals[t.category] || 0) + Number(t.amount);
    });
  const cats = Object.keys(catTotals);

  renderOrUpdateChart('dashCategoryChart', {
    type: 'doughnut',
    data: {
      labels: cats.length ? cats : ['No Data'],
      datasets: [
        {
          data: cats.length ? cats.map((c) => catTotals[c]) : [1],
          backgroundColor: cats.length
            ? cats.map((c) => CATEGORY_COLORS[c] || '#8E8E93')
            : ['#E5E5EA'],
          borderWidth: 0
        }
      ]
    },
    options: {
      ...commonChartOptions,
      cutout: '65%',
      plugins: {
        ...commonChartOptions.plugins,
        legend: { position: 'bottom', labels: { boxWidth: 10, padding: 12 } }
      }
    }
  });
}

function renderTrendsCharts(series) {
  const labels = series.map((s) => s.dateLabel);

  // 1. Daily Spending
  renderOrUpdateChart('trendDailyChart', {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Daily Spending (Rs.)',
          data: series.map((s) => s.daily),
          backgroundColor: 'rgba(0, 122, 255, 0.75)',
          borderRadius: 6
        }
      ]
    },
    options: { ...commonChartOptions, scales: { y: { beginAtZero: true } } }
  });

  // 2. Cumulative Expense f(x)
  renderOrUpdateChart('trendCumulativeChart', {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Cumulative Expense f(x) (Rs.)',
          data: series.map((s) => s.cumulative),
          borderColor: '#34C759',
          backgroundColor: 'rgba(52, 199, 89, 0.12)',
          fill: true,
          tension: 0.3
        }
      ]
    },
    options: { ...commonChartOptions, scales: { y: { beginAtZero: true } } }
  });

  // 3. First Derivative f'(x) (Central where available, else Forward/Backward)
  const firstDerivData = series.map((_, i) => {
    const res = computeDerivativesAt(series, i);
    if (!res) return null;
    if (res.central.available) return res.central.value;
    if (res.forward.available) return res.forward.value;
    if (res.backward.available) return res.backward.value;
    return null;
  });

  renderOrUpdateChart('trendFirstDerivChart', {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: "First Derivative f'(x) (Rs./day)",
          data: firstDerivData,
          borderColor: '#5856D6',
          backgroundColor: 'rgba(88, 86, 214, 0.1)',
          fill: true,
          tension: 0.3
        }
      ]
    },
    options: commonChartOptions
  });

  // 4. Second Derivative f''(x)
  const secondDerivData = series.map((_, i) => {
    const res = computeDerivativesAt(series, i);
    return res && res.second.available ? res.second.value : null;
  });

  renderOrUpdateChart('trendSecondDerivChart', {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: "Second Derivative f''(x) (Rs./day²)",
          data: secondDerivData,
          borderColor: '#AF52DE',
          backgroundColor: 'rgba(175, 82, 222, 0.1)',
          fill: true,
          tension: 0.3,
          spanGaps: true
        }
      ]
    },
    options: commonChartOptions
  });
}

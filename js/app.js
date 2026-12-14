/**
 * SpendScope – Main Application Controller
 */

let appState = loadState();
let currentPage = 'dashboard';
let selectedMonth = getAvailableMonths(appState.transactions)[0];

// DOM Elements
const pageTitleEl = document.getElementById('pageTitle');
const currentDateEl = document.getElementById('currentDateDisplay');
const sidebarEl = document.getElementById('sidebar');
const toastEl = document.getElementById('toast');

const PAGE_TITLES = {
  dashboard: 'Dashboard',
  'add-expense': 'Add Expense',
  transactions: 'All Transactions',
  'numerical-analysis': 'Numerical Analysis',
  'spending-trends': 'Spending Trends',
  'monthly-reports': 'Monthly Reports',
  settings: 'Settings & Budgets'
};

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  setTimeout(() => toastEl.classList.remove('show'), 2800);
}

function navigateTo(page) {
  if (!PAGE_TITLES[page]) return;
  currentPage = page;

  document.querySelectorAll('.page').forEach((p) => p.classList.remove('active'));
  const target = document.getElementById(`page-${page}`);
  if (target) target.classList.add('active');

  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.page === page);
  });

  pageTitleEl.textContent = PAGE_TITLES[page];
  sidebarEl.classList.remove('open');

  renderCurrentPage();
}

function renderCurrentPage() {
  populateMonthSelectors();
  updateSidebarAndAlerts();

  switch (currentPage) {
    case 'dashboard':
      renderDashboard();
      break;
    case 'transactions':
      renderTransactionsTable();
      break;
    case 'numerical-analysis':
      renderNumericalAnalysis();
      break;
    case 'spending-trends':
      renderSpendingTrends();
      break;
    case 'monthly-reports':
      renderMonthlyReport();
      break;
    case 'settings':
      renderSettings();
      break;
  }
  lucide.createIcons();
}

function populateMonthSelectors() {
  const months = getAvailableMonths(appState.transactions);
  if (!months.includes(selectedMonth)) {
    selectedMonth = months[0];
  }

  const ids = [
    'dashboardMonthSelect',
    'txMonthFilter',
    'numMonthSelect',
    'trendsMonthSelect',
    'reportMonthSelect'
  ];

  ids.forEach((id) => {
    const sel = document.getElementById(id);
    if (!sel) return;
    const prevVal = sel.value;
    sel.innerHTML = '';
    if (id === 'txMonthFilter') {
      const allOpt = document.createElement('option');
      allOpt.value = 'All';
      allOpt.textContent = 'All Months';
      sel.appendChild(allOpt);
    }
    months.forEach((m) => {
      const opt = document.createElement('option');
      opt.value = m;
      opt.textContent = formatMonthLabel(m);
      sel.appendChild(opt);
    });
    if (prevVal && Array.from(sel.options).some((o) => o.value === prevVal)) {
      sel.value = prevVal;
    } else if (id !== 'txMonthFilter') {
      sel.value = selectedMonth;
    }
  });
}

function updateSidebarAndAlerts() {
  const currentMonth = getAvailableMonths(appState.transactions)[0];
  const monthTx = appState.transactions.filter((t) => t.date.startsWith(currentMonth));
  const totalSpent = monthTx.reduce((sum, t) => sum + Number(t.amount), 0);
  const budget = Number(appState.monthlyBudget) || 1;
  const pct = Math.round((totalSpent / budget) * 100);

  document.getElementById('sidebarBudgetPct').textContent = `${pct}%`;
  const bar = document.getElementById('sidebarBudgetBar');
  bar.style.width = `${Math.min(pct, 100)}%`;
  bar.classList.remove('warning', 'danger');
  if (pct >= 100) bar.classList.add('danger');
  else if (pct >= 80) bar.classList.add('warning');

  document.getElementById('sidebarBudgetSub').textContent = `${formatCurrency(totalSpent)} / ${formatCurrency(budget)}`;

  // Alerts for Notification Bell & Banner
  const alerts = [];
  if (pct >= 100) {
    alerts.push({ level: 'danger', text: `Monthly budget exceeded! Spent ${formatCurrency(totalSpent)} of ${formatCurrency(budget)}.` });
  } else if (pct >= 80) {
    alerts.push({ level: 'warning', text: `Approaching monthly budget (${pct}% used).` });
  }

  // Category budget alerts
  const catTotals = {};
  monthTx.forEach((t) => {
    catTotals[t.category] = (catTotals[t.category] || 0) + Number(t.amount);
  });
  Object.entries(appState.categoryBudgets || {}).forEach(([cat, limit]) => {
    if (limit > 0 && (catTotals[cat] || 0) >= limit) {
      alerts.push({ level: 'danger', text: `${cat} budget exceeded (${formatCurrency(catTotals[cat])} / ${formatCurrency(limit)}).` });
    } else if (limit > 0 && (catTotals[cat] || 0) >= limit * 0.8) {
      alerts.push({ level: 'warning', text: `${cat} budget is at ${Math.round(((catTotals[cat] || 0) / limit) * 100)}%.` });
    }
  });

  const notifDot = document.getElementById('notifDot');
  const notifList = document.getElementById('notificationList');
  notifDot.classList.toggle('active', alerts.length > 0);
  notifList.innerHTML = alerts.length
    ? alerts.map((a) => `<div class="notif-item ${a.level}">${a.text}</div>`).join('')
    : '<p class="card-subtitle" style="padding:8px;">All budgets are on track.</p>';

  const banner = document.getElementById('budgetAlertBanner');
  if (alerts.length > 0 && !banner.dataset.dismissed) {
    banner.classList.remove('hidden', 'danger');
    if (alerts[0].level === 'danger') banner.classList.add('danger');
    document.getElementById('budgetAlertText').textContent = alerts[0].text;
  } else {
    banner.classList.add('hidden');
  }
}

/* ==========================================================================
   1. DASHBOARD
   ========================================================================== */
function renderDashboard() {
  const monthKey = document.getElementById('dashboardMonthSelect').value || selectedMonth;
  const monthTx = appState.transactions.filter((t) => t.date.startsWith(monthKey));
  const totalExpenses = monthTx.reduce((s, t) => s + Number(t.amount), 0);
  const income = Number(appState.monthlyIncome) || 0;
  const balance = income - totalExpenses;
  const series = buildDailySeries(appState.transactions, monthKey);
  const avgDaily = series.length ? totalExpenses / series.length : 0;

  document.getElementById('kpiIncome').textContent = formatCurrency(income);
  document.getElementById('kpiExpenses').textContent = formatCurrency(totalExpenses);
  document.getElementById('kpiBalance').textContent = formatCurrency(balance);
  document.getElementById('kpiDailyAvg').textContent = formatCurrency(avgDaily);

  renderDashboardCharts(series, appState.transactions, monthKey);

  // Recent Transactions (top 5)
  const recent = [...monthTx].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  const tbody = document.getElementById('recentTransactionsBody');
  tbody.innerHTML = recent.length
    ? recent
        .map(
          (t) => `
      <tr>
        <td>${t.date}</td>
        <td><div class="tx-title">${t.title}</div><div class="tx-desc">${t.description || ''}</div></td>
        <td><span class="badge">${t.category}</span></td>
        <td>${t.paymentMethod}</td>
        <td class="text-right"><strong>${formatCurrency(t.amount)}</strong></td>
      </tr>`
        )
        .join('')
    : '<tr><td colspan="5" class="text-center">No transactions for this month.</td></tr>';

  // Spending Insights
  const catTotals = {};
  monthTx.forEach((t) => {
    catTotals[t.category] = (catTotals[t.category] || 0) + Number(t.amount);
  });
  const topCat = Object.entries(catTotals).sort((a, b) => b[1] - a[1])[0];

  const budget = Number(appState.monthlyBudget) || 1;
  const budgetPct = Math.round((totalExpenses / budget) * 100);
  const budgetStatus =
    budgetPct >= 100
      ? `Over budget (${budgetPct}% used)`
      : budgetPct >= 80
      ? `Approaching limit (${budgetPct}% used)`
      : `Healthy (${budgetPct}% of budget used)`;

  const insights = [
    {
      icon: 'award',
      title: 'Highest Spending Category',
      desc: topCat ? `${topCat[0]} (${formatCurrency(topCat[1])})` : 'No expenses recorded yet.'
    },
    {
      icon: 'activity',
      title: 'Average Daily Spending',
      desc: `${formatCurrency(avgDaily)} per day across ${series.length || 0} days.`
    },
    {
      icon: 'shield-check',
      title: 'Current Budget Status',
      desc: budgetStatus
    }
  ];

  document.getElementById('dashboardInsightsList').innerHTML = insights
    .map(
      (ins) => `
    <div class="insight-item">
      <div class="insight-icon"><i data-lucide="${ins.icon}"></i></div>
      <div>
        <div class="insight-title">${ins.title}</div>
        <div class="insight-desc">${ins.desc}</div>
      </div>
    </div>`
    )
    .join('');
}

/* ==========================================================================
   2. ADD / EDIT / DELETE EXPENSE
   ========================================================================== */
function resetExpenseForm() {
  document.getElementById('expenseForm').reset();
  document.getElementById('editingExpenseId').value = '';
  document.getElementById('expenseFormTitle').textContent = 'Add New Expense';
  document.getElementById('submitExpenseBtn').innerHTML = '<i data-lucide="check"></i> Add Expense';
  document.getElementById('expDate').value = new Date().toISOString().slice(0, 10);
  document.querySelectorAll('.error-msg').forEach((el) => (el.textContent = ''));
  lucide.createIcons();
}

function handleExpenseSubmit(e) {
  e.preventDefault();
  const id = document.getElementById('editingExpenseId').value;
  const title = document.getElementById('expTitle').value.trim();
  const amount = parseFloat(document.getElementById('expAmount').value);
  const date = document.getElementById('expDate').value;
  const category = document.getElementById('expCategory').value;
  const paymentMethod = document.getElementById('expPayment').value;
  const description = document.getElementById('expDescription').value.trim();

  let valid = true;
  document.querySelectorAll('.error-msg').forEach((el) => (el.textContent = ''));

  if (!title) {
    document.getElementById('errTitle').textContent = 'Please enter an expense title.';
    valid = false;
  }
  if (Number.isNaN(amount) || amount <= 0) {
    document.getElementById('errAmount').textContent = 'Please enter a valid positive amount.';
    valid = false;
  }
  if (!date) {
    document.getElementById('errDate').textContent = 'Please select a date.';
    valid = false;
  }
  if (!category) {
    document.getElementById('errCategory').textContent = 'Please select a category.';
    valid = false;
  }
  if (!paymentMethod) {
    document.getElementById('errPayment').textContent = 'Please select a payment method.';
    valid = false;
  }
  if (!valid) return;

  if (id) {
    const idx = appState.transactions.findIndex((t) => t.id === id);
    if (idx !== -1) {
      appState.transactions[idx] = { id, title, amount, date, category, paymentMethod, description };
      showToast('Expense updated successfully.');
    }
  } else {
    appState.transactions.push({
      id: `tx-${Date.now()}`,
      title,
      amount,
      date,
      category,
      paymentMethod,
      description
    });
    showToast('Expense added successfully.');
  }

  saveState(appState);
  resetExpenseForm();
  navigateTo('transactions');
}

function editTransaction(id) {
  const tx = appState.transactions.find((t) => t.id === id);
  if (!tx) return;
  navigateTo('add-expense');
  document.getElementById('editingExpenseId').value = tx.id;
  document.getElementById('expTitle').value = tx.title;
  document.getElementById('expAmount').value = tx.amount;
  document.getElementById('expDate').value = tx.date;
  document.getElementById('expCategory').value = tx.category;
  document.getElementById('expPayment').value = tx.paymentMethod;
  document.getElementById('expDescription').value = tx.description || '';
  document.getElementById('expenseFormTitle').textContent = 'Edit Expense';
  document.getElementById('submitExpenseBtn').innerHTML = '<i data-lucide="save"></i> Update Expense';
  lucide.createIcons();
}

function deleteTransaction(id) {
  appState.transactions = appState.transactions.filter((t) => t.id !== id);
  saveState(appState);
  showToast('Transaction deleted.');
  renderCurrentPage();
}

/* ==========================================================================
   3. ALL TRANSACTIONS
   ========================================================================== */
function renderTransactionsTable() {
  const monthFilter = document.getElementById('txMonthFilter').value;
  const catFilter = document.getElementById('txCategoryFilter').value;
  const query = document.getElementById('globalSearchInput').value.trim().toLowerCase();

  const filtered = appState.transactions
    .filter((t) => (monthFilter === 'All' ? true : t.date.startsWith(monthFilter)))
    .filter((t) => (catFilter === 'All' ? true : t.category === catFilter))
    .filter((t) =>
      query
        ? t.title.toLowerCase().includes(query) ||
          t.category.toLowerCase().includes(query) ||
          (t.description || '').toLowerCase().includes(query)
        : true
    )
    .sort((a, b) => b.date.localeCompare(a.date));

  const tbody = document.getElementById('allTransactionsBody');
  const emptyEl = document.getElementById('txEmptyState');

  if (filtered.length === 0) {
    tbody.innerHTML = '';
    emptyEl.classList.remove('hidden');
    return;
  }

  emptyEl.classList.add('hidden');
  tbody.innerHTML = filtered
    .map(
      (t) => `
    <tr>
      <td>${t.date}</td>
      <td><div class="tx-title">${t.title}</div><div class="tx-desc">${t.description || ''}</div></td>
      <td><span class="badge">${t.category}</span></td>
      <td>${t.paymentMethod}</td>
      <td class="text-right"><strong>${formatCurrency(t.amount)}</strong></td>
      <td class="text-center">
        <div class="action-btns">
          <button class="action-icon-btn" onclick="editTransaction('${t.id}')" title="Edit"><i data-lucide="pencil"></i></button>
          <button class="action-icon-btn delete" onclick="deleteTransaction('${t.id}')" title="Delete"><i data-lucide="trash-2"></i></button>
        </div>
      </td>
    </tr>`
    )
    .join('');
}

/* ==========================================================================
   4. NUMERICAL ANALYSIS
   ========================================================================== */
function renderNumericalAnalysis() {
  const source = document.getElementById('numDataSource').value;
  const monthGroup = document.getElementById('numMonthGroup');
  monthGroup.style.display = source === 'example' ? 'none' : 'flex';

  const monthKey = document.getElementById('numMonthSelect').value || selectedMonth;
  const series = source === 'example' ? EXAMPLE_FIVE_DAY_SERIES : buildDailySeries(appState.transactions, monthKey);

  const pointSelect = document.getElementById('numPointSelect');
  const prevIdx = pointSelect.value;
  pointSelect.innerHTML = '';

  if (series.length === 0) {
    document.getElementById('numTableHead').innerHTML = '<th>No Data</th>';
    document.getElementById('numTableDaily').innerHTML = '<td>No transactions found for this month.</td>';
    document.getElementById('numTableCum').innerHTML = '';
    document.getElementById('mathCardsGrid').innerHTML =
      '<div class="card empty-state"><h4>Insufficient Data</h4><p>Add expenses in this month to run numerical differentiation.</p></div>';
    return;
  }

  series.forEach((s, i) => {
    const opt = document.createElement('option');
    opt.value = i;
    opt.textContent = `${s.dateLabel} (f(${s.day}) = Rs. ${s.cumulative.toLocaleString('en-IN')})`;
    pointSelect.appendChild(opt);
  });

  // Default to Day 3 (index 2) if available so all 4 methods are demonstrated
  if (prevIdx !== '' && Number(prevIdx) < series.length) {
    pointSelect.value = prevIdx;
  } else {
    pointSelect.value = series.length >= 3 ? 2 : 0;
  }

  // Render Cumulative Data Table
  document.getElementById('numTableHead').innerHTML =
    '<th>Metric</th>' + series.map((s) => `<th class="text-right">${s.dateLabel}</th>`).join('');
  document.getElementById('numTableDaily').innerHTML =
    '<td><strong>Daily Expense</strong></td>' +
    series.map((s) => `<td class="text-right">${formatCurrency(s.daily)}</td>`).join('');
  document.getElementById('numTableCum').innerHTML =
    '<td><strong>Cumulative f(x)</strong></td>' +
    series.map((s) => `<td class="text-right"><strong>${formatCurrency(s.cumulative)}</strong></td>`).join('');

  const idx = parseInt(pointSelect.value, 10);
  const res = computeDerivativesAt(series, idx);
  if (!res) return;

  const methods = [
    { title: 'A. Forward Difference', badge: 'First Derivative', data: res.forward },
    { title: 'B. Backward Difference', badge: 'First Derivative', data: res.backward },
    { title: 'C. Central Difference', badge: 'Most Accurate f\'(x)', data: res.central },
    { title: 'D. Second Derivative', badge: 'Acceleration f\'\'(x)', data: res.second }
  ];

  document.getElementById('mathCardsGrid').innerHTML = methods
    .map((m) => {
      if (!m.data.available) {
        return `
        <div class="math-card">
          <div class="math-card-header">
            <h4>${m.title}</h4>
            <span class="badge">${m.badge}</span>
          </div>
          <div class="formula-box">${m.data.formula}</div>
          <p class="math-explanation">${m.data.reason}</p>
        </div>`;
      }
      return `
      <div class="math-card">
        <div class="math-card-header">
          <h4>${m.title}</h4>
          <span class="badge blue">${m.badge}</span>
        </div>
        <div class="formula-box">${m.data.formula}</div>
        <div class="math-steps">
          ${m.data.steps.map((st) => `<div class="math-step-line">${st}</div>`).join('')}
        </div>
        <div class="math-result">
          <span>Result:</span>
          <span class="math-result-val">${m.data.value.toLocaleString('en-IN', { maximumFractionDigits: 2 })} ${m.data.unit}</span>
        </div>
        <p class="math-explanation">${m.data.explanation}</p>
      </div>`;
    })
    .join('');
}

/* ==========================================================================
   5. SPENDING TRENDS
   ========================================================================== */
function renderSpendingTrends() {
  const monthKey = document.getElementById('trendsMonthSelect').value || selectedMonth;
  const series = buildDailySeries(appState.transactions, monthKey);
  renderTrendsCharts(series);

  // Highest Spending Days
  const topDays = [...series].sort((a, b) => b.daily - a.daily).slice(0, 3);
  document.getElementById('highestSpendingDaysList').innerHTML = topDays.length
    ? topDays
        .map(
          (d, i) => `
      <div class="insight-item">
        <div class="insight-icon"><i data-lucide="flame"></i></div>
        <div>
          <div class="insight-title">#${i + 1} ${d.dateLabel}</div>
          <div class="insight-desc">Spent ${formatCurrency(d.daily)} (Cumulative: ${formatCurrency(d.cumulative)})</div>
        </div>
      </div>`
        )
        .join('')
    : '<p class="card-subtitle">No spending data for this month.</p>';

  // Acceleration Insights
  const accelItems = [];
  for (let i = 1; i < series.length - 1; i++) {
    const r = computeDerivativesAt(series, i);
    if (r && r.second.available && r.second.value !== 0) {
      accelItems.push({
        day: series[i].dateLabel,
        val: r.second.value
      });
    }
  }
  const topAccel = accelItems.sort((a, b) => Math.abs(b.val) - Math.abs(a.val)).slice(0, 3);
  document.getElementById('accelerationInsightsList').innerHTML = topAccel.length
    ? topAccel
        .map(
          (a) => `
      <div class="insight-item">
        <div class="insight-icon"><i data-lucide="${a.val > 0 ? 'trending-up' : 'trending-down'}"></i></div>
        <div>
          <div class="insight-title">${a.day}: ${a.val > 0 ? 'Accelerating' : 'Decelerating'}</div>
          <div class="insight-desc">f''(x) = ${a.val.toFixed(2)} Rs./day²</div>
        </div>
      </div>`
        )
        .join('')
    : '<p class="card-subtitle">Add at least 3 days of data to see acceleration insights.</p>';
}

/* ==========================================================================
   6. MONTHLY REPORTS
   ========================================================================== */
function renderMonthlyReport() {
  const monthKey = document.getElementById('reportMonthSelect').value || selectedMonth;
  const monthTx = appState.transactions.filter((t) => t.date.startsWith(monthKey));
  const totalExpenses = monthTx.reduce((s, t) => s + Number(t.amount), 0);
  const income = Number(appState.monthlyIncome) || 0;
  const balance = income - totalExpenses;
  const series = buildDailySeries(appState.transactions, monthKey);
  const avgDaily = series.length ? totalExpenses / series.length : 0;

  document.getElementById('reportMonthTitle').textContent = formatMonthLabel(monthKey);
  document.getElementById('reportGeneratedDate').textContent = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  document.getElementById('repIncome').textContent = formatCurrency(income);
  document.getElementById('repExpenses').textContent = formatCurrency(totalExpenses);
  document.getElementById('repBalance').textContent = formatCurrency(balance);
  document.getElementById('repDailyAvg').textContent = formatCurrency(avgDaily);

  const catTotals = {};
  monthTx.forEach((t) => {
    catTotals[t.category] = (catTotals[t.category] || 0) + Number(t.amount);
  });

  document.getElementById('repCategoryBody').innerHTML = CATEGORIES.map((cat) => {
    const spent = catTotals[cat] || 0;
    const budget = (appState.categoryBudgets && appState.categoryBudgets[cat]) || 0;
    const share = totalExpenses > 0 ? ((spent / totalExpenses) * 100).toFixed(1) : '0.0';
    return `
    <tr>
      <td>${cat}</td>
      <td class="text-right">${formatCurrency(spent)}</td>
      <td class="text-right">${formatCurrency(budget)}</td>
      <td class="text-right">${share}%</td>
    </tr>`;
  }).join('');

  // Numerical summary at midpoint
  const midIdx = Math.floor(series.length / 2);
  const midRes = series.length >= 3 ? computeDerivativesAt(series, midIdx) : null;
  document.getElementById('repNumericalSummary').innerHTML = midRes
    ? `
    <div class="insight-item">
      <div class="insight-icon"><i data-lucide="sigma"></i></div>
      <div>
        <div class="insight-title">Mid-Month Spending Velocity (${series[midIdx].dateLabel})</div>
        <div class="insight-desc">Central Difference f'(${series[midIdx].day}) = ${midRes.central.available ? midRes.central.value.toFixed(2) + ' Rs./day' : 'N/A'}</div>
      </div>
    </div>
    <div class="insight-item">
      <div class="insight-icon"><i data-lucide="activity"></i></div>
      <div>
        <div class="insight-title">Spending Acceleration</div>
        <div class="insight-desc">${midRes.second.available ? midRes.second.explanation : 'Insufficient data'}</div>
      </div>
    </div>`
    : '<p class="card-subtitle">At least 3 days of transactions are needed for numerical differentiation summary.</p>';
}

/* ==========================================================================
   7. SETTINGS & BUDGETS
   ========================================================================== */
function renderSettings() {
  document.getElementById('setMonthlyIncome').value = appState.monthlyIncome;
  document.getElementById('setMonthlyBudget').value = appState.monthlyBudget;

  const container = document.getElementById('categoryBudgetInputs');
  container.innerHTML = CATEGORIES.map(
    (cat) => `
    <div class="form-group">
      <label for="budget-${cat}">${cat} (Rs.)</label>
      <input type="number" id="budget-${cat}" data-cat="${cat}" min="0" step="any" value="${(appState.categoryBudgets && appState.categoryBudgets[cat]) || 0}" />
    </div>`
  ).join('');
}

/* ==========================================================================
   INITIALIZATION & EVENT LISTENERS
   ========================================================================== */
function initApp() {
  currentDateEl.textContent = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  resetExpenseForm();

  // Sidebar navigation
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => navigateTo(btn.dataset.page));
  });

  // Quick nav buttons
  document.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById('profileMenu').classList.remove('open');
      navigateTo(btn.dataset.nav);
    });
  });

  // Mobile menu
  document.getElementById('mobileMenuBtn').addEventListener('click', () => sidebarEl.classList.add('open'));
  document.getElementById('sidebarCloseBtn').addEventListener('click', () => sidebarEl.classList.remove('open'));

  // Dropdowns
  document.getElementById('notificationBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    document.getElementById('profileMenu').classList.remove('open');
    document.getElementById('notificationMenu').classList.toggle('open');
  });
  document.getElementById('profileBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    document.getElementById('notificationMenu').classList.remove('open');
    document.getElementById('profileMenu').classList.toggle('open');
  });
  document.addEventListener('click', () => {
    document.getElementById('notificationMenu').classList.remove('open');
    document.getElementById('profileMenu').classList.remove('open');
  });

  // Alert banner close
  document.getElementById('closeAlertBanner').addEventListener('click', () => {
    const banner = document.getElementById('budgetAlertBanner');
    banner.dataset.dismissed = '1';
    banner.classList.add('hidden');
  });

  // Reset demo data
  document.getElementById('resetDemoBtn').addEventListener('click', () => {
    appState = getDefaultState();
    saveState(appState);
    showToast('Sample data restored.');
    renderCurrentPage();
  });

  // Global search
  document.getElementById('globalSearchInput').addEventListener('input', () => {
    if (currentPage !== 'transactions') navigateTo('transactions');
    else renderTransactionsTable();
  });

  // Expense form
  document.getElementById('expenseForm').addEventListener('submit', handleExpenseSubmit);
  document.getElementById('cancelExpenseBtn').addEventListener('click', () => {
    resetExpenseForm();
    navigateTo('dashboard');
  });

  // Filters & selectors
  document.getElementById('dashboardMonthSelect').addEventListener('change', renderDashboard);
  document.getElementById('txMonthFilter').addEventListener('change', renderTransactionsTable);
  document.getElementById('txCategoryFilter').addEventListener('change', renderTransactionsTable);
  document.getElementById('numDataSource').addEventListener('change', renderNumericalAnalysis);
  document.getElementById('numMonthSelect').addEventListener('change', renderNumericalAnalysis);
  document.getElementById('numPointSelect').addEventListener('change', renderNumericalAnalysis);
  document.getElementById('trendsMonthSelect').addEventListener('change', renderSpendingTrends);
  document.getElementById('reportMonthSelect').addEventListener('change', renderMonthlyReport);
  document.getElementById('printReportBtn').addEventListener('click', () => window.print());

  // Settings forms
  document.getElementById('generalSettingsForm').addEventListener('submit', (e) => {
    e.preventDefault();
    appState.monthlyIncome = parseFloat(document.getElementById('setMonthlyIncome').value) || 0;
    appState.monthlyBudget = parseFloat(document.getElementById('setMonthlyBudget').value) || 0;
    saveState(appState);
    updateSidebarAndAlerts();
    showToast('Income and monthly budget saved.');
  });

  document.getElementById('categoryBudgetsForm').addEventListener('submit', (e) => {
    e.preventDefault();
    document.querySelectorAll('#categoryBudgetInputs input').forEach((inp) => {
      appState.categoryBudgets[inp.dataset.cat] = parseFloat(inp.value) || 0;
    });
    saveState(appState);
    updateSidebarAndAlerts();
    showToast('Category budgets saved.');
  });

  renderCurrentPage();
}

document.addEventListener('DOMContentLoaded', initApp);

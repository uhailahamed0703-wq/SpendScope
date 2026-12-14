/**
 * SpendScope – Data Store & LocalStorage Persistence
 */

const STORAGE_KEY = 'spendscope_state_v1';

const CATEGORIES = [
  'Food',
  'Transport',
  'Education',
  'Shopping',
  'Entertainment',
  'Bills',
  'Health',
  'Other'
];

const CATEGORY_COLORS = {
  Food: '#007AFF',
  Transport: '#5856D6',
  Education: '#34C759',
  Shopping: '#FF9500',
  Entertainment: '#AF52DE',
  Bills: '#FF3B30',
  Health: '#00C7BE',
  Other: '#8E8E93'
};

/**
 * Exact 5-day sample cumulative expense dataset from specification:
 * Day 1: 500, Day 2: 700, Day 3: 1000, Day 4: 1400, Day 5: 1900
 */
const EXAMPLE_FIVE_DAY_SERIES = [
  { day: 1, dateLabel: 'Day 1', daily: 500, cumulative: 500 },
  { day: 2, dateLabel: 'Day 2', daily: 200, cumulative: 700 },
  { day: 3, dateLabel: 'Day 3', daily: 300, cumulative: 1000 },
  { day: 4, dateLabel: 'Day 4', daily: 400, cumulative: 1400 },
  { day: 5, dateLabel: 'Day 5', daily: 500, cumulative: 1900 }
];

function getDefaultState() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const prevDate = new Date(yyyy, now.getMonth() - 1, 1);
  const pyyyy = prevDate.getFullYear();
  const pmm = String(prevDate.getMonth() + 1).padStart(2, '0');

  return {
    monthlyIncome: 65000,
    monthlyBudget: 35000,
    categoryBudgets: {
      Food: 8000,
      Transport: 4000,
      Education: 5000,
      Shopping: 6000,
      Entertainment: 3000,
      Bills: 6000,
      Health: 2000,
      Other: 1000
    },
    transactions: [
      // Current month realistic transactions
      { id: 'tx-1', title: 'Weekly Groceries', amount: 1850, date: `${yyyy}-${mm}-01`, category: 'Food', paymentMethod: 'UPI / Online', description: 'Fresh produce and pantry staples' },
      { id: 'tx-2', title: 'Metro & Cab Pass', amount: 650, date: `${yyyy}-${mm}-02`, category: 'Transport', paymentMethod: 'Debit Card', description: 'Monthly commute recharge' },
      { id: 'tx-3', title: 'Online Course Subscription', amount: 1200, date: `${yyyy}-${mm}-03`, category: 'Education', paymentMethod: 'Credit Card', description: 'Data science & calculus course' },
      { id: 'tx-4', title: 'Electricity & Internet Bill', amount: 2400, date: `${yyyy}-${mm}-04`, category: 'Bills', paymentMethod: 'Bank Transfer', description: 'Monthly utility bills' },
      { id: 'tx-5', title: 'Dinner with Friends', amount: 1100, date: `${yyyy}-${mm}-05`, category: 'Food', paymentMethod: 'UPI / Online', description: 'Weekend restaurant' },
      { id: 'tx-6', title: 'Running Shoes', amount: 3200, date: `${yyyy}-${mm}-06`, category: 'Shopping', paymentMethod: 'Credit Card', description: 'Sports gear' },
      { id: 'tx-7', title: 'Movie Tickets & Snacks', amount: 750, date: `${yyyy}-${mm}-07`, category: 'Entertainment', paymentMethod: 'UPI / Online', description: 'IMAX evening show' },
      { id: 'tx-8', title: 'Pharmacy & Vitamins', amount: 680, date: `${yyyy}-${mm}-08`, category: 'Health', paymentMethod: 'Cash', description: 'Monthly supplements' },
      { id: 'tx-9', title: 'Coffee & Lunch', amount: 420, date: `${yyyy}-${mm}-09`, category: 'Food', paymentMethod: 'UPI / Online', description: 'Workday cafe' },
      { id: 'tx-10', title: 'Fuel Refill', amount: 1500, date: `${yyyy}-${mm}-10`, category: 'Transport', paymentMethod: 'Credit Card', description: 'Full tank' },
      { id: 'tx-11', title: 'Technical Books', amount: 950, date: `${yyyy}-${mm}-11`, category: 'Education', paymentMethod: 'Debit Card', description: 'Reference textbooks' },
      { id: 'tx-12', title: 'Supermarket Run', amount: 1650, date: `${yyyy}-${mm}-12`, category: 'Food', paymentMethod: 'UPI / Online', description: 'Household supplies' },
      // Previous month transactions for comparison
      { id: 'tx-p1', title: 'Monthly Rent & Utilities', amount: 8500, date: `${pyyyy}-${pmm}-03`, category: 'Bills', paymentMethod: 'Bank Transfer', description: 'Previous month utilities' },
      { id: 'tx-p2', title: 'Groceries & Dining', amount: 5200, date: `${pyyyy}-${pmm}-09`, category: 'Food', paymentMethod: 'UPI / Online', description: 'Food expenses' },
      { id: 'tx-p3', title: 'Winter Jacket', amount: 4100, date: `${pyyyy}-${pmm}-15`, category: 'Shopping', paymentMethod: 'Credit Card', description: 'Apparel' },
      { id: 'tx-p4', title: 'Commute & Fuel', amount: 2300, date: `${pyyyy}-${pmm}-20`, category: 'Transport', paymentMethod: 'Debit Card', description: 'Travel' }
    ]
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const def = getDefaultState();
      saveState(def);
      return def;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.transactions)) {
      const def = getDefaultState();
      saveState(def);
      return def;
    }
    return parsed;
  } catch (err) {
    console.error('Failed to load state from LocalStorage:', err);
    return getDefaultState();
  }
}

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('Failed to save state to LocalStorage:', err);
  }
}

function formatCurrency(amount) {
  const num = Number(amount) || 0;
  const sign = num < 0 ? '-' : '';
  return `${sign}Rs. ${Math.abs(num).toLocaleString('en-IN', {
    maximumFractionDigits: 2
  })}`;
}

function getMonthKey(dateStr) {
  return dateStr ? dateStr.slice(0, 7) : '';
}

function formatMonthLabel(monthKey) {
  if (!monthKey) return '';
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function getAvailableMonths(transactions) {
  const set = new Set();
  const now = new Date();
  set.add(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
  transactions.forEach((tx) => {
    if (tx.date) set.add(getMonthKey(tx.date));
  });
  return Array.from(set).sort().reverse();
}

// あおぞら家計簿 — 家計データと保存ストア
// 収支・予算・貯金目標の初期データと、localStorage への読み書きを担う。

'use strict';

// 支出カテゴリと表示色
const CATEGORIES = [
  { id: 'food', label: '食費', color: '#d96c4a' },
  { id: 'housing', label: '住居費', color: '#5b7fa6' },
  { id: 'utility', label: '光熱費', color: '#e8a13a' },
  { id: 'phone', label: '通信費', color: '#7a68a6' },
  { id: 'transport', label: '交通費', color: '#4a9e8f' },
  { id: 'education', label: '教育費', color: '#c65d7b' },
  { id: 'fun', label: '娯楽費', color: '#8a9a5b' },
  { id: 'daily', label: '日用品', color: '#a0855b' },
  { id: 'medical', label: '医療費', color: '#6b8e9e' },
  { id: 'other', label: 'その他', color: '#9a9a9a' },
];

const INCOME_CATEGORIES = [
  { id: 'salary', label: '給与' },
  { id: 'side', label: '副収入' },
  { id: 'other-income', label: 'その他収入' },
];

function categoryLabel(id) {
  const found = CATEGORIES.find(function (c) { return c.id === id; });
  if (found) return found.label;
  const inc = INCOME_CATEGORIES.find(function (c) { return c.id === id; });
  return inc ? inc.label : id;
}

function categoryColor(id) {
  const found = CATEGORIES.find(function (c) { return c.id === id; });
  return found ? found.color : '#9a9a9a';
}

// 2026年10月・11月の明細。11月は29日までの記録。
const SEED_TRANSACTIONS = [
  // ---- 2026年10月 ----
  { id: 't-101', date: '2026-10-01', kind: 'expense', category: 'housing', amount: 98000, memo: '家賃（10月分）' },
  { id: 't-102', date: '2026-10-01', kind: 'expense', category: 'utility', amount: 7980, memo: '電気代（9月分）' },
  { id: 't-103', date: '2026-10-02', kind: 'expense', category: 'food', amount: 11820, memo: 'スーパー（週末まとめ買い）' },
  { id: 't-104', date: '2026-10-03', kind: 'expense', category: 'daily', amount: 4870, memo: '洗剤・ティッシュほか' },
  { id: 't-105', date: '2026-10-05', kind: 'expense', category: 'transport', amount: 12800, memo: '通勤定期（10月分）' },
  { id: 't-106', date: '2026-10-06', kind: 'expense', category: 'food', amount: 9420, memo: 'スーパー' },
  { id: 't-107', date: '2026-10-08', kind: 'expense', category: 'education', amount: 12000, memo: '長男のそろばん教室' },
  { id: 't-108', date: '2026-10-09', kind: 'expense', category: 'food', amount: 14760, memo: 'スーパー・お米10kg' },
  { id: 't-109', date: '2026-10-10', kind: 'expense', category: 'phone', amount: 14800, memo: '携帯3回線＋光回線' },
  { id: 't-110', date: '2026-10-12', kind: 'expense', category: 'utility', amount: 6410, memo: 'ガス代（9月分）' },
  { id: 't-111', date: '2026-10-14', kind: 'income', category: 'salary', amount: 520000, memo: '給与（10月分）' },
  { id: 't-112', date: '2026-10-14', kind: 'expense', category: 'food', amount: 10380, memo: 'スーパー' },
  { id: 't-113', date: '2026-10-16', kind: 'expense', category: 'fun', amount: 5400, memo: '家族でボウリング' },
  { id: 't-114', date: '2026-10-17', kind: 'expense', category: 'food', amount: 12940, memo: 'スーパー' },
  { id: 't-115', date: '2026-10-18', kind: 'expense', category: 'medical', amount: 2310, memo: '次男の小児科' },
  { id: 't-116', date: '2026-10-20', kind: 'expense', category: 'transport', amount: 5890, memo: 'ガソリン' },
  { id: 't-117', date: '2026-10-21', kind: 'expense', category: 'food', amount: 11230, memo: 'スーパー' },
  { id: 't-118', date: '2026-10-22', kind: 'income', category: 'side', amount: 32000, memo: '副業ライティング' },
  { id: 't-119', date: '2026-10-24', kind: 'expense', category: 'education', amount: 6800, memo: '長男のドリル・文房具' },
  { id: 't-120', date: '2026-10-25', kind: 'expense', category: 'food', amount: 15840, memo: 'スーパー・ハロウィン食材' },
  { id: 't-121', date: '2026-10-26', kind: 'expense', category: 'utility', amount: 4980, memo: '水道代（9〜10月分）' },
  { id: 't-122', date: '2026-10-27', kind: 'expense', category: 'fun', amount: 8200, memo: '外食（回転寿司）' },
  { id: 't-123', date: '2026-10-28', kind: 'expense', category: 'food', amount: 9840, memo: 'スーパー' },
  { id: 't-124', date: '2026-10-29', kind: 'expense', category: 'daily', amount: 3640, memo: 'シャンプー・歯ブラシほか' },
  { id: 't-125', date: '2026-10-30', kind: 'expense', category: 'transport', amount: 3180, memo: '電車・バス' },
  { id: 't-126', date: '2026-10-31', kind: 'expense', category: 'food', amount: 12750, memo: 'スーパー（月末まとめ買い）' },
  // ---- 2026年11月（29日まで） ----
  { id: 't-201', date: '2026-11-01', kind: 'expense', category: 'housing', amount: 98000, memo: '家賃（11月分）' },
  { id: 't-202', date: '2026-11-01', kind: 'expense', category: 'utility', amount: 8420, memo: '電気代（10月分）' },
  { id: 't-203', date: '2026-11-02', kind: 'expense', category: 'food', amount: 12480, memo: 'スーパー（週末まとめ買い）' },
  { id: 't-204', date: '2026-11-03', kind: 'expense', category: 'daily', amount: 5360, memo: '洗剤・ゴミ袋ほか' },
  { id: 't-205', date: '2026-11-04', kind: 'expense', category: 'transport', amount: 12800, memo: '通勤定期（11月分）' },
  { id: 't-206', date: '2026-11-05', kind: 'expense', category: 'food', amount: 8930, memo: 'スーパー' },
  { id: 't-207', date: '2026-11-06', kind: 'expense', category: 'fun', amount: 3600, memo: '映画（家族4人）' },
  { id: 't-208', date: '2026-11-07', kind: 'expense', category: 'medical', amount: 4200, memo: '歯科検診' },
  { id: 't-209', date: '2026-11-08', kind: 'expense', category: 'food', amount: 15230, memo: 'スーパー・お米10kg' },
  { id: 't-210', date: '2026-11-09', kind: 'expense', category: 'phone', amount: 14800, memo: '携帯3回線＋光回線' },
  { id: 't-211', date: '2026-11-10', kind: 'expense', category: 'education', amount: 12000, memo: '長男のそろばん教室' },
  { id: 't-212', date: '2026-11-12', kind: 'expense', category: 'food', amount: 11040, memo: 'スーパー' },
  { id: 't-213', date: '2026-11-13', kind: 'expense', category: 'utility', amount: 6780, memo: 'ガス代（10月分）' },
  { id: 't-214', date: '2026-11-14', kind: 'income', category: 'salary', amount: 520000, memo: '給与（11月分）' },
  { id: 't-215', date: '2026-11-14', kind: 'expense', category: 'food', amount: 9860, memo: 'スーパー' },
  { id: 't-216', date: '2026-11-15', kind: 'expense', category: 'transport', amount: 6200, memo: 'ガソリン' },
  { id: 't-217', date: '2026-11-16', kind: 'expense', category: 'daily', amount: 4210, memo: 'キッチンペーパーほか' },
  { id: 't-218', date: '2026-11-18', kind: 'expense', category: 'food', amount: 13450, memo: 'スーパー' },
  { id: 't-219', date: '2026-11-19', kind: 'expense', category: 'fun', amount: 2800, memo: '書籍（長男の図鑑）' },
  { id: 't-220', date: '2026-11-20', kind: 'income', category: 'side', amount: 38000, memo: '副業ライティング' },
  { id: 't-221', date: '2026-11-20', kind: 'expense', category: 'medical', amount: 1850, memo: '薬局（風邪薬）' },
  { id: 't-222', date: '2026-11-21', kind: 'expense', category: 'food', amount: 16890, memo: 'スーパー（週末まとめ買い）' },
  { id: 't-223', date: '2026-11-22', kind: 'expense', category: 'transport', amount: 3420, memo: '電車・バス' },
  { id: 't-224', date: '2026-11-23', kind: 'expense', category: 'fun', amount: 7800, memo: '外食（焼肉）' },
  { id: 't-225', date: '2026-11-24', kind: 'expense', category: 'food', amount: 10230, memo: 'スーパー' },
  { id: 't-226', date: '2026-11-25', kind: 'expense', category: 'education', amount: 5600, memo: '長男の教材' },
  { id: 't-227', date: '2026-11-26', kind: 'expense', category: 'utility', amount: 5120, memo: '水道代（10〜11月分）' },
  { id: 't-228', date: '2026-11-27', kind: 'expense', category: 'food', amount: 12980, memo: 'スーパー' },
  { id: 't-229', date: '2026-11-28', kind: 'expense', category: 'daily', amount: 3980, memo: 'トイレットペーパーほか' },
  { id: 't-230', date: '2026-11-29', kind: 'expense', category: 'food', amount: 7460, memo: 'スーパー' },
];

// 明細がない月（2026年6〜9月）の月次集計。推移グラフで使う。
const SEED_MONTHLY_HISTORY = [
  { month: '2026-06', income: 545000, expense: 372400 },
  { month: '2026-07', income: 558000, expense: 401200 },
  { month: '2026-08', income: 552000, expense: 428600 },
  { month: '2026-09', income: 549000, expense: 365800 },
];

// カテゴリ別月予算（2026年11月）
const SEED_BUDGETS = {
  food: 90000,
  housing: 98000,
  utility: 22000,
  phone: 16000,
  transport: 25000,
  education: 20000,
  fun: 15000,
  daily: 12000,
  medical: 8000,
  other: 10000,
};

// 貯金目標
const SEED_GOALS = [
  { id: 'g-1', name: '家族旅行・沖縄', target: 300000, saved: 184000, note: '来年夏の4人旅行' },
  { id: 'g-2', name: '教育資金', target: 1000000, saved: 642000, note: '長男の進学に備えて' },
  { id: 'g-3', name: '車の買い替え', target: 1500000, saved: 320000, note: '今の車は13年目' },
];

const STORAGE_KEY = 'aozora-kakeibo-v1';

function seedState() {
  return {
    transactions: SEED_TRANSACTIONS.slice(),
    monthlyHistory: SEED_MONTHLY_HISTORY.slice(),
    budgets: Object.assign({}, SEED_BUDGETS),
    goals: SEED_GOALS.map(function (g) { return Object.assign({}, g); }),
  };
}

function loadState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedState();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.transactions)) return seedState();
    return parsed;
  } catch (err) {
    return seedState();
  }
}

function saveState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    // 保存に失敗しても表示は続ける
  }
}

function resetState() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch (err) {
    // 無視する
  }
  return seedState();
}

// ---- 集計ヘルパー ----

function monthOf(dateStr) {
  return dateStr.slice(0, 7);
}

function transactionsInMonth(state, month) {
  return state.transactions.filter(function (t) { return monthOf(t.date) === month; });
}

function sumByKind(list, kind) {
  return list.reduce(function (total, t) {
    return t.kind === kind ? total + t.amount : total;
  }, 0);
}

function monthTotals(state, month) {
  const list = transactionsInMonth(state, month);
  const income = sumByKind(list, 'income');
  const expense = sumByKind(list, 'expense');
  return { income: income, expense: expense, balance: income - expense };
}

function monthlyTrend(state) {
  // 明細のある月は明細から、ない月は保存済み集計から作る
  const months = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];
  return months.map(function (month) {
    const fromHistory = state.monthlyHistory.find(function (h) { return h.month === month; });
    if (fromHistory) return fromHistory;
    const totals = monthTotals(state, month);
    return { month: month, income: totals.income, expense: totals.expense };
  });
}

function categoryTotals(state, month) {
  const list = transactionsInMonth(state, month).filter(function (t) { return t.kind === 'expense'; });
  const totals = {};
  list.forEach(function (t) {
    totals[t.category] = (totals[t.category] || 0) + t.amount;
  });
  return totals;
}

function formatYen(amount) {
  return '¥' + amount.toLocaleString('ja-JP');
}

function formatMonthLabel(month) {
  const parts = month.split('-');
  return Number(parts[0]) + '年' + Number(parts[1]) + '月';
}

function formatDateLabel(dateStr) {
  const parts = dateStr.split('-');
  return Number(parts[1]) + '/' + Number(parts[2]);
}

function savingsRate(income, expense) {
  if (income <= 0) return 0;
  return Math.max(0, Math.round((income - expense) / income * 100));
}

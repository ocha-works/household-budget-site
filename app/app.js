// あおぞら家計簿 — ルーターとページ表示・操作
// ハッシュルートで5ページを切り替え、入力・削除・予算変更・積立を処理する。

'use strict';

let state = loadState();
let currentMonth = '2026-11';
let txFilterKind = 'all';
let txFilterCategory = 'all';

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function monthOptions(selected) {
  const months = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];
  return months.map(function (m) {
    const sel = m === selected ? ' selected' : '';
    return '<option value="' + m + '"' + sel + '>' + formatMonthLabel(m) + '</option>';
  }).join('');
}

function navHtml(active) {
  const links = [
    ['#/', 'ダッシュボード'],
    ['#/transactions', '家計簿'],
    ['#/budget', '予算'],
    ['#/reports', 'レポート'],
    ['#/goals', '貯金目標'],
  ];
  return '<nav class="main-nav" aria-label="ページ一覧">' + links.map(function (link) {
    const cls = link[0] === active ? ' class="active"' : '';
    return '<a href="' + link[0] + '"' + cls + '>' + link[1] + '</a>';
  }).join('') + '</nav>';
}

function headerHtml(active, title, subtitle) {
  return '<header class="site-header"><div class="brand"><span class="brand-mark" aria-hidden="true">☀</span>' +
    '<div><a class="brand-name" href="#/">あおぞら家計簿</a>' +
    '<p class="brand-sub">あおぞら家（4人家族）の家計を、見える化する。</p></div></div>' +
    navHtml(active) + '</header>' +
    '<section class="page-head"><h1>' + title + '</h1><p>' + subtitle + '</p></section>';
}

function monthPickerHtml() {
  return '<label class="month-picker">表示する月 <select id="month-select">' +
    monthOptions(currentMonth) + '</select></label>';
}

function budgetProgressHtml(spent, budget) {
  const ratio = budget > 0 ? spent / budget : 0;
  const pct = Math.min(100, Math.round(ratio * 100));
  const over = ratio > 1 ? ' over' : '';
  return '<div class="progress' + over + '"><div class="progress-bar" style="width:' + pct + '%"></div></div>';
}

// ---- ダッシュボード ----

function renderDashboard() {
  const totals = monthTotals(state, currentMonth);
  const rate = savingsRate(totals.income, totals.expense);
  const catTotals = categoryTotals(state, currentMonth);
  const totalBudget = Object.keys(state.budgets).reduce(function (s, k) { return s + state.budgets[k]; }, 0);
  const budgetRatio = totalBudget > 0 ? totals.expense / totalBudget : 0;

  const donutSlices = CATEGORIES.map(function (c) {
    return { label: c.label, value: catTotals[c.id] || 0, color: c.color };
  }).filter(function (s) { return s.value > 0; });

  const recent = transactionsInMonth(state, currentMonth)
    .slice()
    .sort(function (a, b) { return b.date.localeCompare(a.date); })
    .slice(0, 6);

  const recentRows = recent.map(function (t) {
    const sign = t.kind === 'income' ? '+' : '−';
    const cls = t.kind === 'income' ? 'amount income' : 'amount expense';
    return '<li><span class="tx-date">' + formatDateLabel(t.date) + '</span>' +
      '<span class="tx-memo">' + escapeHtml(t.memo) + ' <small>（' + categoryLabel(t.category) + '）</small></span>' +
      '<span class="' + cls + '">' + sign + formatYen(t.amount) + '</span></li>';
  }).join('');

  const topCategories = CATEGORIES.map(function (c) {
    return { label: c.label, spent: catTotals[c.id] || 0, budget: state.budgets[c.id] || 0 };
  }).filter(function (c) { return c.spent > 0; })
    .sort(function (a, b) { return b.spent - a.spent; })
    .slice(0, 4)
    .map(function (c) {
      return '<li><div class="budget-row"><span>' + c.label + '</span><span>' +
        formatYen(c.spent) + ' / ' + formatYen(c.budget) + '</span></div>' +
        budgetProgressHtml(c.spent, c.budget) + '</li>';
    }).join('');

  const note = currentMonth === '2026-11'
    ? '<p class="note">11月は29日までの集計です。給料日は毎月14日です。</p>'
    : '';

  document.getElementById('app').innerHTML =
    headerHtml('#/', 'ダッシュボード', formatMonthLabel(currentMonth) + 'の家計をひと目で。') +
    '<div class="toolbar">' + monthPickerHtml() + '</div>' +
    '<section class="cards">' +
    '<div class="card stat"><span class="stat-label">収入</span><strong class="stat-value income">' + formatYen(totals.income) + '</strong><span class="stat-note">給与＋副収入</span></div>' +
    '<div class="card stat"><span class="stat-label">支出</span><strong class="stat-value expense">' + formatYen(totals.expense) + '</strong><span class="stat-note">予算 ' + formatYen(totalBudget) + ' に対して ' + Math.round(budgetRatio * 100) + '%</span></div>' +
    '<div class="card stat"><span class="stat-label">今月の残り</span><strong class="stat-value">' + formatYen(totals.balance) + '</strong><span class="stat-note">貯蓄率 ' + rate + '%</span></div>' +
    '<div class="card stat"><span class="stat-label">貯金目標の合計</span><strong class="stat-value">' + formatYen(state.goals.reduce(function (s, g) { return s + g.saved; }, 0)) + '</strong><span class="stat-note"><a href="#/goals">目標を見る →</a></span></div>' +
    '</section>' +
    '<section class="grid-2">' +
    '<div class="card"><h2>カテゴリ別支出</h2><canvas id="donut" width="240" height="240" role="img" aria-label="カテゴリ別支出の円グラフ"></canvas>' +
    '<ul class="legend">' + donutSlices.map(function (s) {
      return '<li><span class="dot" style="background:' + s.color + '"></span>' + s.label + ' ' + formatYen(s.value) + '</li>';
    }).join('') + '</ul></div>' +
    '<div class="card"><h2>予算の進み具合（上位4カテゴリ）</h2><ul class="budget-list">' + topCategories + '</ul>' +
    '<p class="more-link"><a href="#/budget">予算をすべて見る・変える →</a></p></div>' +
    '</section>' +
    '<section class="card"><h2>最近の記録</h2><ul class="tx-list">' + recentRows + '</ul>' +
    '<p class="more-link"><a href="#/transactions">家計簿を開く →</a></p>' + note + '</section>' +
    '<p class="reset-line"><button type="button" id="reset-data" class="link-button">初期データに戻す</button></p>';

  drawDonutChart(document.getElementById('donut'), donutSlices);
  bindMonthSelect(renderDashboard);
  document.getElementById('reset-data').addEventListener('click', function () {
    if (window.confirm('入力した変更を消して、初期データに戻しますか？')) {
      state = resetState();
      renderDashboard();
    }
  });
}

// ---- 家計簿 ----

function renderTransactions() {
  let list = transactionsInMonth(state, currentMonth)
    .slice()
    .sort(function (a, b) { return b.date.localeCompare(a.date); });
  if (txFilterKind !== 'all') {
    list = list.filter(function (t) { return t.kind === txFilterKind; });
  }
  if (txFilterCategory !== 'all') {
    list = list.filter(function (t) { return t.category === txFilterCategory; });
  }

  const rows = list.map(function (t) {
    const sign = t.kind === 'income' ? '+' : '−';
    const cls = t.kind === 'income' ? 'amount income' : 'amount expense';
    return '<tr><td>' + formatDateLabel(t.date) + '</td><td>' + categoryLabel(t.category) + '</td>' +
      '<td>' + escapeHtml(t.memo) + '</td>' +
      '<td class="' + cls + '">' + sign + formatYen(t.amount) + '</td>' +
      '<td><button type="button" class="delete-button" data-id="' + t.id + '">削除</button></td></tr>';
  }).join('');

  const categoryOptions = '<option value="all">すべてのカテゴリ</option>' +
    CATEGORIES.concat(INCOME_CATEGORIES).map(function (c) {
      const sel = txFilterCategory === c.id ? ' selected' : '';
      return '<option value="' + c.id + '"' + sel + '>' + c.label + '</option>';
    }).join('');

  document.getElementById('app').innerHTML =
    headerHtml('#/transactions', '家計簿', '毎日のお金の出入りを記録します。追加・削除すると合計がすぐに変わります。') +
    '<div class="toolbar">' + monthPickerHtml() + '</div>' +
    '<section class="grid-2">' +
    '<div class="card"><h2>新しく記録する</h2>' +
    '<form id="add-form">' +
    '<label>日付 <input type="date" id="f-date" value="2026-11-29" required></label>' +
    '<label>種類 <select id="f-kind"><option value="expense">支出</option><option value="income">収入</option></select></label>' +
    '<label>カテゴリ <select id="f-category"></select></label>' +
    '<label>金額（円） <input type="number" id="f-amount" min="1" step="1" placeholder="例：12000" required></label>' +
    '<label>メモ <input type="text" id="f-memo" maxlength="60" placeholder="例：スーパー" required></label>' +
    '<p class="form-error" id="form-error" role="alert"></p>' +
    '<button type="submit" class="primary-button">記録を追加する</button>' +
    '</form></div>' +
    '<div class="card"><h2>絞り込み</h2>' +
    '<label>種類 <select id="filter-kind"><option value="all">すべて</option>' +
    '<option value="expense"' + (txFilterKind === 'expense' ? ' selected' : '') + '>支出のみ</option>' +
    '<option value="income"' + (txFilterKind === 'income' ? ' selected' : '') + '>収入のみ</option></select></label>' +
    '<label>カテゴリ <select id="filter-category">' + categoryOptions + '</select></label>' +
    '<p class="note">表示中の件数：<strong>' + list.length + '件</strong> ／ ' +
    formatMonthLabel(currentMonth) + 'の支出合計 ' + formatYen(sumByKind(transactionsInMonth(state, currentMonth), 'expense')) + '</p>' +
    '</div></section>' +
    '<section class="card"><h2>' + formatMonthLabel(currentMonth) + 'の明細</h2>' +
    (list.length > 0
      ? '<div class="table-wrap"><table><thead><tr><th>日付</th><th>カテゴリ</th><th>メモ</th><th>金額</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>'
      : '<p class="note">この条件の記録はありません。上のフォームから追加できます。</p>') +
    '</section>';

  const kindSelect = document.getElementById('f-kind');
  const categorySelect = document.getElementById('f-category');
  function fillCategories() {
    const cats = kindSelect.value === 'income' ? INCOME_CATEGORIES : CATEGORIES;
    categorySelect.innerHTML = cats.map(function (c) {
      return '<option value="' + c.id + '">' + c.label + '</option>';
    }).join('');
  }
  fillCategories();
  kindSelect.addEventListener('change', fillCategories);

  document.getElementById('add-form').addEventListener('submit', function (event) {
    event.preventDefault();
    const amount = Number(document.getElementById('f-amount').value);
    const memo = document.getElementById('f-memo').value.trim();
    const date = document.getElementById('f-date').value;
    const error = document.getElementById('form-error');
    if (!date || !amount || amount <= 0 || !memo) {
      error.textContent = '日付・金額・メモを正しく入れてください。';
      return;
    }
    const id = 't-' + Date.now().toString(36);
    state.transactions.push({
      id: id,
      date: date,
      kind: kindSelect.value,
      category: categorySelect.value,
      amount: Math.round(amount),
      memo: memo,
    });
    saveState(state);
    currentMonth = monthOf(date);
    renderTransactions();
  });

  document.querySelectorAll('.delete-button').forEach(function (button) {
    button.addEventListener('click', function () {
      const id = button.getAttribute('data-id');
      state.transactions = state.transactions.filter(function (t) { return t.id !== id; });
      saveState(state);
      renderTransactions();
    });
  });

  bindMonthSelect(renderTransactions);
  document.getElementById('filter-kind').addEventListener('change', function (event) {
    txFilterKind = event.target.value;
    renderTransactions();
  });
  document.getElementById('filter-category').addEventListener('change', function (event) {
    txFilterCategory = event.target.value;
    renderTransactions();
  });
}

// ---- 予算 ----

function renderBudget() {
  const catTotals = categoryTotals(state, currentMonth);
  const totalBudget = Object.keys(state.budgets).reduce(function (s, k) { return s + state.budgets[k]; }, 0);
  const totalSpent = Object.keys(catTotals).reduce(function (s, k) { return s + catTotals[k]; }, 0);

  const rows = CATEGORIES.map(function (c) {
    const spent = catTotals[c.id] || 0;
    const budget = state.budgets[c.id] || 0;
    const remain = budget - spent;
    const remainCls = remain < 0 ? 'remain over' : 'remain';
    return '<li class="budget-item"><div class="budget-row"><span><span class="dot" style="background:' + c.color + '"></span>' + c.label + '</span>' +
      '<span>' + formatYen(spent) + ' / ' + formatYen(budget) + '</span></div>' +
      budgetProgressHtml(spent, budget) +
      '<div class="budget-edit"><label>予算 <input type="number" min="0" step="500" value="' + budget + '" data-category="' + c.id + '" class="budget-input"> 円</label>' +
      '<span class="' + remainCls + '">残り ' + formatYen(remain) + '</span></div></li>';
  }).join('');

  document.getElementById('app').innerHTML =
    headerHtml('#/budget', '予算', formatMonthLabel(currentMonth) + 'のカテゴリ別予算。金額を変えて「保存する」を押すと、ダッシュボードの進み具合にも反映されます。') +
    '<div class="toolbar">' + monthPickerHtml() + '</div>' +
    '<section class="cards">' +
    '<div class="card stat"><span class="stat-label">予算の合計</span><strong class="stat-value">' + formatYen(totalBudget) + '</strong></div>' +
    '<div class="card stat"><span class="stat-label">使った合計</span><strong class="stat-value expense">' + formatYen(totalSpent) + '</strong></div>' +
    '<div class="card stat"><span class="stat-label">予算の残り</span><strong class="stat-value">' + formatYen(totalBudget - totalSpent) + '</strong></div>' +
    '</section>' +
    '<section class="card"><h2>カテゴリ別予算</h2><ul class="budget-list">' + rows + '</ul>' +
    '<p class="form-error" id="budget-error" role="alert"></p>' +
    '<button type="button" id="save-budget" class="primary-button">予算を保存する</button> ' +
    '<span class="note" id="budget-saved"></span></section>' +
    '<p class="note">目安：食費は1日3,000円で月9万円。外食が増えた月は娯楽費から回すのが、あおぞら家の決まりです。</p>';

  bindMonthSelect(renderBudget);
  document.getElementById('save-budget').addEventListener('click', function () {
    let ok = true;
    document.querySelectorAll('.budget-input').forEach(function (input) {
      const value = Number(input.value);
      if (Number.isNaN(value) || value < 0) { ok = false; return; }
      state.budgets[input.getAttribute('data-category')] = Math.round(value);
    });
    if (!ok) {
      document.getElementById('budget-error').textContent = '予算は0以上の数字で入れてください。';
      return;
    }
    saveState(state);
    document.getElementById('budget-saved').textContent = '保存しました。';
    renderBudget();
  });
}

// ---- レポート ----

function renderReports() {
  const trend = monthlyTrend(state);
  const labels = trend.map(function (m) { return Number(m.month.split('-')[1]) + '月'; });
  const incomes = trend.map(function (m) { return m.income; });
  const expenses = trend.map(function (m) { return m.expense; });
  const catTotals = categoryTotals(state, currentMonth);
  const donutSlices = CATEGORIES.map(function (c) {
    return { label: c.label, value: catTotals[c.id] || 0, color: c.color };
  }).filter(function (s) { return s.value > 0; });

  const trendRows = trend.map(function (m) {
    const rate = savingsRate(m.income, m.expense);
    return '<tr><td>' + formatMonthLabel(m.month) + '</td><td class="amount income">' + formatYen(m.income) + '</td>' +
      '<td class="amount expense">' + formatYen(m.expense) + '</td>' +
      '<td class="amount">' + formatYen(m.income - m.expense) + '</td><td>' + rate + '%</td></tr>';
  }).join('');

  const top = CATEGORIES.map(function (c) {
    return { label: c.label, value: catTotals[c.id] || 0, color: c.color };
  }).filter(function (c) { return c.value > 0; })
    .sort(function (a, b) { return b.value - a.value; });
  const topExpense = top.length > 0 ? top[0] : null;

  document.getElementById('app').innerHTML =
    headerHtml('#/reports', 'レポート', '半年分の収支の流れと、今月の支出の内訳を見ます。') +
    '<div class="toolbar">' + monthPickerHtml() + '</div>' +
    '<section class="card"><h2>月次推移（2026年6月〜11月）</h2>' +
    '<canvas id="bar-chart" height="300" role="img" aria-label="月ごとの収入と支出の棒グラフ"></canvas>' +
    '<p class="note">8月は夏休みの旅行で支出がふくらみました。9月は反動で支出が月でいちばん少なく、貯蓄率は33%でした。</p></section>' +
    '<section class="grid-2">' +
    '<div class="card"><h2>' + formatMonthLabel(currentMonth) + 'の支出内訳</h2>' +
    '<canvas id="donut" width="240" height="240" role="img" aria-label="カテゴリ別支出の円グラフ"></canvas>' +
    '<ul class="legend">' + donutSlices.map(function (s) {
      return '<li><span class="dot" style="background:' + s.color + '"></span>' + s.label + ' ' + formatYen(s.value) + '</li>';
    }).join('') + '</ul></div>' +
    '<div class="card"><h2>今月の読みどころ</h2>' +
    (topExpense
      ? '<p>いちばん大きい支出は<strong>' + topExpense.label + ' ' + formatYen(topExpense.value) + '</strong>です。' +
        '住居費を除くと食費が最大で、週末のまとめ買いが支出を安定させています。</p>'
      : '<p>この月の支出記録はまだありません。</p>') +
    '<p>給与は毎月14日に入り、家賃・定期・通信費などの固定費は月初にまとめて出ていきます。' +
    '変動費の中心は食費で、予算9万円に対する進み具合はダッシュボードで確認できます。</p>' +
    '<p class="more-link"><a href="#/budget">予算を見直す →</a></p></div>' +
    '</section>' +
    '<section class="card"><h2>月ごとの収支表</h2>' +
    '<div class="table-wrap"><table><thead><tr><th>月</th><th>収入</th><th>支出</th><th>収支</th><th>貯蓄率</th></tr></thead>' +
    '<tbody>' + trendRows + '</tbody></table></div>' +
    '<p class="note">11月は29日までの集計です。</p></section>';

  drawBarChart(document.getElementById('bar-chart'), labels, incomes, expenses);
  drawDonutChart(document.getElementById('donut'), donutSlices);
  bindMonthSelect(renderReports);
}

// ---- 貯金目標 ----

function renderGoals() {
  const totalTarget = state.goals.reduce(function (s, g) { return s + g.target; }, 0);
  const totalSaved = state.goals.reduce(function (s, g) { return s + g.saved; }, 0);
  const totalPct = totalTarget > 0 ? Math.round(totalSaved / totalTarget * 100) : 0;

  const cards = state.goals.map(function (g) {
    const pct = g.target > 0 ? Math.min(100, Math.round(g.saved / g.target * 100)) : 0;
    const remain = Math.max(0, g.target - g.saved);
    return '<div class="card goal-card"><h2>' + escapeHtml(g.name) + '</h2>' +
      '<p class="note">' + escapeHtml(g.note) + '</p>' +
      '<p class="goal-amounts"><strong>' + formatYen(g.saved) + '</strong> / ' + formatYen(g.target) +
      ' <span class="goal-pct">' + pct + '%</span></p>' +
      '<div class="progress"><div class="progress-bar" style="width:' + pct + '%"></div></div>' +
      '<p class="note">あと ' + formatYen(remain) + '</p>' +
      '<form class="deposit-form" data-goal="' + g.id + '">' +
      '<label>積み立てる金額（円） <input type="number" min="1" step="1" placeholder="例：10000" required></label>' +
      '<button type="submit" class="primary-button">積み立てる</button></form></div>';
  }).join('');

  document.getElementById('app').innerHTML =
    headerHtml('#/goals', '貯金目標', '目標ごとに積み立てて、達成までの距離を見える化します。') +
    '<section class="cards">' +
    '<div class="card stat"><span class="stat-label">目標の合計</span><strong class="stat-value">' + formatYen(totalTarget) + '</strong></div>' +
    '<div class="card stat"><span class="stat-label">貯まった合計</span><strong class="stat-value income">' + formatYen(totalSaved) + '</strong></div>' +
    '<div class="card stat"><span class="stat-label">達成率</span><strong class="stat-value">' + totalPct + '%</strong></div>' +
    '</section>' +
    '<section class="grid-2">' + cards + '</section>' +
    '<section class="card"><h2>新しい目標を作る</h2>' +
    '<form id="new-goal-form">' +
    '<label>目標の名前 <input type="text" id="g-name" maxlength="30" placeholder="例：家族旅行・北海道" required></label>' +
    '<label>目標金額（円） <input type="number" id="g-target" min="1000" step="1000" placeholder="例：200000" required></label>' +
    '<label>メモ <input type="text" id="g-note" maxlength="60" placeholder="例：来年の夏休み"></label>' +
    '<p class="form-error" id="goal-error" role="alert"></p>' +
    '<button type="submit" class="primary-button">目標を追加する</button></form></section>';

  document.querySelectorAll('.deposit-form').forEach(function (form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      const amount = Number(form.querySelector('input').value);
      if (!amount || amount <= 0) return;
      const goal = state.goals.find(function (g) { return g.id === form.getAttribute('data-goal'); });
      if (!goal) return;
      goal.saved += Math.round(amount);
      saveState(state);
      renderGoals();
    });
  });

  document.getElementById('new-goal-form').addEventListener('submit', function (event) {
    event.preventDefault();
    const name = document.getElementById('g-name').value.trim();
    const target = Number(document.getElementById('g-target').value);
    const note = document.getElementById('g-note').value.trim();
    if (!name || !target || target <= 0) {
      document.getElementById('goal-error').textContent = '名前と目標金額を正しく入れてください。';
      return;
    }
    state.goals.push({
      id: 'g-' + Date.now().toString(36),
      name: name,
      target: Math.round(target),
      saved: 0,
      note: note,
    });
    saveState(state);
    renderGoals();
  });
}

// ---- ルーター ----

function bindMonthSelect(rerender) {
  const select = document.getElementById('month-select');
  if (!select) return;
  select.addEventListener('change', function (event) {
    currentMonth = event.target.value;
    rerender();
  });
}

function route() {
  const hash = window.location.hash || '#/';
  window.scrollTo(0, 0);
  if (hash === '#/' || hash === '') {
    renderDashboard();
  } else if (hash === '#/transactions') {
    renderTransactions();
  } else if (hash === '#/budget') {
    renderBudget();
  } else if (hash === '#/reports') {
    renderReports();
  } else if (hash === '#/goals') {
    renderGoals();
  } else {
    renderDashboard();
  }
}

window.addEventListener('hashchange', route);
route();

// あおぞら家計簿 — Canvas グラフ描画
// 棒グラフ（月次推移）と円グラフ（カテゴリ別内訳）を描く。外部ライブラリなし。

'use strict';

function setupCanvas(canvas, width, height) {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  canvas.style.width = width + 'px';
  canvas.style.height = height + 'px';
  const ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);
  return ctx;
}

function drawBarChart(canvas, labels, incomeValues, expenseValues) {
  const width = canvas.clientWidth || 640;
  const height = 300;
  const ctx = setupCanvas(canvas, width, height);
  const padLeft = 56;
  const padRight = 12;
  const padTop = 16;
  const padBottom = 28;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;
  const maxValue = Math.max.apply(null, incomeValues.concat(expenseValues).concat([100000]));
  const niceMax = Math.ceil(maxValue / 100000) * 100000;

  // 横グリッド線と目盛り
  ctx.strokeStyle = '#e3ded2';
  ctx.fillStyle = '#7a7568';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let i = 0; i <= 4; i++) {
    const value = niceMax * i / 4;
    const y = padTop + plotHeight - plotHeight * i / 4;
    ctx.beginPath();
    ctx.moveTo(padLeft, y);
    ctx.lineTo(width - padRight, y);
    ctx.stroke();
    ctx.fillText('¥' + Math.round(value / 1000) + 'k', padLeft - 6, y);
  }

  const groupWidth = plotWidth / labels.length;
  const barWidth = Math.min(26, groupWidth / 3);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  labels.forEach(function (label, i) {
    const cx = padLeft + groupWidth * i + groupWidth / 2;
    const incomeHeight = plotHeight * incomeValues[i] / niceMax;
    const expenseHeight = plotHeight * expenseValues[i] / niceMax;
    ctx.fillStyle = '#4a9e8f';
    ctx.fillRect(cx - barWidth - 2, padTop + plotHeight - incomeHeight, barWidth, incomeHeight);
    ctx.fillStyle = '#d96c4a';
    ctx.fillRect(cx + 2, padTop + plotHeight - expenseHeight, barWidth, expenseHeight);
    ctx.fillStyle = '#4c463c';
    ctx.fillText(label, cx, height - 22);
  });

  // 凡例
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#4a9e8f';
  ctx.fillRect(padLeft, 2, 12, 12);
  ctx.fillStyle = '#4c463c';
  ctx.fillText('収入', padLeft + 18, 8);
  ctx.fillStyle = '#d96c4a';
  ctx.fillRect(padLeft + 64, 2, 12, 12);
  ctx.fillStyle = '#4c463c';
  ctx.fillText('支出', padLeft + 82, 8);
}

function drawDonutChart(canvas, slices) {
  // slices: [{ label, value, color }]
  const size = 240;
  const ctx = setupCanvas(canvas, size, size);
  const total = slices.reduce(function (sum, s) { return sum + s.value; }, 0);
  const cx = size / 2;
  const cy = size / 2;
  const outer = 108;
  const inner = 66;

  if (total <= 0) {
    ctx.fillStyle = '#e3ded2';
    ctx.beginPath();
    ctx.arc(cx, cy, outer, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a7568';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('支出なし', cx, cy);
    return;
  }

  let angle = -Math.PI / 2;
  slices.forEach(function (slice) {
    const sweep = slice.value / total * Math.PI * 2;
    ctx.fillStyle = slice.color;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, outer, angle, angle + sweep);
    ctx.closePath();
    ctx.fill();
    angle += sweep;
  });

  // 中央をくり抜く
  ctx.fillStyle = '#fffdf8';
  ctx.beginPath();
  ctx.arc(cx, cy, inner, 0, Math.PI * 2);
  ctx.fill();

  // 中央の合計額
  ctx.fillStyle = '#22302a';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('¥' + total.toLocaleString('ja-JP'), cx, cy - 8);
  ctx.fillStyle = '#7a7568';
  ctx.font = '12px sans-serif';
  ctx.fillText('今月の支出', cx, cy + 12);
}

function drawBudgetRing(canvas, ratio) {
  // ratio: 0〜1 の予算消化率を示す小さなリング
  const size = 64;
  const ctx = setupCanvas(canvas, size, size);
  const cx = size / 2;
  const cy = size / 2;
  const radius = 26;
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#ece7db';
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = ratio > 1 ? '#c0392b' : '#177a5b';
  ctx.beginPath();
  ctx.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(ratio, 1));
  ctx.stroke();
  ctx.fillStyle = '#22302a';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(Math.round(ratio * 100) + '%', cx, cy);
}

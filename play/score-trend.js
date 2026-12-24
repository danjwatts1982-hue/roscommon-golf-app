import {dayText, esc, one} from './ui.js?v=ux-r451290r1';

// Keep the axes and hit area in CSS pixels. Only the line geometry stretches
// to fit the plot, so points stay circular on both small and wide screens.
export function drawScoreTrend(figure, rounds, average) {
  const elite = !!figure.closest('.elite-score');
  const count = rounds.length;
  const totals = rounds.map(round => round.total);
  const lowest = Math.min(...totals), highest = Math.max(...totals);
  const roughStep = Math.max(1, (highest - lowest) / (elite ? 2 : 3));
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const step = magnitude * [1, 2, 5, 10].find(value => value * magnitude >= roughStep);
  const bottom = Math.max(0, Math.floor(lowest / step) * step - (highest === lowest ? step : 0));
  const top = Math.ceil(highest / step) * step + (highest === lowest ? step : 0);
  const x = i => count === 1 ? 50 : 100 * i / (count - 1);
  // Leave room for the selected marker at the highest and lowest tick.
  const y = score => 6 + 88 * (top - score) / (top - bottom);
  const coords = totals.map((score, i) => (10 * x(i)).toFixed(3) + ',' + y(score).toFixed(3));
  const ticks = [];
  for (let value = bottom; value <= top; value += step) ticks.push(value);
  const grid = ticks.map(t => '<line x1="0" x2="100%" y1="' + y(t) + '%" y2="' + y(t) + '%"/>').join('');
  const scores = ticks.map(t => '<span style="top:' + y(t) + '%">' + t + '</span>').join('');
  const dots = count <= 32 ? totals.map((score,i) => '<circle cx="' + x(i) + '%" cy="' + y(score) + '%" r="' + (count <= 5 ? 3 : 2.25) + '"/>').join('') : '';
  const tickCount = Math.min(count, elite ? 3 : count < 6 || count >= 12 ? 5 : 3);
  const xLabels = Array.from({length:tickCount}, (_,tick) => {
    const i = tickCount === count ? tick : Math.round((count - 1) * tick / (tickCount - 1));
    return '<span style="left:' + x(i) + '%">R' + rounds[i].number + '</span>';
  }).join('');
  const arrow = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // The hero already shows the average. Keep the active round and its
  // difference from that same window available as the chart is scrubbed.
  const readoutHtml = elite
    ? '<div class="score-focus" role="status" aria-atomic="true"><b data-score></b><span><span class="score-round" data-round></span><span class="score-delta"></span></span></div>'
    : '<div class="score-reading"><b data-score></b> <span>strokes</span></div><span class="score-round" data-round></span>';
  figure.innerHTML =
    (elite ? '' : '<figcaption><strong>Score by round</strong><span class="score-legend">Average ' + one(average) + '</span></figcaption>') +
    '<div class="score-graph"><div class="score-y-axis" aria-hidden="true">' + scores + '</div><div class="score-plot">' +
    '<svg class="score-lines" width="100%" height="100%" role="img" aria-label="' + esc('Gross scores across ' + count + (count === 1 ? ' full round' : ' full rounds')) + '">' +
    '<defs><linearGradient id="score-shade" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#0f2d23" stop-opacity=".14"/><stop offset="1" stop-color="#0f2d23" stop-opacity="0"/></linearGradient></defs>' +
    '<g class="score-grid">' + grid + '</g>' +
    (count > 1 ? '<svg width="100%" height="100%" viewBox="0 0 1000 100" preserveAspectRatio="none"><polygon fill="url(#score-shade)" points="0,100 ' + coords.join(' ') + ' 1000,100"/></svg>' : '') +
    '<line class="score-mean" x1="0" x2="100%" y1="' + y(average) + '%" y2="' + y(average) + '%"/>' +
    '<svg width="100%" height="100%" viewBox="0 0 1000 100" preserveAspectRatio="none"><polyline class="score-line" vector-effect="non-scaling-stroke" points="' + coords.join(' ') + '"/></svg>' +
    '<g class="score-dots">' + dots + '</g><line class="score-cursor" y2="100%"/><circle class="score-marker" r="5"/></svg>' +
    '<input class="score-scrubber" type="range" min="1" max="' + count + '" step="1" value="' + count + '" aria-label="Inspect round score"' + (count === 1 ? ' disabled' : '') + '></div>' +
    '<div class="score-x-axis" aria-hidden="true">' + xLabels + '</div></div>' +
    '<div class="score-detail">' + readoutHtml +
    (count > 1 ? '<div class="score-step"><button type="button" data-prev aria-label="Previous round">' + arrow + '</button><button type="button" data-next aria-label="Next round">' + arrow + '</button></div>' : '') + '</div>';

  const input = figure.querySelector('input');
  const marker = figure.querySelector('.score-marker'), cursor = figure.querySelector('.score-cursor');
  const readout = figure.querySelector('[data-score]'), label = figure.querySelector('[data-round]');
  const prev = figure.querySelector('[data-prev]'), next = figure.querySelector('[data-next]');
  function select(index) {
    const round = rounds[index], position = x(index) + '%', height = y(round.total) + '%';
    input.value = index + 1;
    input.setAttribute('aria-valuetext', 'Round ' + round.number + ', ' + dayText(round.date, true) + ', ' + round.total + ' strokes');
    marker.setAttribute('cx', position);
    marker.setAttribute('cy', height);
    cursor.setAttribute('x1', position);
    cursor.setAttribute('x2', position);
    cursor.setAttribute('y1', height);
    readout.textContent = round.total;
    label.textContent = 'Round ' + round.number + ' · ' + dayText(round.date);
    if (elite) {
      const delta = Number((round.total - average).toFixed(1));
      const feedback = figure.querySelector('.score-delta');
      feedback.textContent = delta === 0 ? 'On average' : one(Math.abs(delta)) + (delta < 0 ? ' below avg' : ' above avg');
      label.textContent = 'R' + round.number + ' · ' + dayText(round.date, true).replace(/^[A-Za-z]{3} /, '');
      readout.setAttribute('aria-label', round.total + ' strokes');
    }
    if (prev) prev.disabled = index === 0;
    if (next) next.disabled = index === count - 1;
  }
  input.oninput = () => select(input.valueAsNumber - 1);
  if (prev) prev.onclick = () => select(input.valueAsNumber - 2);
  if (next) next.onclick = () => select(input.valueAsNumber);
  select(count - 1);
}

import {esc, yardsIn} from './ui.js?v=ux-r451281r1';

// Every row uses the same total-distance scale, so overlapping clubs can
// be compared even when their individual shot maps are zoomed differently.
export function clubComparison(patterns, selected, unit = 'yd') {
  const rows = patterns.filter(c => c.group !== 'Putters' && (Number.isFinite(c.courseMedian) || Number.isFinite(c.referenceTotal)));
  if (rows.length < 2) return '';
  const value = y => yardsIn(y, unit);
  const totals = rows.flatMap(c => [c.courseMedian, c.referenceTotal, ...(c.distanceRange || [])]).filter(Number.isFinite);
  const low = Math.max(0, 10 * Math.floor((Math.min(...totals) - 3) / 10));
  const high = 10 * Math.ceil((Math.max(...totals) + 3) / 10);
  const at = value => (100 * (value - low) / (high - low)).toFixed(2) + '%';
  const marker = (kind, value) => Number.isFinite(value)
    ? '<i class="icomp-' + kind + '" style="left:' + at(value) + '"></i>' : '';
  const hasCourse = rows.some(c => Number.isFinite(c.courseMedian));
  const hasReference = rows.some(c => Number.isFinite(c.referenceTotal));
  const hasSpread = rows.some(c => c.distanceRange);
  const lines = rows.map(c => {
    const band = c.distanceRange;
    const width = band ? 100 * (band[1] - band[0]) / (high - low) : 0;
    const interval = band ? '<i class="icomp-band" style="left:' + at(band[0]) + ';width:' + width.toFixed(2) + '%"></i>' : '';
    const description = [c.label, Number.isFinite(c.courseMedian) && 'course median ' + value(c.courseMedian) + ' ' + unit,
      band && 'middle 80% from ' + value(band[0]) + ' to ' + value(band[1]) + ' ' + unit,
      Number.isFinite(c.referenceTotal) && 'reference total ' + value(c.referenceTotal) + ' ' + unit].filter(Boolean).join(', ');
    return '<button type="button" class="icomp-row" data-compare-club="' + esc(c.name) + '" aria-label="Inspect ' + esc(description) + '"' +
      (selected === c.name ? ' aria-current="true"' : '') + '><b>' + esc(c.name) + '</b><span class="icomp-rail" aria-hidden="true">' +
      interval + marker('ref', c.referenceTotal) + marker('median', c.courseMedian) + '</span></button>';
  }).join('');
  return '<details class="card icomp"><summary>Compare clubs</summary><div class="icomp-axis" aria-hidden="true"><span>' +
    value(low) + ' ' + unit + '</span><span>' + value((high + low) / 2) + '</span><span>' + value(high) + ' ' + unit + '</span></div>' + lines +
    '<div class="icomp-key">' + (hasCourse ? '<span><i class="icomp-median"></i>Course median</span>' : '') +
    (hasReference ? '<span><i class="icomp-ref"></i>Reference total</span>' : '') +
    (hasSpread ? '<span><i class="icomp-band"></i>Middle 80% on course</span>' : '') + '</div></details>';
}

import {esc, icon, plural, yardsIn} from './ui.js?v=ux-r451317r1';

export function gapModeToggle(mode = 'carry', {locked=false}={}) {
  if(locked)return '<p class="pg-locked">Saved carries only. Playing estimates return after this competition round.</p>';
  return '<div class="seg pg-toggle" role="group" aria-label="Gapping distance">' +
    [['carry', 'Carry gaps'], ['playing', 'Playing gaps']].map(([key, label]) =>
      '<button type="button" data-gap-mode="' + key + '" data-act="gap-mode-' + key + '" aria-pressed="' + (key === mode) + '">' + label + '</button>'
    ).join('') + '</div>';
}

const stockCarry = club => Object.hasOwn(club, 'stockCarry') ? club.stockCarry : club.carry;
const referenceName = club => club.source === 'trackman' ? 'TrackMan' : club.source === 'sample' ? 'Sample' : 'Bag';

const clubLabel = club => {
  const name=String(club.label||club.name||'').trim();
  const labels={DR:'Driver', PW:'Pitching wedge', AW:'Approach wedge', GW:'Gap wedge', SW:'Sand wedge', LW:'Lob wedge'};
  return labels[name.toUpperCase()] || name.replace(/^(\d+) degree wedge$/i,'$1° wedge')
    .replace(/^(\d+)\s*([iwh])$/i,(_,n,k)=>n+'-'+({i:'iron',w:'wood',h:'hybrid'})[k.toLowerCase()]);
};

function evidence(club, playing) {
  if (!playing) return stockCarry(club) === club.carry ? referenceName(club) : 'My carry';
  const hasReference = Number.isFinite(club.referenceTotal);
  if (!club.eligibleCount) return referenceName(club);
  if (club.smallSample) return plural(club.eligibleCount, 'shot') + ' · blended';
  return plural(club.eligibleCount, 'shot') + (hasReference ? ' + ' + referenceName(club) : '');
}

// 42.0.1 (fix 6): the tile names the distance it compares (carry or playing total), as the Bag's figure now does.
function gapInsightCards(ordered, distance, number, u, basis, destination) {
  if (ordered.length < 2) return '';
  const pairs = [];
  for (let i = 0; i < ordered.length - 1; i++) {
    const from = ordered[i], to = ordered[i + 1];
    pairs.push({from, to, gap: number(distance(from)) - number(distance(to))});
  }
  const bigThreshold = u === 'm' ? 20 : 22;
  const biggest = pairs.reduce((m, p) => p.gap > m.gap ? p : m);
  const tightest = pairs.reduce((m, p) => p.gap < m.gap ? p : m);
  const ironPairs = pairs.filter(p => (p.from.group === 'Irons' || p.from.group === 'Wedges') && (p.to.group === 'Irons' || p.to.group === 'Wedges'));
  const avgIron = ironPairs.length ? Math.round(ironPairs.reduce((s, p) => s + p.gap, 0) / ironPairs.length) : null;

  const bigCls = biggest.gap >= bigThreshold ? 'wide' : 'ok';
  const rightTile = tightest.gap <= 4
    ? '<button type="button" class="pg-hi-tile overlap" data-go="' + destination(tightest.from) + '">' +
      '<small>Overlap</small><b>' + tightest.gap + ' ' + u + '</b><span>' + esc(clubLabel(tightest.from)) + ' &amp; ' + esc(clubLabel(tightest.to)) + '</span></button>'
    : avgIron != null
      ? '<div class="pg-hi-tile ok"><small>Average iron gap</small><b>' + avgIron + ' ' + u + '</b><span>Across ' + plural(ironPairs.length, 'gap') + '</span></div>'
      : '<div class="pg-hi-tile ok"><small>Tightest gap</small><b>' + tightest.gap + ' ' + u + '</b><span>' + esc(clubLabel(tightest.from)) + ' to ' + esc(clubLabel(tightest.to)) + '</span></div>';

  return '<div class="pg-hi-grid">' +
    '<button type="button" class="pg-hi-tile ' + bigCls + '" data-go="' + destination(biggest.from) + '">' +
    '<small>' + (basis === 'playing' ? 'Biggest playing gap' : 'Biggest carry gap') + '</small><b>' + biggest.gap + ' ' + u + '</b><span>' +
    esc(clubLabel(biggest.from)) + ' to ' + esc(clubLabel(biggest.to)) + '</span></button>' + rightTile + '</div>';
}

export function gapLadder(patterns, {mode = 'playing', unit = 'yd', bag=false, locked=false} = {}) {
  const destination = c => {
    const key=encodeURIComponent(c.name);
    return esc(bag?'bag/accuracy/'+key+'/fromgap/'+(playing?'playing':'carry'):'stats/clubs/'+key);
  };
  const playing = !locked && mode === 'playing', u = unit === 'm' ? 'm' : 'yd';
  const distance = playing ? club => club.playingTotal : stockCarry;
  const clubs = patterns.filter(c => c.group !== 'Putters');
  const ordered = clubs.filter(c => Number.isFinite(distance(c))).sort((a, b) => distance(b) - distance(a));
  const missing = clubs.filter(c => !Number.isFinite(distance(c)));
  if (!ordered.length) {
    return '<section class="card pg-empty"><h2>' + (playing ? 'No playing distances yet' : 'No carries yet') + '</h2><p>' +
      (playing ? 'A saved round with a confirmed stock shot or a TrackMan total gives a club its first playing distance.'
        : 'Add a carry to a club in the Bag to see its distance here.') + '</p></section>';
  }

  const number = yards => yardsIn(yards, u);
  const bigThreshold = u === 'm' ? 20 : 22;
  const carryMarker = playing && ordered.some(c => Number.isFinite(stockCarry(c)));
  const bandMarker = playing && ordered.some(c => c.distanceRange);
  const values = ordered.flatMap(c => [distance(c), ...(playing ? [stockCarry(c), ...(c.distanceRange || [])] : [])])
    .filter(Number.isFinite).map(number);
  const low = Math.max(0, 10 * Math.floor((Math.min(...values) - 3) / 10));
  const high = 10 * Math.ceil((Math.max(...values) + 3) / 10);
  const percent = value => Math.max(1, Math.min(99, 100 * (number(value) - low) / Math.max(1, high - low)));
  const marker = (value, shape) => '<i class="pg-' + shape + '" style="left:' + percent(value).toFixed(2) + '%"></i>';

  const rows = ordered.map((club, i) => {
    const value = number(distance(club)), next = ordered[i + 1];
    const gap = next ? value - number(distance(next)) : null;
    const gapCls = gap == null ? '' : gap <= 4 ? 'overlap' : gap >= bigThreshold ? 'wide' : 'ok';
    const carry = stockCarry(club), band = playing ? club.distanceRange : null;
    const interval = band ? '<i class="pg-band" style="left:' + percent(band[0]).toFixed(2) +
      '%;width:' + Math.max(3, percent(band[1]) - percent(band[0])).toFixed(2) + '%"></i>' : '';
    return '<button type="button" class="pg-row" data-go="' + destination(club) + '">' +
      '<span class="pg-club"><b title="' + esc(club.label) + '">' + esc(clubLabel(club)) + '</b><small>' + esc(evidence(club, playing)) + '</small></span>' +
      '<span class="pg-rail" aria-hidden="true">' + interval +
      (playing && Number.isFinite(carry) ? marker(carry, 'carry-mark') : '') + marker(distance(club), 'point') + '</span>' +
      '<b class="pg-val">' + value + '</b>' +
      '<span class="pg-gap-cell">' + (next ? '<span class="pg-gap-pill ' + gapCls + '" aria-label="' + esc(gap + ' ' + u + ' to ' + next.label) + '">' + gap + '</span>' : '<span class="pg-gap-dash">—</span>') + '</span>' +
      icon('chevron') + '</button>';
  }).join('');

  const legend = '<div class="pg-key"><span><i class="pg-point"></i>' + (playing ? 'Playing total' : 'Stock carry') + '</span>' +
    (carryMarker ? '<span><i class="pg-carry-mark"></i>Stock carry</span>' : '') +
    (bandMarker ? '<span><i class="pg-band"></i>Middle 80%</span>' : '') + '</div>';

  const notes = [];
  if (ordered.length >= 2) {
    const pairs = [];
    for (let i = 0; i < ordered.length - 1; i++) {
      const from = ordered[i], to = ordered[i + 1];
      const fv = number(distance(from)), tv = number(distance(to));
      pairs.push({from, to, fv, tv, gap: fv - tv});
    }
    const overlap = pairs.find(p => p.gap <= 4);
    if (overlap) {
      notes.push('<div class="pg-note overlap"><b>' + esc(overlap.from.label || overlap.from.name) + ' and ' +
        esc(overlap.to.label || overlap.to.name) + ' go nearly the same distance</b> (' + overlap.fv + ' and ' +
        overlap.tv + ' ' + u + '). Worth checking whether both earn a place in the bag.</div>');
    }
    const wedgeGap = pairs.find(p => p.gap >= (u === 'm' ? 16 : 18) && (p.from.group === 'Wedges' || p.to.group === 'Wedges'));
    const biggest = pairs.reduce((m, p) => p.gap > m.gap ? p : m);
    const gapTarget = wedgeGap || (biggest.gap >= bigThreshold ? biggest : null);
    if (gapTarget) {
      notes.push('<div class="pg-note wide"><b>No club between ' + gapTarget.tv + ' and ' + gapTarget.fv + ' ' + u +
        '</b> (' + gapTarget.gap + ' ' + u + ' between ' + esc(gapTarget.from.label || gapTarget.from.name) + ' and ' +
        esc(gapTarget.to.label || gapTarget.to.name) + '). Shots in that window need a partial swing.</div>');
    }
  }
  const summaryHtml = locked?'':(notes.length ? '<div class="pg-notes">' + notes.join('') + '</div>' : '') +
    (playing ? '<p class="muted small pg-caveat">Estimates combine recorded totals and reference distances when available. The range shows the middle 80% of at least 10 course shots.</p>' : '');

  return (locked?'':gapInsightCards(ordered, distance, number, u, playing ? 'playing' : 'carry',destination)) +
    '<section class="card pg-card"><div class="card-head pg-card-head"><h2>' + (playing ? 'Where clubs finish' : 'How far clubs carry') + '</h2>' +
    '<span class="muted small">' + (u === 'm' ? 'Metres' : 'Yards') + '</span></div>' +
    '<p class="pg-intro">' + (playing ? 'Estimated total with roll · Gap to next club' : 'Carry through the air · Gap to next club') + '</p>' +
    '<div class="pg-scale-sticky">'+legend +
    '<div class="pg-head-row" aria-hidden="true"><span>Club · '+u+'</span><span class="pg-axis"><span>' + low + '</span><span>' + high + '</span></span>' +
    '<span class="pg-h-num">' + (playing ? 'Total' : 'Carry') + '</span><span class="pg-h-num">Gap</span><span></span></div></div>' +
    '<div class="pg-list" role="list" aria-label="' + (playing ? 'Playing gaps' : 'Carry gaps') + ' in ' + (u === 'm' ? 'metres' : 'yards') + '">' + rows + '</div>' +
    (missing.length ? '<details class="pg-missing"><summary>' + plural(missing.length, 'club') + ' without a ' +
      (playing ? 'playing distance' : 'carry') + '</summary><p>' + missing.map(c => esc(c.label)).join(', ') + '</p></details>' : '') +
    summaryHtml + '</section>';
}

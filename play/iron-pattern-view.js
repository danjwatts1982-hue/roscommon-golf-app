import {dayText, esc, icon, plural, yardsIn} from './ui.js?v=ux-r451317r1';
import {finishPatterns, EVEN_SHOTS} from './iron-pattern-data.js?v=ux-r451317r1';
import {clubComparison} from './iron-compare.js?v=ux-r451317r1';
import {bagTabsHtml} from './bagview.js?v=ux-r451317r1';
import {clubText} from './fix-sheet.js?v=ux-r451317r1';

const distance = (value, unit) => Number.isFinite(value) ? yardsIn(value, unit) + ' ' + unit : '—';
const isMapped = point => Number.isFinite(point.side) && Number.isFinite(point.forward);
const svgNum = value => value.toFixed(1);

function tickStep(minimum) {
  const unit = 10 ** Math.floor(Math.log10(Math.max(0.5, minimum)));
  return [1, 2, 5, 10].find(value => value * unit >= minimum) * unit;
}

// A fixed one-yard centre tolerance is invariant under display-unit changes.
const centreYd = 1;
const sideName = side => Math.abs(side) <= centreYd ? 'Centre' : side < 0 ? 'Left' : 'Right';

function quantile(sorted, t) {
  if (!sorted.length) return 0;
  const idx = (sorted.length - 1) * t;
  const lo = Math.floor(idx), hi = Math.ceil(idx);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function computeSpread(mapped) {
  const n = mapped.length;
  if (!n) return null;
  const mx = mapped.reduce((s, p) => s + p.side, 0) / n;
  const my = mapped.reduce((s, p) => s + p.forward, 0) / n;
  const sides = mapped.map(p => p.side).sort((a, b) => a - b);
  const fwds = mapped.map(p => p.forward).sort((a, b) => a - b);
  const width80 = n >= 5 ? Math.round(quantile(sides, 0.9) - quantile(sides, 0.1)) : null;
  const depth80 = n >= 5 ? Math.round(quantile(fwds, 0.9) - quantile(fwds, 0.1)) : null;
  const left = mapped.filter(p => p.direction==='Left').length;
  const right = mapped.filter(p => p.direction==='Right').length;
  return {mx, my, width80, depth80, left, right, centre:n-left-right};
}

function pixelEllipse(pxPoints) {
  const n = pxPoints.length;
  if (n < 5) return null;
  const cx = pxPoints.reduce((s, p) => s + p.x, 0) / n;
  const cy = pxPoints.reduce((s, p) => s + p.y, 0) / n;
  let cxx = 0, cyy = 0, cxy = 0;
  for (const p of pxPoints) {
    const dx = p.x - cx, dy = p.y - cy;
    cxx += dx * dx; cyy += dy * dy; cxy += dx * dy;
  }
  cxx /= n; cyy /= n; cxy /= n;
  const tr = cxx + cyy;
  const det = Math.max(0, (cxx - cyy) ** 2 + 4 * cxy * cxy);
  const l1 = Math.max(4, (tr + Math.sqrt(det)) / 2);
  const l2 = Math.max(4, (tr - Math.sqrt(det)) / 2);
  const deg = 0.5 * Math.atan2(2 * cxy, cxx - cyy) * 180 / Math.PI;
  // chi-square(2, 0.80) = 3.2189 -> radius factor 1.794
  const k = 1.794;
  return {cx, cy, rx: Math.sqrt(l1) * k, ry: Math.sqrt(l2) * k, deg};
}

function landingPlot(points, unit) {
  const factor = unit === 'm' ? .9144 : 1;
  const mapped = points.map((point, index) => ({...point, index})).filter(isMapped)
    .map(p => ({index: p.index, direction:sideName(p.side), side: p.side * factor, forward: p.forward * factor}));
  if (!mapped.length) return {svg: '', spread: null};

  const spread = computeSpread(mapped);
  const W = 332, H = 228, left = 42, right = 316, top = 14, bottom = 198;
  const centre = (left + right) / 2;

  let lowest = Infinity, highest = -Infinity, widest = 0;
  for (const p of mapped) {
    lowest = Math.min(lowest, p.forward);
    highest = Math.max(highest, p.forward);
    widest = Math.max(widest, Math.abs(p.side));
  }

  // Generous vertical & horizontal breathing room while keeping lateral proportion natural.
  const spanF = Math.max(22, (highest - lowest) * 1.32);
  const spanS = Math.max(22, widest * 2.35);
  const scaleY = (bottom - top - 16) / spanF;
  const scaleX = Math.min((right - left - 18) / spanS, scaleY * 1.42);

  const midF = (highest + lowest) / 2, midY = (top + bottom) / 2;
  const x = side => centre + side * scaleX;
  const y = forward => midY - (forward - midF) * scaleY;

  // Straight forward-distance grid at the measured scale
  const stepF = tickStep(40 / scaleY);
  const halfF = (bottom - top) / (2 * scaleY);
  const fStart = Math.ceil((midF - halfF) / stepF) * stepF;
  const fEnd = Math.floor((midF + halfF) / stepF) * stepF;
  let arcs = '';
  for (let f = fStart; f <= fEnd; f += stepF) {
    const yy = y(f);
    arcs += '<path class="ip-arc" d="M' + left + ' ' + svgNum(yy) + ' H' + right + '"/>' +
      '<text class="ip-y-lbl" x="' + (left - 6) + '" y="' + svgNum(yy + 5) + '" text-anchor="end">' + f + '</text>';
  }

  // Lateral lines (Left / Centre / Right)
  const halfS = (right - left) / (2 * scaleX);
  const sideStep = tickStep(Math.max(5, Math.min(halfS * 0.62, 65 / scaleX)));
  const xL = x(-sideStep), xR = x(sideStep);
  const showSides = xL >= left + 8 && xR <= W - 34 && xR-centre >= 64;
  const vLines = (showSides
    ? '<line class="ip-side-line" x1="' + svgNum(xL) + '" y1="' + top + '" x2="' + svgNum(xL) + '" y2="' + bottom + '"/>' +
      '<line class="ip-side-line" x1="' + svgNum(xR) + '" y1="' + top + '" x2="' + svgNum(xR) + '" y2="' + bottom + '"/>' +
      '<text class="ip-x-lbl" x="' + svgNum(xL) + '" y="' + (H - 8) + '" text-anchor="middle">' + sideStep + ' left</text>' +
      '<text class="ip-x-lbl" x="' + svgNum(xR) + '" y="' + (H - 8) + '" text-anchor="middle">' + sideStep + ' right</text>'
    : '') +
    '<line class="ip-centre-line" x1="' + svgNum(centre) + '" y1="' + top + '" x2="' + svgNum(centre) + '" y2="' + bottom + '"/>' +
    '<text class="ip-x-lbl ip-x-centre" x="' + svgNum(centre) + '" y="' + (H - 8) + '" text-anchor="middle">Centre</text>';

  const pxPoints = mapped.map(p => ({index: p.index, x: x(p.side), y: y(p.forward)}));
  const ell = pixelEllipse(pxPoints);
  const ellSvg = ell
    ? '<g transform="translate(' + svgNum(ell.cx) + ' ' + svgNum(ell.cy) + ') rotate(' + svgNum(ell.deg) + ')">' +
      '<ellipse class="ip-ellipse" rx="' + svgNum(Math.min(ell.rx, (right - left) * 0.48)) + '" ry="' + svgNum(Math.min(ell.ry, (bottom - top) * 0.48)) + '"/></g>'
    : '';

  const mxPx = x(spread.mx), myPx = y(spread.my);
  const crossSvg = '<g class="ip-centroid" transform="translate(' + svgNum(mxPx) + ' ' + svgNum(myPx) + ')">' +
    '<line x1="-6" y1="0" x2="6" y2="0"/><line x1="0" y1="-6" x2="0" y2="6"/></g>';

  const dotsSvg = pxPoints.map(p =>
    '<circle data-point="' + p.index + '" cx="' + svgNum(p.x) + '" cy="' + svgNum(p.y) + '" r="4.7"/>'
  ).join('');

  const svg = '<svg class="ip-plot" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Shot finishes in ' + (unit === 'm' ? 'metres' : 'yards') + '. Up is farther from shot start; left and right follow the line to the green centre.">' +
    '<g class="ip-grid">' + arcs + vLines + '</g>' + ellSvg +
    '<g class="ip-dots">' + dotsSvg + '</g>' + crossSvg +
    '<circle class="ip-ring-dot" r="5.6" visibility="hidden"/><circle class="ip-ring" r="9" visibility="hidden"/></svg>';

  return {svg, spread};
}

function clubRibbon(patterns, selected) {
  const pos = patterns.findIndex(c => c.name === selected);
  const step = (delta, label, arrow) => '<button type="button" aria-label="'+label+' club" data-pick-club="'+esc(patterns[(pos+delta+patterns.length)%patterns.length].name)+'">'+arrow+'</button>';
  const picker = '<div class="ip-picker">'+step(-1,'Previous','‹')+'<div class="ip-choice81"><select aria-label="Choose club">'+patterns.map(c =>
    '<option value="'+esc(c.name)+'"'+(selected===c.name?' selected':'')+'>'+esc(c.label && c.label!==c.name?c.label:clubText(c.name))+'</option>'
  ).join('')+'</select><span aria-hidden="true" data-picker-title>'+esc(patterns[pos].label && patterns[pos].label!==selected?patterns[pos].label:clubText(selected))+'</span></div>'+step(1,'Next','›')+'</div>';
  return picker + '<div class="ip-ribbon" role="tablist" aria-label="Choose club">' + patterns.map(club => {
    const active = club.name === selected;
    const count = club.group === 'Putters' ? (club.putting?.holes || 0) : (club.points.length + club.shortPoints.length);
    return '<button type="button" role="tab" class="ip-pill' + (active ? ' on' : '') + (!count && !active ? ' dim' : '') +
      '" data-pick-club="' + esc(club.name) + '" aria-selected="' + active + '">' + esc(club.label && club.label !== club.name ? club.label : clubText(club.name)) + '</button>';
  }).join('') + '</div>';
}

function sideCounts(spread) {
  return '<div class="ip-sides" role="group" aria-label="Shot counts by direction">' +
    ['left','centre','right'].map(k=>'<span><b>'+spread[k]+'</b> '+k+'</span>').join('')+'</div>';
}

function shotStepper(points) {
  if (!points.length) return '';
  return '<div class="ip-stepper">' +
    '<div class="ip-step-info" aria-live="polite" aria-atomic="true"><b data-shot-top></b><small data-shot-sub></small><small data-shot-when></small></div>' +
    '<button type="button" data-step="-1" aria-label="Previous shot">' + icon('left') + '</button>' +
    '<button type="button" data-step="1" aria-label="Next shot">' + icon('chevron') + '</button></div>';
}

function totalRuler(club, sourceName, unit) {
  const totals = [club.courseMedian, club.playingTotal, club.referenceTotal, ...(club.distanceRange || [])].filter(Number.isFinite);
  const minimum = Math.min(...totals), maximum = Math.max(...totals);
  const pad = Math.max(8, (maximum - minimum) * 0.16);
  const low = Math.max(0, minimum - pad), high = maximum + pad;
  const pos = v => Math.max(2, Math.min(98, 100 * (v - low) / Math.max(1, high - low)));
  const band = club.distanceRange
    ? '<i class="ip-r-band" style="left:' + pos(club.distanceRange[0]).toFixed(1) + '%;width:' +
      Math.max(3, pos(club.distanceRange[1]) - pos(club.distanceRange[0])).toFixed(1) + '%"></i>'
    : '';
  const row = (label, value, style, extra = '') =>
    '<div class="ip-r-row"><span>' + label + '</span><span class="ip-r-track" aria-hidden="true">' + extra +
    '<i class="ip-r-dot ' + style + '" style="left:' + pos(value).toFixed(1) + '%"></i></span><b>' + distance(value, unit) + '</b></div>';
  return '<div class="ip-ruler-v2" role="group" aria-label="Total distance comparison">' +
    row('Tracked total', club.courseMedian, 'med', band) +
    row('Estimate', club.playingTotal, 'est') +
    row(sourceName+' total', club.referenceTotal, 'tm') + '</div>';
}

// 45.12.99: medians use the calm-day length, the one the Bag and the Caddie use. A tapped dot still says how far that ball went.
const calmDay = p => p.normal ?? p.total;
function distanceCard(club, unit, locked) {
  const hasReference=Number.isFinite(club.referenceTotal), hasCourse=Number.isFinite(club.courseMedian);
  const source=club.source==='trackman'?'TrackMan':'Bag';
  const weight=Math.round((club.courseWeight||0)*100);
  const carry=club.stockCarry, range=club.distanceRange;
  const row=(name,value)=>'<div class="ip-carry-row"><span>'+name+'</span><b>'+distance(value,unit)+'</b></div>';
  if(!hasCourse&&!hasReference&&!Number.isFinite(carry))return '';
  const blended=hasReference&&hasCourse&&!locked;
  return '<section class="card ip-distances"><h2>Distance breakdown</h2>'+
    (Number.isFinite(carry)?row('Saved carry',carry):'')+
    (Number.isFinite(club.carry)&&club.carry!==carry?row(source+' carry',club.carry):'')+
    (blended?totalRuler(club,source,unit):(hasCourse?row('Tracked total',club.courseMedian):'')+(hasReference?row(source+' total',club.referenceTotal):''))+
    (range?'<div class="ip-carry-row"><span>Middle 80% of totals</span><b>'+yardsIn(range[0],unit)+'–'+distance(range[1],unit)+'</b></div>':'')+
    (blended?'<p class="ip-estimate-note">The estimated total combines '+weight+'% tracked distance with '+(100-weight)+'% '+source+' distance.</p>':'')+
    (!locked&&Number.isFinite(carry)&&Number.isFinite(club.playingTotal)&&club.playingTotal<carry?'<p class="bc-check">The estimate is below saved carry. It uses '+(hasCourse?'historical finishes, including shorter shots that pass the full-shot cutoff':'the reference total')+'. Saved carry is a separate first-landing distance. Check your units and the conditions.</p>':'')+
    '<details><summary>How distances are calculated</summary>'+
    '<p>Carry ends where the ball first lands. The tracked total is the median distance from start to finish, including roll, for full shots in these rounds, with each shot’s slope, wind and temperature taken out where they are known.</p>'+
    (blended?'<p>Your course shots and '+source+' count the same at '+EVEN_SHOTS+' full shots. From about 10, your course shots count for more. Other round filters may give a different estimate.</p>':'')+
    (source==='TrackMan'?'<p>TrackMan values come from the original session. Editing your saved carry leaves them unchanged.</p>':'')+
    '</details></section>';
}

function attachStepper(root, points, unit) {
  if (!points.length) return;
  const svg = root.querySelector('.ip-plot');
  const ring = svg?.querySelector('.ip-ring');
  const ringDot = svg?.querySelector('.ip-ring-dot');
  const topEl = root.querySelector('[data-shot-top]');
  const subEl = root.querySelector('[data-shot-sub]');
  let current = points.length - 1;

  function inspect(index) {
    current = (index + points.length) % points.length;
    const point = points[current];
    if (!point) return;
    const side = yardsIn(Math.abs(point.side), unit);
    const dir = isMapped(point)
      ? (sideName(point.side) === 'Centre' ? 'Centre' : side + ' ' + unit + ' ' + (point.side < 0 ? 'left' : 'right'))
      : 'Direction unavailable';
    if (topEl) topEl.textContent = 'Shot '+(current+1)+' of '+points.length;
    if (subEl) subEl.textContent = distance(point.total,unit)+' · '+dir;
    const when = root.querySelector('[data-shot-when]');
    if (when) when.textContent = 'Hole '+point.hole+' · '+dayText(point.date).replace(/^\w+ /,'');
    if (!svg || !ring || !ringDot) return;
    const dot = svg.querySelector('[data-point="' + current + '"]');
    const vis = dot ? 'visible' : 'hidden';
    ring.setAttribute('visibility', vis);
    ringDot.setAttribute('visibility', vis);
    if (dot) {
      const cx = dot.getAttribute('cx'), cy = dot.getAttribute('cy');
      ring.setAttribute('cx', cx); ring.setAttribute('cy', cy);
      ringDot.setAttribute('cx', cx); ringDot.setAttribute('cy', cy);
    }
  }

  for (const btn of root.querySelectorAll('[data-step]')) {
    btn.onclick = () => inspect(current + Number(btn.dataset.step));
  }
  if (svg) svg.onclick = event => {
    const transform = svg.getScreenCTM();
    if (!transform) return;
    const cursor = new DOMPoint(event.clientX, event.clientY).matrixTransform(transform.inverse());
    let best = 18 ** 2, found = null;
    for (const dot of svg.querySelectorAll('[data-point]')) {
      const d2 = (cursor.x - dot.cx.baseVal.value) ** 2 + (cursor.y - dot.cy.baseVal.value) ** 2;
      if (d2 <= best) { best = d2; found = Number(dot.dataset.point); }
    }
    if (found !== null) {
      inspect(found);
      const step=root.querySelector('.ip-stepper');
      const lower=root.querySelector('.ip-plot-wrap')?.closest('.page');
      if(step&&step.getBoundingClientRect().bottom>Math.min(innerHeight-110,lower?.getBoundingClientRect().bottom||innerHeight))step.scrollIntoView({block:'center',behavior:'instant'});
    }
  };
  inspect(current);
}

function puttSummary(putting, multiplePutters) {
  const {holes, rounds, putts} = putting;
  return '<figure class="ip-panel"><div class="ip-panel-head"><div><h2>Putting</h2><span>' +
    plural(holes, 'scored hole') + ' · ' + plural(rounds, 'round') + '</span></div></div>' +
    (holes ? '<div class="ip-putt-numbers"><div><b>' + putts + '</b><span>Total putts</span></div>' +
      '<div><b>' + (putts / holes).toFixed(2) + '</b><span>Putts per hole</span></div></div>' :
      '<p class="ip-empty">Recorded putt counts will appear here.</p>') +
    '<p class="ip-key">Scorecards record putts per hole' + (multiplePutters ? ' across all putters' : '') +
    '. Individual putt finishes are unavailable.</p></figure>';
}

function showShotLengths(root, club, allLengths, unit, locked = false, aim = false) {
  const original = allLengths ? [...club.points, ...club.shortPoints].sort((a, b) =>
    String(a.date).localeCompare(String(b.date)) || a.hole - b.hole) : club.points;
  const aimed=original.filter(p=>p.hasAim&&Number.isFinite(p.aimSide)&&Number.isFinite(p.aimForward));
  aim=aim&&aimed.length>0;
  const points=aim?aimed.map(p=>({...p,side:p.aimSide,forward:p.aimForward})):original;
  const line=aim?'saved aim':'green centre';
  const switcher=aimed.length?'<div class="seg ci-line" role="group" aria-label="Reference line"><button data-line="green" aria-pressed="'+!aim+'">Green centre</button><button data-line="aim" aria-pressed="'+aim+'">Saved aim ('+aimed.length+')</button></div>':'';
  const mappedCount = points.filter(isMapped).length;
  const countEl = root.querySelector('[data-map-count]');
  if (countEl) {
    countEl.textContent = plural(points.length,allLengths?'shot':'full shot') +
      (mappedCount<points.length?' · '+mappedCount+' mapped':'');
  }
  const picker = root.querySelector('.ip-picker select');
  if (picker) {
    const label = picker.selectedOptions[0].textContent;
    const selected = label+' · '+plural(points.length,'shot')+
      (mappedCount && mappedCount<points.length?' · '+mappedCount+' mapped':'');
    root.querySelector('[data-picker-title]').textContent = selected;
    picker.setAttribute('aria-label','Choose club, '+label+', '+countEl.textContent);
  }
  for (const button of root.querySelectorAll('[data-length]')) {
    button.setAttribute('aria-pressed', String((button.dataset.length === 'all') === allLengths));
  }
  let body = '';
  if (mappedCount) {
    const {svg, spread} = landingPlot(points, unit);
    const counted=points.filter(p=>!p.excluded), median=counted.length>=3 ? quantile(counted.map(calmDay).sort((a,b)=>a-b),.5) : null;
    const tolerance=unit==='m'?'0.91 m':'1 yd';
    const width=spread.width80==null?'':'<div><b>'+spread.width80+' '+unit+'</b>Middle 80% width</div>';
    body = '<div class="ip-hero"><div><b>'+distance(median,unit)+'</b>Calm-day median</div>'+width+'</div>'+
      '<div class="ip-plot-wrap">'+svg.replace('the green centre',line)+shotStepper(points)+sideCounts(spread)+
      '<p class="ip-plot-hint">Centre is within '+tolerance+' of the line to '+line+'. Tap a dot to inspect.</p>'+
      (counted.length<points.length?'<p class="ip-plot-hint">'+plural(points.length-counted.length,'shot')+' left out of the median. All finishes remain on the plot.</p>':'')+'</div>';
  } else {
    const empty = points.length
      ? 'Direction is unavailable for these finishes. Step through shots below to inspect totals.'
      : club.shortPoints.length
        ? 'These shots are outside the full-shot group. Choose All to see them.'
        : 'No eligible shot finishes for this club in the selected rounds.';
    body = '<p class="ip-empty">' + empty + '</p>';
  }
  root.querySelector('[data-map-body]').innerHTML = switcher+(aim&&aimed.length<original.length?'<p class="ip-key">'+aimed.length+' of '+original.length+' shots have a saved aim line.</p>':'')+body + (mappedCount?'':shotStepper(points))+
    (mappedCount?'<details class="ip-read"><summary>How to read this plot</summary><p>Up is farther along the line from your shot to '+line+'. '+(aim?'Only shots with a recorded aim line appear.':'This may differ from where you aimed.')+' The cross shows the average finish. The gold ring marks the selected shot.</p>'+
    (mappedCount>=5?'<p>Shading estimates the spread of finishes. Width measures the distance between the 10th and 90th percentiles.</p>':'')+'</details>':'');
  for (const b of root.querySelectorAll('[data-line]')) b.onclick=()=>{
    showShotLengths(root,club,allLengths,unit,locked,b.dataset.line==='aim');
    root.querySelector('[data-line][aria-pressed=true]')?.focus({preventScroll:true});
  };
  attachStepper(root, points, unit);
}

function exampleIron() {
  const points=[156,164,179,161,171,174,157,182,168,173,165,171,175,169,170,174,166,172,171,168].map((total,i)=>{
    const side=[-12,13,16,2,-8,17,7,9,-7,8,2,7,-4,6,9,13,4,0,9,6][i];
    const aimSide=side-(i===10?-2:2);
    return {total,side,forward:Math.sqrt(total**2-side**2),aimSide,aimForward:Math.sqrt(total**2-aimSide**2),hasAim:true,date:Date.UTC(2026,8,1+Math.floor(i/2)*5),hole:i%2?14:4};
  });
  return finishPatterns([{name:'7i',label:'7-iron',group:'Irons',stockCarry:164,carry:164,referenceTotal:172,source:'typed',points,shortPoints:[]}]);
}

function insight(club,unit,locked) {
  const shots=club.points.filter(p=>!p.excluded),n=shots.length;
  if(!n)return '';
  const label=esc(club.label||clubText(club.name));
  const dist=v=>distance(v,unit);
  const mid=a=>quantile(a.slice().sort((a,b)=>a-b),.5);
  const values=shots.map(calmDay),median=mid(values);
  const band=Math.max(3,Math.round(median*.05));
  const hits=values.filter(x=>Math.abs(x-median)<=band).length;
  const aimed=club.points.filter(p=>p.hasAim&&Number.isFinite(p.aimSide));
  const right=aimed.filter(p=>p.aimSide>1).length,left=aimed.filter(p=>p.aimSide< -1).length;
  const bias=aimed.length>=10&&Math.max(left,right)>=aimed.length*.7;
  const side=right>left?'right':'left';
  const recent=shots.slice().sort((a,b)=>new Date(a.date)-new Date(b.date)||a.hole-b.hole).slice(-20);
  const max=Math.max(band*2,...recent.map(p=>Math.abs(calmDay(p)-median)));
  const dots=recent.map(p=>'<i style="bottom:'+(50+42*(calmDay(p)-median)/max)+'%" class="'+(Math.abs(calmDay(p)-median)<=band?'in':'out')+'"></i>').join('');
  let trend='';
  if(n>=20&&recent.every(p=>p.date&&Number.isFinite(+new Date(p.date)))&&new Date(recent[9].date)<new Date(recent[10].date)){
    const count=a=>a.filter(p=>Math.abs(calmDay(p)-median)<=band).length;
    trend='<div class="ci-trend">'+[recent.slice(0,10),recent.slice(10)].map((a,i)=>'<div>'+(i?'Latest 10':'Previous 10')+'<b>'+count(a)+' in range</b><i style="width:'+count(a)*10+'%"></i></div>').join('')+'</div>';
  }
  const short=n<10;
  const card='<section class="card ci"><h2>Distance consistency</h2><p>'+label+' · Full shots only</p>'+
    (n>=3?'<strong>'+hits+' of '+n+'</strong><p>went between '+yardsIn(median-band,unit)+' and '+dist(median+band)+', including roll, with the slope and any saved weather taken out.</p>'+
    '<div class="ci-chart" aria-hidden="true" style="--band:'+84*band/max+'%">'+dots+'</div><div class="ci-axis"><span>Last '+recent.length+'</span><span>Median '+dist(median)+'</span><span>Latest</span></div>'+trend+
    '<p class="ci-key">The band extends about 5% either side of your median, with a minimum of '+dist(3)+'. Diamonds fall outside it.</p>':'')+
    (short?'<p>'+plural(10-n,'more full shot')+' to reach 10. Treat early results as a first look.</p>':'')+'</section>';
  if(locked)return card;
  const kind=short?'baseline':bias?'line':hits/n<.7?'distance':'repeat';
  const title={baseline:'Build a baseline',line:'Check your alignment',distance:'Control your distance',repeat:'Repeat your stock shot'}[kind];
  const evidence=short?'You have '+plural(n,'full shot')+'. Start with a simple target test.':bias?Math.max(left,right)+' of '+aimed.length+' finishes were '+side+' of your saved aim line. Test alignment before changing your swing.':(n-hits)+' of '+n+' finishes fell outside your distance band.'+(aimed.length<10?' Too few saved aim lines to judge direction.':'');
  const drill=bias?'Pick a straight target. Picture a gate '+dist(10)+' wide at your usual landing distance. Count balls that land inside the gate.':'Choose a flag near your usual carry. Count balls that land within '+dist(10)+' of it.'+(kind==='repeat'?' Step back and repeat your routine before each ball.':'');
  return card+'<section class="card ci ci-drill" data-kind="'+kind+'"><div class="ci-kicker">'+label+' · 10 balls</div><h2>'+title+'</h2><p>'+evidence+'</p><p>'+drill+'</p><div data-trainer></div></section>';
}

function trainer(root,club,ctx){
  const host=root.querySelector('[data-trainer]');
  if(!host)return;
  const key='roscommon.club-test.v1.'+encodeURIComponent(club.name)+'.'+host.parentElement.dataset.kind;
  let previous=null,shots=[],saved=false;
  try {const val=JSON.parse(ctx.storage?.getItem(key)||'null');if(Number.isInteger(val)&&val>=0&&val<=10)previous=val;}catch{}
  function paint(){
    const score=shots.filter(Boolean).length;
    host.innerHTML='<div class="ci-tally" aria-hidden="true">'+Array.from({length:10},(_,i)=>'<span>'+ (i>=shots.length?'·':shots[i]?'✓':'×')+'</span>').join('')+'</div>'+
      '<p role="status">'+plural(score,'hit')+' · '+shots.length+' of 10 played'+(saved?(ctx.example?' · Sample complete':' · Saved on this device'):'')+'</p>'+
      (previous!=null?'<p>Previous test · '+previous+' of 10</p>':'')+
      (saved?'<button class="btn btn-line wide" data-try="again">Try again</button>':(shots.length===10?'<button class="btn btn-gold wide" data-try="save">'+(ctx.example?'Finish sample':'Save result')+'</button>':'<div class="pair"><button class="btn btn-gold" data-try="hit">Hit</button><button class="btn btn-line" data-try="miss">Miss</button></div>')+
      (shots.length?'<button class="link" data-try="undo">Undo last ball</button>':''))+
      '<p class="ci-key">'+(ctx.example?'Sample only. No results are saved.':'Finish here before leaving. Saving replaces your last result for this drill on this device.')+'</p>';
  }
  host.onclick=e=>{
    const action=e.target.closest('button')?.dataset.try;
    if(!action)return;
    if(action==='undo')shots.pop();
    else if(action==='again'){previous=shots.filter(Boolean).length;shots=[];saved=false;}
    else if(action==='save'){
      try{if(!ctx.example){const value=JSON.stringify(shots.filter(Boolean).length);ctx.storage.setItem(key,value);if(ctx.storage.getItem(key)!==value)throw Error();}saved=true;}
      catch{host.querySelector('[role=status]').textContent='Unable to save on this device. Try again.';return;}
    }else shots.push(action==='hit');
    paint();
    host.querySelector('[data-try="'+action+'"]')?.focus({preventScroll:true});
  };
  paint();
}

export function renderClubPattern(root, ctx) {
  if(ctx.example)ctx={...ctx,patterns:exampleIron(),roundCount:10,club:'7i'};

  root.dataset.page = 'club-pattern';
  const {patterns, sample, range, unit = 'yd', locked = false} = ctx, inBag = ctx.tab === 'bag' && !sample;
  const club = patterns.find(c => c.name === ctx.club) || patterns.find(c => c.name === 'Driver') || patterns[0];
  const title = 'Shot pattern';
  const noRounds=inBag&&ctx.roundCount===0&&!patterns.some(c=>c.points.length||c.shortPoints.length||c.putting?.holes);
  const backAction=ctx.backToGap||ctx.backToClub;
  const returnButton=backAction?'<button type="button" class="ip-return" data-ip-return>'+icon('left')+(ctx.backToGap?'Back to gaps':'Back to club')+'</button>':'';
  const practice=inBag&&!ctx.example&&!locked&&club&&(club.points.length||club.shortPoints.length||club.putting?.holes)?
    '<button type="button" class="btn btn-gold wide ip-practice" data-go="improve">What to work on '+icon('arrowRight')+'</button>':'';
  const back = ctx.example?'<div class="sub-bar"><button class="back dark" data-go="bag">'+icon('left')+' Bag</button><b>Sample · 7-iron</b></div>':inBag ? bagTabsHtml('accuracy') : '<div class="sub-bar ip-nav"><button type="button" class="back dark" data-go-stats>' +
    icon('left') + (sample ? 'Sample stats' : 'Stats') + '</button>' +
    (sample ? '<button type="button" class="link" data-my-stats>My stats</button>' : '') + '</div>';
  // The available history, not the size of the selected slice, decides
  // which filters differ. Keep a saved Last 20 preference across screens.
  const available = ctx.availableRounds ?? ctx.roundCount ?? 0;
  const windows = available <= 5 ? [] : available <= 20 ? [['5','Last 5'],['all','All']] :
    [['5','Last 5'],['20','Last 20'],['all','All']];
  const chosen = available <= 20 && String(range)==='20' ? 'all' : String(range || '5');
  const periods = windows.map(([value, label]) =>
    '<button type="button" data-range="' + value + '" aria-pressed="' + (chosen === value) + '">' + label + '</button>').join('');
  const filter = periods ? '<div class="seg ip-range" role="group" aria-label="Rounds to count">'+periods+'</div>' : '';
  let panel;
  if(noRounds){
    panel='<section class="card ip-starter"><h2>See where your shots finish</h2><p>Track a shot, confirm the club and mark where the ball finished. Save the round to see your pattern here.</p>'+
      (locked?'':'<button type="button" class="btn btn-gold wide" data-go="bag/accuracy/7i/example">Try a sample 7-iron '+icon('arrowRight')+'</button><button type="button" class="link" data-go="elite/demo/complete/4/7i">Explore a sample round</button>')+'</section>';
  } else if (!club) {
    panel = '<section class="card"><h2>No clubs in the bag</h2><p>Add a club to view its shot finishes.</p></section>';
  } else if (club.group === 'Putters') {
    panel = clubRibbon(patterns, club.name) +
      puttSummary(club.putting, patterns.filter(c => c.group === 'Putters').length > 1) + practice;
  } else {
    const lengths = club.shortPoints.length
      ? '<div class="ip-stock-seg" role="group" aria-label="Shot lengths on the map">' +
        '<button type="button" data-length="stock">Full</button>' +
        '<button type="button" data-length="all">All</button></div>'
      : '';
    panel = (ctx.example?'':clubRibbon(patterns, club.name)) +
      '<figure class="ip-panel"><div class="ip-panel-head"><div><h2>' + esc(club.label && club.label !== club.name ? club.label : clubText(club.name)) + '</h2><span data-map-count aria-live="polite"></span></div>' +
      lengths + '</div><div data-map-body></div></figure>' +
      (inBag?insight(club,unit,locked):'')+practice+distanceCard(club,unit,locked) +
      (sample ? '<p class="ip-sample-note">Sample simulated rounds assigned approach clubs by distance, making groups tighter than typical course play.</p>' : '');
  }
  if (club&&!noRounds) panel += clubComparison(patterns, club.name, unit);

  root.innerHTML = '<div class="page stats-page ip-page' + (inBag ? ' bag-page' : '') + '">' +returnButton+back+
    (ctx.example?'<p class="ci-demo">20 simulated shots · Separate from your bag</p>':noRounds?'':'<header class="ip-head"><div class="ip-head-row">' + (inBag ? '<h2 class="ip-h">' + title + '</h2>' : '<h1>' + title + '</h1>') +
    (Number.isFinite(ctx.roundCount) ? '<span>' + plural(ctx.roundCount, 'round') + '</span>' : '') +
    '</div></header>' + filter) + panel + '</div>';

  if(inBag&&!locked&&club)trainer(root,club,ctx);
  const activePill = root.querySelector('.ip-pill.on');
  const picker = root.querySelector('.ip-picker select');
  if (picker) picker.onchange = () => ctx.selectClub(picker.value);
  if (activePill?.offsetWidth) activePill.scrollIntoView({inline: 'nearest', block: 'nearest'});

  root.onclick = event => {
    const b = event.target.closest('button');
    if (!b || !root.contains(b)) return;
    if(b.hasAttribute('data-ip-return'))backAction?.();
    else if(b.dataset.go)ctx.go(b.dataset.go);
    else if (b.dataset.bagTab) ctx.go(b.dataset.bagTab);
    else if (b.hasAttribute('data-go-stats')) ctx.go('stats');
    else if (b.hasAttribute('data-my-stats')) ctx.onExitSample?.();
    else if (b.dataset.range) {
      ctx.setPref('range', b.dataset.range);
      root.querySelector('.ip-range [aria-pressed=true]')?.focus({preventScroll:true});
    }
    else if (b.dataset.pickClub) ctx.selectClub(b.dataset.pickClub);
    else if (b.dataset.length) showShotLengths(root, club, b.dataset.length === 'all', unit, locked,!!root.querySelector('[data-line=aim][aria-pressed=true]'));
    else if (b.hasAttribute('data-compare-club')) ctx.selectClub(b.dataset.compareClub);
  };

  if (!noRounds && club && club.group !== 'Putters') showShotLengths(root, club, !club.points.length && club.shortPoints.length > 0, unit, locked);
}

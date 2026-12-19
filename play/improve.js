// Starter Improve page (Release 45.12.41): powered by real Stats, Strokes Gained, Honours, and local drill log.
import {esc, icon, signed, ordinal, plural, yardsIn, openSheet} from './ui.js?v=ux-r451241r3';
import {HOLE_NUMBERS} from './course.js?v=ux-r451241r3';

const PART_META = {
  driving: {
    name: 'Tee shots',
    drillTitle: 'Ten fairway drives',
    drillDesc: 'Pick a target corridor on the range. Count how many finish inside your fairway window.'
  },
  approach: {
    name: 'Approach shots',
    drillTitle: 'Ten stock irons',
    drillDesc: 'Hit ten approaches to a middle-of-the-green target. Count how many finish pin-high on target.'
  },
  short: {
    name: 'Around the green',
    drillTitle: 'Ten chips',
    drillDesc: 'From around a practice green. Count how many finish inside a putter length.'
  },
  putting: {
    name: 'Putting',
    drillTitle: 'Ten six-footers',
    drillDesc: 'Drop ten balls from six feet around the cup. Count how many you hole.'
  }
};
const PART_ORDER = ['driving', 'approach', 'short', 'putting'];
const REF_LABEL = {tour: 'a tour pro', scratch: 'a scratch golfer', h18: 'an 18 handicap'};
const TARGET_CHOICES = [70, 72, 75, 80, 85, 90, 95, 100, 105, 110];

function storeKey(playerKey, suffix) {
  return 'roscommon.improve.' + (playerKey || 'default') + '.' + suffix;
}
function readTarget(playerKey, avg) {
  try {
    const raw = Number(localStorage.getItem(storeKey(playerKey, 'target')));
    if (Number.isFinite(raw) && raw >= 65 && raw <= 120) return raw;
  } catch {}
  if (Number.isFinite(avg)) {
    const next = Math.floor((avg - 1) / 5) * 5;
    return Math.max(70, Math.min(110, next));
  }
  return 90;
}
function writeTarget(playerKey, val) {
  try { localStorage.setItem(storeKey(playerKey, 'target'), String(val)); } catch {}
}
function readDrillBest(playerKey, part) {
  try {
    const obj = JSON.parse(localStorage.getItem(storeKey(playerKey, 'drills')) || '{}');
    const n = Number(obj?.[part]);
    return Number.isFinite(n) ? n : null;
  } catch { return null; }
}
// Preserve the original best/recent scores. They have no dates, so only new
// entries can be placed in time relative to saved rounds.
function datedDrills(data) {
  return (Array.isArray(data?.sessions) ? data.sessions : []).filter(s =>
    s && PART_ORDER.includes(s.part) && Object.hasOwn(REF_LABEL, s.ref) &&
    Number.isInteger(s.score) && s.score >= 0 && s.score <= 10 &&
    typeof s.at === 'string' && Number.isFinite(Date.parse(s.at))
  ).slice(0, 30);
}
function saveDrillScore(playerKey, part, score, ref) {
  try {
    const key = storeKey(playerKey, 'drills');
    const obj = JSON.parse(localStorage.getItem(key) || '{}');
    const prev = Number(obj?.[part]);
    obj.sessions = [{at:new Date().toISOString(), part, score, ref}, ...datedDrills(obj)].slice(0, 30);
    obj[part+'Recent']=[score,...(Array.isArray(obj[part+'Recent'])?obj[part+'Recent']:[])].slice(0,5);
    const best = Number.isFinite(prev) ? Math.max(prev, score) : score;
    obj[part] = best;
    localStorage.setItem(key, JSON.stringify(obj));
    return best;
  } catch { return null; }
}
// Stats already recalculates the entire pool against the selected benchmark.
// Match its per-round, per-18 weighting. Never mix practice and course rounds,
// use an in-progress round, or count a round spanning the practice session.
function drillRounds(session, pool) {
  const at = Date.parse(session.at);
  const rounds = pool.filter(r => r.source === 'course' && r.sg?.holes >= 9 &&
    Number.isFinite(r.sg[session.part]) && r.entry?.finishedAt);
  const before = rounds.filter(r => Date.parse(r.entry.finishedAt) < at).slice(-3);
  const after = rounds.filter(r => {
    const start = Date.parse(r.entry.startedAt);
    return start > at && Date.parse(r.entry.finishedAt) >= start;
  }).slice(0, 3);
  const mean = rows => rows.length
    ? rows.reduce((sum, r) => sum + r.sg[session.part] * 18 / r.sg.holes, 0) / rows.length : null;
  return {before, after, baseline:mean(before), result:mean(after)};
}
function followUpHtml(sessions, stats, ref, index) {
  if (!sessions.length) return '';
  const s = sessions[index] || sessions[0];
  const {before, after, baseline, result} = drillRounds(s, stats.pool || []);
  const date = value => new Intl.DateTimeFormat('en-IE', {day:'numeric', month:'short', year:'numeric'}).format(new Date(value));
  const label = d => date(d.at) + ' · ' + new Date(d.at).toLocaleTimeString('en-IE', {hour:'2-digit', minute:'2-digit', hour12:false}) + ' · ' + d.score + '/10';
  const row = (title, rounds, value) => {
    const dates = rounds.map(r => date(r.entry.finishedAt));
    const span = dates.length && dates[0] !== dates.at(-1) ? dates[0]+' – '+dates.at(-1) : dates[0];
    return '<div><dt>'+title+(rounds.length?' · '+plural(rounds.length,'round')+'<small>'+esc(span)+'</small>':'')+
      '</dt><dd>'+(value == null ? 'No data' : signed(value,1))+'</dd></div>';
  };
  const message = result == null
    ? 'Track shots from tee to cup on at least 9 holes in your next round, then save it to see your result here.'
    : baseline == null
      ? 'No earlier tracked round to compare with. Only later results are shown.'
      : 'Change per 18 holes · '+signed(result - baseline,1);
  return '<section class="imp-card imp-follow" aria-label="Practice follow-up">'+
    '<h3>After practice</h3>'+
    (sessions.length === 1 ? '<p class="imp-session">'+esc(label(s))+'</p>' :
      '<select aria-label="Choose a logged drill" class="imp-session">'+sessions.map((item,i) =>
        '<option value="'+i+'"'+(item===s?' selected':'')+'>'+esc(label(item))+'</option>').join('')+'</select>')+
    '<p><b>'+esc(PART_META[s.part].drillTitle)+'</b><br>'+esc(PART_META[s.part].name)+' · Strokes gained per 18 holes against '+REF_LABEL[ref]+'.</p>'+
    '<dl class="imp-honours-rows">'+row('Before',before,baseline)+row('After',after,result)+'</dl>'+
    '<p class="imp-outcome">'+esc(message)+'</p>'+
    '<details><summary>How this is compared</summary>'+
    '<p>We use up to three saved course rounds immediately before and after the drill with at least nine fully tracked holes each. Both averages use the selected benchmark. Higher is better.</p>'+
    (s.ref!==ref?'<p>You logged this drill against '+REF_LABEL[s.ref]+'.</p>':'')+
    '<p>Course conditions and other factors can also change your results. The difference alone cannot tell you what caused it.</p></details></section>';
}
const shortDate = value => {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : new Intl.DateTimeFormat('en-IE', {day:'numeric', month:'short'}).format(d);
};
const num = (v, ...keys) => {
  if (Number.isFinite(v)) return v;
  for (const k of keys) if (Number.isFinite(v?.[k])) return v[k];
  return null;
};

function targetCardHtml(target, avg, best) {
  const goal = target - 1;
  const hasScores = Number.isFinite(avg) && Number.isFinite(best);
  let trackHtml = '';
  if (hasScores) {
    const hi = Math.max(avg + 4, best + 6, goal + 10);
    const lo = Math.min(goal - 3, best - 2, avg - 4);
    const span = Math.max(1, hi - lo);
    const pct = v => Math.max(8, Math.min(92, Math.round(((hi - v) / span) * 100)));
    const avgP = pct(avg), bestP = pct(best), goalP = pct(goal);
    trackHtml = '<div class="imp-track-wrap">' +
      '<div class="imp-track" aria-hidden="true">' +
        '<span class="imp-track-fill" style="left:' + Math.min(avgP, bestP) + '%;width:' + Math.max(4, Math.abs(bestP - avgP)) + '%"></span>' +
        '<span class="imp-dot imp-dot-avg" style="left:' + avgP + '%"></span>' +
        '<span class="imp-dot imp-dot-best" style="left:' + bestP + '%"></span>' +
        '<span class="imp-dot imp-dot-goal" style="left:' + goalP + '%"></span>' +
      '</div>' +
      '<div class="imp-track-labels">' +
        '<span><b>' + Math.round(avg) + '</b><small>average</small></span>' +
        '<span class="imp-best-lbl"><b>' + best + '</b><small>best</small></span>' +
        '<span><b>' + goal + '</b><small>target</small></span>' +
      '</div>' +
    '</div>';
  } else {
    trackHtml = '<p class="imp-empty-track">No full scorecards in this period. Complete all 18 holes to track progress towards breaking ' + target + '.</p>';
  }
  return '<section class="imp-card imp-target-card" aria-label="Scoring target">' +
    '<div class="imp-target-top"><span>Your target</span><button type="button" class="link imp-change" data-imp="change-target">Change</button></div>' +
    '<h2 class="imp-target-title">Break ' + target + '</h2>' +
    trackHtml +
  '</section>';
}

function sgExplanation(part, val, rounds, ref) {
  const basis = 'Based on '+plural(rounds,'round')+' with at least 9 holes tracked.';
  const gap = Math.abs(val)<.05?'Level':Math.abs(val).toFixed(1)+(Math.abs(val).toFixed(1)==='1.0'?' stroke ':' strokes ')+(val<0?'lost':'gained');
  return gap+' per 18 holes against '+REF_LABEL[ref]+'. '+basis;
}

function benchmarkHtml(ref, stats, disabled){
 const total=stats?.sg?.total;
 return '<section class="imp-benchmark"><div class="imp-target-top"><span>Practice benchmark</span></div>'+
  '<div class="imp-refs" role="group" aria-label="Practice comparison">'+
  [['tour','Tour'],['scratch','Scratch'],['h18','18 HCP']].map(([key,title])=>
    '<button type="button" data-imp="ref" data-ref="'+key+'" aria-pressed="'+(key===ref)+'"'+(disabled?' disabled':'')+'>'+title+'</button>').join('')+'</div>'+
  (Number.isFinite(total)?'<div class="imp-gap"><span>'+(ref==='scratch'?'Road to scratch':'Strokes gained')+'</span><b>'+signed(total,1)+' / 18</b></div>':'')+
  (stats.usingPractice?'<small>Practice rounds only</small>':'')+'</section>';
}

function honoursCardHtml(h, unit) {
  if (!h) return '';
  const rows = [];
  const best = num(h.best, 'total', 'score', 'value');
  if (best != null) { const at = shortDate(h.best?.finishedAt ?? h.best?.date ?? h.best?.at); rows.push(['Best round', best + (at ? ' · ' + at : '')]); }
  const avg = num(h.average5, 'value', 'avg', 'average', 'avgScore');
  if (avg != null) { const n = num(h.average5?.rounds ?? h.average5?.count); rows.push([n && n < 5 ? 'Last ' + plural(n, 'round') : 'Last 5 rounds', avg.toFixed(1) + ' average']); }
  const nine = num(h.bestNine, 'total', 'score', 'gross', 'value'), which = h.bestNine?.nine;
  if (nine != null && (which === 'front' || which === 'back')) {
    const at = shortDate(h.bestNine?.finishedAt ?? h.bestNine?.date ?? h.bestNine?.at);
    rows.push(['Best ' + which + ' nine', nine + (at ? ' · ' + at : '')]);
  }
  const yd = num(h.longestDrive, 'yards', 'yd', 'totalYd');
  if (yd != null) {
    const hole = h.longestDrive?.hole, m = h.longestDrive?.metres;
    const len = unit === 'm' && Number.isFinite(m) ? Math.round(m) : yardsIn(yd, unit);
    rows.push(['Longest drive', len + ' ' + unit + (HOLE_NUMBERS.includes(hole) ? ' on the ' + ordinal(hole) : '')]);
  }
  if (!rows.length) return '';
  return '<section class="imp-card imp-honours" aria-label="Your honours board">' +
    '<h3>Your honours board</h3>' +
    '<dl class="imp-honours-rows">' + rows.map(([k, v]) => '<div><dt>' + esc(k) + '</dt><dd>' + esc(v) + '</dd></div>').join('') + '</dl>' +
  '</section>';
}

export function practiceBenchmark(playerKey, fallback) {
  try {
    const saved=localStorage.getItem(storeKey(playerKey,'benchmark'));
    if(Object.hasOwn(REF_LABEL,saved))return saved;
  }catch{}
  return fallback||'h18';
}
export function renderImprove(root, ctx) {
  const {honours, unit = 'm', playerKey = 'default', competitionLocked = false} = ctx;
  let ref=practiceBenchmark(playerKey,ctx.ref);
  let stats=ref===ctx.ref?ctx.stats:ctx.compareWith(ref);
  let target = readTarget(playerKey, stats?.avgScore);
  const baseline = stats?.latest;
  const baselinePutts = Object.values(baseline?.holes || {}).filter(h => Number.isInteger(h.putts));
  const threePutts = baselinePutts.filter(h => h.putts >= 3).length;
  let worst = stats?.worstPart && PART_META[stats.worstPart] ? stats.worstPart : threePutts > 0 ? 'putting' : 'short';
  let focus = PART_META[worst];
  let sg = stats?.sg || null;
  let hits = new Set();
  let bestDrill = readDrillBest(playerKey, worst);
  let sessionIndex = 0;

  function draw() {
    const maxMag = sg ? Math.max(1.2, ...PART_ORDER.map(p => Math.abs(sg[p] || 0))) : 1.5;
    const barsHtml = sg
      ? '<div class="imp-bars">' + PART_ORDER.map(p => {
          const v = sg[p] || 0;
          const pct = Math.min(48, Math.round((Math.abs(v) / maxMag) * 48));
          const pos = v >= 0;
          const isWorst = p === worst;
          return '<div class="imp-bar-row' + (isWorst ? ' is-focus' : '') + '">' +
            '<span class="imp-bar-lbl">' + PART_META[p].name + '</span>' +
            '<div class="imp-bar-track">' +
              '<i class="imp-bar-zero"></i>' +
              '<i class="imp-bar-fill ' + (pos ? 'pos' : 'neg') + '" style="' + (pos ? 'left:50%' : 'right:50%') + ';width:' + Math.max(3, pct) + '%"></i>' +
            '</div>' +
            '<span class="imp-bar-val ' + (pos ? 'pos' : 'neg') + '">' + signed(v, 1) + '</span>' +
          '</div>';
        }).join('') + '</div>'
      : '<p class="imp-no-sg">Track shots across 9 or more holes in a round to see where you gain and lose strokes.</p>';

    let recent=[], sessions=[];
    try {
      const data = JSON.parse(localStorage.getItem(storeKey(playerKey,'drills'))||'{}');
      recent = data[worst+'Recent'] || [];
      sessions = datedDrills(data);
    } catch {}
    const record=Array.isArray(recent)?recent.filter(x=>Number.isInteger(x)&&x>=0&&x<=10).slice(0,5).reverse():[];
    const drillHtml = competitionLocked
      ? '<section class="imp-card imp-comp-lock">' +
          '<p class="imp-lock-head">' + icon('lock') + '<span>Practice advice is off during a competition round.</span></p>' +
        '</section>'
      : benchmarkHtml(ref,stats,hits.size>0)+(baseline && !sg ? '<section class="imp-card"><h3>Your starting point</h3><p>' + (baseline.scored ? plural(baseline.total, 'stroke') + ' across ' + plural(baseline.scored, 'scored hole') + '. ' : '') + (baselinePutts.length ? threePutts + ' three-putt-or-worse ' + (threePutts === 1 ? 'hole' : 'holes') + ' out of ' + baselinePutts.length + ' with putts recorded.' : 'Add putts next round to build a putting baseline.') + '</p><small>Recorded results only · not a strokes-gained diagnosis.</small></section>' : '')+'<section class="imp-focus" aria-label="One thing to work on">' +
          '<p class="imp-eyebrow">' + icon('caddie') + '<span>'+(sg?'One thing to work on':'Practice starter')+'</span></p>' +
          '<h2 class="imp-focus-title">' + esc(focus.name) + '</h2>' +
          '<p class="imp-focus-copy">' + esc(sg ? sgExplanation(worst, sg[worst] || 0, stats.sgCount, ref) : threePutts > 0 ? 'Try this putting drill to work on the three-putts you recorded.' : 'Try ten chips while you build your shot history.') + '</p>' +
          barsHtml +
        '</section>' +
        '<section class="imp-drill" aria-label="Practice drill">' +
          '<div class="imp-drill-top">' +
            '<h3>' + esc(focus.drillTitle) + '</h3>' +
            '<span>' + (bestDrill != null ? 'Best so far ' + bestDrill + ' of 10' : 'Not logged yet') + '</span>' +
          '</div>' +
          '<p>' + esc(focus.drillDesc) + ' Tap each success.</p>' +
          (record.length?'<p class="imp-recent">Recent scores out of 10 · <b>'+record.join(' → ')+'</b></p>':'')+
          '<div class="imp-circles" style="touch-action:manipulation" role="group" aria-label="Drill hits out of 10">' +
            Array.from({length: 10}, (_, i) => {
              const on = hits.has(i);
              return '<button type="button" class="imp-circle" data-imp="hit" data-i="' + i + '" aria-pressed="' + String(on) + '" aria-label="Shot ' + (i + 1) + (on ? ' hit' : '') + '">' + '<span style="pointer-events:none"'+(on?' hidden':'')+'>'+(i+1)+'</span><span style="pointer-events:none"'+(on?'':' hidden')+'>'+icon('check')+'</span>' + '</button>';
            }).join('') +
          '</div>' +
          '<button type="button" class="imp-log-btn" data-imp="log-drill">Log this drill · '+hits.size+' of 10</button>' +
        '</section>';

    root.dataset.page = 'improve';
    root.innerHTML = '<div class="imp-page">' +
      '<header class="imp-bar">' +
        '<button type="button" class="imp-back" data-imp="back" aria-label="Back to Home">' + icon('left') + '</button>' +
        '<h1>Improve</h1>' +
      '</header>' +
      '<div class="imp-body">' +
      (competitionLocked ? '' : '<div class="elite-practice-links"><button data-imp="path">Path to scratch</button><button data-imp="week">Weekly report</button></div>') +
        targetCardHtml(target, stats?.avgScore, stats?.best) +
        drillHtml +
        (competitionLocked ? '' : followUpHtml(sessions, stats, ref, sessionIndex)) +
        honoursCardHtml(honours, unit) +
      '</div>' +
    '</div>';
    root.querySelector('select.imp-session')?.addEventListener('change', event => {
      sessionIndex = Number(event.target.value);
      draw();
      root.querySelector('select.imp-session')?.focus({preventScroll:true});
    });
  }

  function openTargetPicker() {
    openSheet({
      name: 'improve-target',
      scrim: true,
      label: 'Set your scoring target',
      html: '<div class="sheet-head"><h2 class="sheet-title">Your target</h2><button type="button" class="btn btn-line" data-act="close">Close</button></div>' +
        '<p class="sheet-text">Choose the score you are working to break at Roscommon.</p>' +
        '<div class="imp-target-grid">' +
        TARGET_CHOICES.map(n => '<button type="button" class="imp-target-opt" data-act="pick:' + n + '" aria-pressed="' + String(n === target) + '">Break ' + n + '</button>').join('') +
        '</div>',
      onClick(act, _b, s) {
        if (act === 'close') { s.close(); return; }
        if (act.startsWith('pick:')) {
          target = Number(act.slice(5));
          writeTarget(playerKey, target);
          // Retain the opener, drill controls and scroll position across the sheet close.
          const card = root.querySelector('.imp-target-card');
          const next = document.createElement('template');
          next.innerHTML = targetCardHtml(target, stats?.avgScore, stats?.best);
          const fresh = next.content.firstElementChild;
          card.querySelector('.imp-target-title').textContent = fresh.querySelector('.imp-target-title').textContent;
          card.lastElementChild.replaceWith(fresh.lastElementChild);
          s.close();
          ctx.toast?.('Target set to Break ' + target);
        }
      }
    });
  }

  draw();
  root.onclick = event => {
    const b = event.target.closest('[data-imp]');
    if (!b || !root.contains(b)) return;
    const act = b.dataset.imp;
    if ((act==='path'||act==='week')&&!competitionLocked)return ctx.go('elite/player/'+act);
    if (act === 'back') ctx.back?.();
    else if (act === 'change-target') openTargetPicker();
    else if (act === 'ref' && !competitionLocked && !hits.size && Object.hasOwn(REF_LABEL,b.dataset.ref)) {
      ref=b.dataset.ref;
      stats=ctx.compareWith(ref);
      try{localStorage.setItem(storeKey(playerKey,'benchmark'),ref)}catch{}
      sg=stats.sg;worst=stats.worstPart||(threePutts > 0 ? 'putting' : 'short');focus=PART_META[worst];bestDrill=readDrillBest(playerKey,worst);
      draw();
      root.querySelector('[data-ref="'+ref+'"]')?.focus({preventScroll:true});
    }
    else if (act === 'hit') {
      const idx = Number(b.dataset.i);
      if (hits.has(idx)) hits.delete(idx); else hits.add(idx);
      b.setAttribute('aria-pressed',String(hits.has(idx)));
      b.setAttribute('aria-label','Shot '+(idx+1)+(hits.has(idx)?' hit':''));
      b.firstElementChild.hidden=hits.has(idx);
      b.lastElementChild.hidden=!hits.has(idx);
      root.querySelector('.imp-log-btn').textContent='Log this drill · '+hits.size+' of 10';
      root.querySelectorAll('[data-imp="ref"]').forEach(el=>el.disabled=hits.size>0);
    } else if (act === 'log-drill') {
      const score = hits.size;
      bestDrill = saveDrillScore(playerKey, worst, score, ref);
      if(bestDrill==null){ctx.toast?.('Could not save your drill. Your hits are still selected.');return}
      hits = new Set();
      sessionIndex = 0;
      draw();
      root.querySelector('[data-imp=log-drill]')?.focus({preventScroll:true});
      ctx.onLogged?.();
      ctx.toast?.('Logged ' + score + ' of 10 · Best ' + bestDrill + ' of 10');
    }
  };
}

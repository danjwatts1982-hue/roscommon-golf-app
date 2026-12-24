// "You play like…" — translates each part of your game into an equivalent handicap
// using the app's existing scratch-to-18 strokes-gained yardsticks.
import {esc, icon, one, plural, yardsIn} from './ui.js?v=ux-r451290r1';
import {roundFacts, handicapFor, againstHandicap, AROUND_GREEN_YARDS} from './facts.js?v=ux-r451290r1';

const SCALE_MIN = 0;
const SCALE_MAX = 30;


// 42.0.8 (item 2): Short game is facts.js's Around the green (within 30 yards of the green's edge), so an approach can now
// start inside 50 yards of the middle: the wedge band takes every approach under 105 yards, so none is left out. With the
// old split there were no such approaches, so the bands count exactly as before.
function bandDefs(unit) {
  const u = unit === 'm' ? 'm' : 'yd';
  const d150 = yardsIn(150, u), d105 = yardsIn(105, u), near = yardsIn(AROUND_GREEN_YARDS, u);
  return [
    {id: 'tee', part: 'driving', label: 'Tee shots', sub: 'Par 4 & 5 drives', min: 8,
      match: s => s.cat === 'driving'},
    {id: 'long', part: 'approach', label: d150 + ' ' + u + ' and out', sub: 'Long approaches', min: 8,
      match: s => s.cat === 'approach' && Number.isFinite(s.from) && s.from >= 150},
    {id: 'mid', part: 'approach', label: d105 + ' to ' + d150 + ' ' + u, sub: 'Mid approaches', min: 8,
      match: s => s.cat === 'approach' && Number.isFinite(s.from) && s.from >= 105 && s.from < 150},
    {id: 'wedge', part: 'approach', label: 'Inside ' + d105 + ' ' + u, sub: 'Pitching & wedges', min: 6,
      match: s => s.cat === 'approach' && Number.isFinite(s.from) && s.from < 105},
    {id: 'short', part: 'short', label: 'Short game', sub: 'Within ' + near + ' ' + u + ' of the green\u2019s edge', min: 6,
      match: s => s.cat === 'short'},
    {id: 'putting', part: 'putting', label: 'Putting', sub: 'On the green', min: 18, isPutting: true}
  ];
}

// Two benchmarks support interpolation only. Do not extrapolate a numeric
// handicap for a player who beat both benchmarks or fell short of both.
export function skillEstimate(scratch, h18) {
  const gap = h18 - scratch;
  if (!Number.isFinite(gap) || gap <= 0.12) return null;
  if (scratch > 0) return {position:0, label:'Better than scratch', outside:true};
  if (h18 < 0) return {position:18, label:'Above 18', outside:true};
  const position = Math.max(0, -18 * scratch / gap);
  return {position, label:Math.round(position) === 0 ? 'Scratch' : String(Math.round(position)), outside:false};
}

function pctOnScale(hcp) {
  const clamped = Math.max(SCALE_MIN, Math.min(SCALE_MAX, hcp));
  return ((clamped - SCALE_MIN) / (SCALE_MAX - SCALE_MIN)) * 100;
}

export function computePlayLike(entries, {range = '20', clubTotal = () => null, handicap = handicapFor, unit = 'yd'} = {}) {
  const finished = entries.filter(e => e.finishedAt).sort((a, b) => new Date(a.finishedAt) - new Date(b.finishedAt));
  const course = finished.filter(e => e.source === 'course');
  const poolEntries = course.length ? course : finished;
  const take = range === 'all' ? poolEntries.length : Number(range);
  const slice = poolEntries.slice(-take);

  const scratchRounds = slice.map(e => roundFacts(e, 'scratch', clubTotal, handicap(e))).filter(r => r.sg && r.sg.holes >= 9);
  const h18Rounds = slice.map(e => roundFacts(e, 'h18', clubTotal, handicap(e))).filter(r => r.sg && r.sg.holes >= 9);

  const hcps = scratchRounds.map(r => r.hcp).filter(Number.isInteger);
  const ownHcp = hcps.length ? Math.round(hcps.reduce((a, b) => a + b, 0) / hcps.length) : 18;
  const totalTrackedHoles = scratchRounds.reduce((t, r) => t + r.sg.holes, 0);

  let middlePutts = 0;
  const defs = bandDefs(unit);
  const acc = defs.map(d => ({...d, roundsUsed:0, count: 0, sgScratch: 0, sg18: 0}));

  for (let ri = 0; ri < scratchRounds.length; ri++) {
    const rS = scratchRounds[ri], r18 = h18Rounds[ri];
    if (!r18) continue;
    const before = acc.map(b => b.count);
    for (const key of Object.keys(rS.holes)) {
      const hS = rS.holes[key], h18 = r18.holes[key];
      if (!hS?.parts || !h18?.parts) continue;
      // Putting band (per tracked hole)
      const putBand = acc.at(-1);
      putBand.count++;
      putBand.sgScratch += hS.parts.putting;
      putBand.sg18 += h18.parts.putting;
      if (hS.firstPutt?.source === 'middle') middlePutts++;

      // Off-the-green shots
      for (let si = 0; si < hS.shots.length; si++) {
        const sS = hS.shots[si], s18 = h18.shots[si];
        if (!sS || !s18 || sS.sg === null || s18.sg === null) continue;
        for (const b of acc) {
          if (b.isPutting) continue;
          if (b.match(sS)) {
            b.count++;
            b.sgScratch += sS.sg;
            b.sg18 += s18.sg;
            break;
          }
        }
      }
    }
    acc.forEach((b,i) => { if (b.count > before[i]) b.roundsUsed++; });
  }

  const rows = acc.map(b => {
    const ready = b.count >= b.min && totalTrackedHoles >= 9;
    const estimate = ready ? skillEstimate(b.sgScratch, b.sg18) : null;
    // Shots gained/lost per 18 holes against golfer's own handicap. Release 3: the formula lives in facts.js
    // (againstHandicap, two-number form) so the round story shares it; the same operations in the same order.
    const sgOwnTotal = ready ? againstHandicap(b.sgScratch, b.sg18, ownHcp) : null;
    const sgOwnPerRound = sgOwnTotal !== null && totalTrackedHoles > 0 ? sgOwnTotal * (18 / totalTrackedHoles) : null;
    const tone = sgOwnPerRound > 0.15 ? 'better' : sgOwnPerRound < -0.15 ? 'worse' : 'neutral';
    return {
      ...b, ready, estimate,
      sgOwnPerRound,
      tone
    };
  });

  const qualified = rows.filter(r => r.ready && r.sgOwnPerRound !== null);
  // 45.12.53: putting is held back while most first putts are guessed from the middle of the green (facts.js puttEvidence).
  const rankable = middlePutts * 2 > (acc.at(-1).count || 0) ? qualified.filter(r => !r.isPutting) : qualified;
  const leak = rankable.length ? rankable.reduce((m, r) => r.sgOwnPerRound < m.sgOwnPerRound ? r : m) : null;
  const best = qualified.length ? qualified.reduce((m, r) => r.sgOwnPerRound > m.sgOwnPerRound ? r : m) : null;

  return {
    rounds: scratchRounds.length,
    holes: totalTrackedHoles,
    ownHcp,
    hasOwnHcp: hcps.length > 0,
    rows,
    leak: leak && leak.sgOwnPerRound < -0.15 ? leak : null,
    best: best && best.sgOwnPerRound > 0.15 ? best : null,
    middlePutts
  };
}

const skillNames = {tee:'Tee shots',long:'Long approaches',mid:'Mid approaches',wedge:'Pitches & wedges',short:'Around the green',putting:'Putting'};
const skillPath = r => r.part === 'approach' ? 'stats/approach' : 'stats/gained/' + r.part;
const skillNumber = x => x < 0 ? '+' + Math.abs(x) : String(x);
export function skillChart(data, detail = false) {
  const ref = pctOnScale(data.ownHcp);
  const own = skillNumber(data.ownHcp);
  const label = (data.hasOwnHcp ? 'Avg. handicap ' : 'Benchmark ') + own;
  const rows = data.rows.map(r => {
    const name = skillNames[r.id] || r.label;
    if (!r.estimate) {
      const need = Math.max(1,r.min-r.count);
      return '<div class="skill-pending"><b>'+esc(name)+'</b><span>'+ (r.ready?'No estimate yet':plural(need,r.isPutting?'more hole':'more shot')+' needed') +'</span></div>';
    }
    const pos = pctOnScale(r.estimate.position);
    const caption = [detail && r.part==='approach' && r.label, plural(r.count,r.isPutting?'hole':'shot'),
      plural(r.roundsUsed,'round'), r.roundsUsed < 3 && 'Early estimate'].filter(Boolean).join(' · ');
    return '<button type="button" class="skill-line skill-'+r.tone+'" data-go="'+skillPath(r)+'">'+
      '<span class="skill-title"><b>'+esc(name)+'</b><span>'+ (r.estimate.outside?'<small>'+esc(r.estimate.label)+'</small>':esc(r.estimate.label))+'</span>'+icon('chevron')+'</span>'+
      (caption?'<small>'+esc(caption)+'</small>':'')+
      '<span class="skill-rail" aria-hidden="true"><i style="left:'+Math.min(pos,ref)+'%;width:'+Math.abs(pos-ref)+'%"></i><b style="left:'+pos+'%"></b></span></button>';
  }).join('');
  return '<div class="skill-chart" style="--reference:'+ref+'%"><div class="skill-key"><span>Lower is better</span><strong>'+esc(label)+'</strong></div>'+
    '<div class="skill-axis" aria-hidden="true"><span>0</span><span>10</span><span>20</span><span>30</span></div>'+rows+
    (data.middlePutts ? '<p class="skill-note">For '+plural(data.middlePutts,'hole')+', we used the green centre as the pin. Set the pin or enter your first putt length for a closer estimate of approach and putting performance.</p>' : '')+'</div>';
}

export function skillInsights(data) {
  const links = [data.best,data.leak].filter(Boolean).map(r=>{
    const gain=r.sgOwnPerRound>0;
    return '<button type="button" data-go="'+skillPath(r)+'" class="skill-result skill-'+(gain?'better':'worse')+'"><span><small>'+(gain?'Biggest gain':'Practice focus')+'</small><b>'+esc(skillNames[r.id]||r.label)+'</b></span><strong>'+(gain?'+':'−')+one(Math.abs(r.sgOwnPerRound))+'</strong>'+icon('chevron')+'</button>';
  }).join('');
  return links?'<div class="skill-impact"><h3>Strokes gained per 18</h3><p>Compared with handicap '+skillNumber(data.ownHcp)+'</p>'+links+'</div>':'';
}

export function renderPlayLike(root, ctx) {
  const {book, range = '20', sample, unit = 'yd', clubTotal, handicap, go, setPref, onExitSample} = ctx;
  root.dataset.page = 'play-like';
  const data = computePlayLike(book.entries(), {range, clubTotal, handicap: handicap || handicapFor, unit});
  const rangeText = {5: 'Last 5', 20: 'Last 20', all: 'All'};
  const segRange = '<div class="seg seg-band" role="group" aria-label="Rounds to count">' +
    Object.entries(rangeText).map(([k, t]) => '<button type="button" data-range="' + k + '" aria-pressed="' + (String(range) === k) + '">' + t + '</button>').join('') + '</div>';
  const sampleBanner = sample
    ? '<div class="sample-stats-source"><span>Sample rounds · Read-only</span><button type="button" class="link" data-exit-sample>My stats</button></div>'
    : '';

  const ctaTarget = data.leak
    ? (data.leak.part === 'approach' ? 'stats/approach' : 'stats/gained/' + data.leak.part)
    : 'stats/gained';
  const ctaLabel = data.leak
    ? (data.leak.part === 'approach' ? 'See approach distances' : 'See costliest ' + data.leak.label.toLowerCase())
    : 'See shots gained and lost';

  const body = data.rounds === 0
    ? '<section class="card pl-empty"><h2>Not enough tracked rounds yet</h2><p class="muted">Play a round with at least 9 holes tracked from tee to cup (with putts) to see which handicap each part of your game plays like.</p></section>'
    : '<section class="card skill-detail">' +
      skillChart(data,true) +
      '<p class="muted small pl-foot-note">Estimates use scratch and handicap 18 benchmarks across ' + plural(data.rounds, 'round') + ' (' + plural(data.holes, 'hole') + '). We show a number only between those benchmarks. Results outside them sit at 0 or 18. Skills with fewer than three contributing rounds are early estimates. These are comparisons for each skill, not an official handicap.' + '</p>' +
      '</section>' +
      skillInsights(data) +
      '<button type="button" class="btn btn-main wide pl-cta" data-go="' + ctaTarget + '">' + esc(ctaLabel) + '</button>';

  root.innerHTML = '<div class="page stats-page play-like-page">' +
    '<div class="sub-bar"><button type="button" class="back dark" data-go="stats" aria-label="Back to Stats">' + icon('left') + 'Stats</button><b>Game profile</b></div>' +
    '<header class="band"><div class="band-top"><h1>Skill handicaps</h1><span class="band-sub">' +
    (data.hasOwnHcp ? 'Avg. handicap ' + skillNumber(data.ownHcp) : 'Against Handicap 18') + '</span></div>' +
    '<p class="band-sub2">Estimated from ' + (range === 'all' ? 'all tracked rounds' : 'your last ' + range + ' rounds') + '.</p>' +
    segRange + '</header>' +
    sampleBanner +
    '<div class="page-body">' + body + '</div></div>';

  root.onclick = e => {
    const b = e.target.closest('button');
    if (!b || !root.contains(b)) return;
    if (b.hasAttribute('data-exit-sample')) onExitSample?.();
    else if (b.dataset.range) setPref('range', b.dataset.range);
    else if (b.dataset.go) go(b.dataset.go);
  };
}

// Calm-day distances: normalises on-course club distances back to calm air,
// then projects what each club will play into the wind and downwind in today's weather.
// Advice — stays hidden during Competition rounds.
import {esc, icon, yardsIn} from './ui.js?v=ux-r451281r1';
import {HOLES, distanceYards} from './map.js?v=ux-r451281r1';
import {playsLike, REFERENCE_TEMP_C} from './wind.js?v=ux-r451281r1';
import {shotEvidence, shotFinish, puttStartForDistance} from './round.js?v=ux-r451281r1';
import {courseShare} from './iron-pattern-data.js?v=ux-r451281r1';

const CARRY_CHANGE_PER_C = 0.00135;

const median = arr => {
  if (!arr.length) return null;
  const s = arr.slice().sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

// Project a club's calm-day distance into straight headwind or tailwind in today's weather.
function projectClub(calmYd, weather, headSign) {
  if (!Number.isFinite(calmYd)) return null;
  const mph = Number.isFinite(weather?.mph) ? weather.mph : 0;
  const tempC = Number.isFinite(weather?.tempC) ? weather.tempC : 18;
  // Same physics scaling as wind.js: long low shots lose slightly less per mph than shorter high shots
  const shot = Math.min(calmYd, 270);
  const t = Math.max(0, Math.min(1, (shot - 180) / 80));
  const windDelta = mph > 0
    ? (headSign > 0
        ? -shot * (0.01 - 0.003 * t) * mph   // into wind -> flies shorter
        : shot * (0.005 + 0.0005 * t) * mph) // downwind -> flies longer
    : 0;
  const tempFactor = 1 + (tempC - REFERENCE_TEMP_C) * CARRY_CHANGE_PER_C;
  const tempDelta = calmYd * (tempFactor - 1);
  return Math.max(10, Math.round(calmYd + windDelta + tempDelta));
}

// Compute calm-day baseline per club from finished rounds (normalising weather-tagged shots),
// falling back cleanly to playingTotal / stockCarry from patterns when no weather-tagged shots exist yet.
export function computeCalmDistances(entries, patterns, {fullShot = () => true, todayWeather = null} = {}) {
  const finished = (entries || []).filter(e => e.finishedAt && (!e.source || e.source === 'course'));
  const byClub = new Map();
  let weatherShotCount = 0;
  let totalShotCount = 0;

  for (const e of finished) {
    for (const key of Object.keys(e.state?.holes || {})) {
      const holeNum = Number(key);
      if (!HOLES[holeNum]) continue;
      const h = e.state.holes[key];
      const shots = Array.isArray(h?.shots) ? h.shots : [];
      const puttStart = puttStartForDistance(holeNum, h?.puttStart);
      shots.forEach((s, i) => {
        const next = shots[i + 1];
        if (!s?.club || s.clubSource !== 'confirmed' || next?.drop || s.penalty > 0 || s.reviewDistance || s.approx || s.lie === 'green') return;
        const end = shotFinish(s, next, puttStart);
        if (!end || !s.pos) return;
        const yds = distanceYards(holeNum, s.pos, end);
        if (!Number.isFinite(yds) || yds < 20 || !fullShot(s.club, yds)) return;
        const ev = shotEvidence(e.state,holeNum,i);
        if (!ev.eligible) return;
        totalShotCount++;
        // A round's current forecast says nothing about an earlier shot.
        // Never mix unknown or reconstructed conditions into adjusted totals.
        const wx = ev.weather;
        if (!['good','high'].includes(ev.confidence) || !Number.isFinite(ev.headwind) || !Number.isFinite(wx?.tempC)) return;
        let calmYd = yds;
        if (wx && (Number.isFinite(wx.mph) || Number.isFinite(wx.tempC))) {
          weatherShotCount++;
          const pl = playsLike(holeNum, s.pos, wx, end);
          // If into wind (+windYd) or cold (+tempYd), calm distance is actual + effect
          calmYd = yds + (pl.windYd || 0) + (pl.tempYd || 0);
        }
        const k = s.club.toLowerCase();
        if (!byClub.has(k)) byClub.set(k, {name: s.club, calmVals: [], rawVals: [], wxCount: 0});
        const rec = byClub.get(k);
        rec.calmVals.push(calmYd);
        rec.rawVals.push(yds);
        if (Number.isFinite(wx?.mph)||Number.isFinite(wx?.tempC)) rec.wxCount++;
      });
    }
  }

  const activeWeather = todayWeather && (Number.isFinite(todayWeather.mph) || Number.isFinite(todayWeather.tempC))
    ? todayWeather
    : null;

  const normClubKey = v => String(v || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const stdClubKey = k => k.replace(/^dr$/, 'driver').replace(/^(\d+)\s*-?\s*(i|iron)$/, '$1-iron').replace(/^(\d+)\s*-?\s*(w|wood)$/, '$1-wood').replace(/^(\d+)\s*-?\s*(h|hy|hybrid)$/, '$1-hybrid');

  const rows = (patterns || [])
    .filter(c => c.group !== 'Putters')
    .map(c => {
      const keys = new Set();
      for (const raw of [c.name, c.label, ...(c.aliases || [])]) {
        const k = normClubKey(raw);
        if (!k) continue;
        keys.add(k);
        keys.add(stdClubKey(k));
      }
      const calmVals = [], rawVals = [];
      let wxCount = 0;
      for (const [k, rec] of byClub.entries()) {
        if (!keys.has(k) && !keys.has(stdClubKey(k))) continue;
        calmVals.push(...rec.calmVals);
        rawVals.push(...rec.rawVals);
        wxCount += rec.wxCount;
      }
      const rawCalm = calmVals.length >= 3 && wxCount > 0 ? median(calmVals) : null;
      const prior = Number.isFinite(c.referenceTotal) ? c.referenceTotal
        : Number.isFinite(c.stockCarry) ? c.stockCarry
        : Number.isFinite(c.carry) ? c.carry : null;
      const fallback = Number.isFinite(c.playingTotal) ? Math.round(c.playingTotal)
        : prior != null ? Math.round(prior) : null;
      // Only override playingTotal when recorded weather adjustments exist, blending once against the raw prior (never double-counting course shots).
      const n = calmVals.length, share = Number.isFinite(c.referenceTotal) ? courseShare(n) : n / (n + 6);
      const calmFromShots = rawCalm !== null
        ? (prior != null ? Math.round(rawCalm * share + prior * (1 - share)) : Math.round(rawCalm))
        : null;
      const calmYd = calmFromShots ?? fallback;
      return {
        name: c.name,
        label: c.label || c.name,
        group: c.group,
        calmYd,
        source: calmFromShots !== null ? (wxCount > 0 ? 'weather' : 'course') : 'bag',
        basis: calmFromShots !== null ? (wxCount ? 'Adjusted total' : 'Shot total') :
          Number.isFinite(c.playingTotal) ? 'Playing total' : c.source==='sample' ? 'Sample carry' : 'Saved carry',
        shots: calmVals.length,
        intoYd: activeWeather && calmYd != null ? projectClub(calmYd, activeWeather, +1) : null,
        downYd: activeWeather && calmYd != null ? projectClub(calmYd, activeWeather, -1) : null
      };
    })
    .filter(r => r.calmYd != null)
    .sort((a, b) => b.calmYd - a.calmYd);

  // Build one plain-English club tip for today's wind
  let tip = null;
  if (activeWeather && (activeWeather.mph || 0) >= 6 && rows.length >= 4) {
    const targetYd = 150;
    const calmClub = rows.reduce((best, r) => Math.abs(r.calmYd - targetYd) < Math.abs(best.calmYd - targetYd) ? r : best);
    const windClub = rows.reduce((best, r) => Math.abs(r.intoYd - targetYd) < Math.abs(best.intoYd - targetYd) ? r : best);
    if (calmClub && windClub && calmClub.name !== windClub.name) {
      tip = {targetYd, calmClub, windClub};
    }
  }

  return {rows, activeWeather, weatherShotCount, totalShotCount, tip};
}

// ---- Release 3 (J11-5): Today's wind. Two plain choices, view only: Calm | Light | Fresh | Strong (0, 5, 15, 25 mph, D20)
// and Helping | Against. Each club's calm-day number (computeCalmDistances, unchanged) beside what projectClub() makes of it
// in the chosen wind and today's temperature. Advice: off while a competition round is in play (ctx.locked).
const SPEEDS = [['calm', 'Calm', 0], ['light', 'Light', 5], ['fresh', 'Fresh', 15], ['strong', 'Strong', 25]];
const nearestSpeed = mph => !Number.isFinite(mph) ? 'light' : mph < 2.5 ? 'calm' : mph < 10 ? 'light' : mph < 20 ? 'fresh' : 'strong';
let windChoice = null;   // {speed, dir}, while the app is open; nothing is stored
const clubName = label => {
  const s = String(label || '').trim(), long = {PW: 'Pitching wedge', GW: 'Gap wedge', SW: 'Sand wedge', LW: 'Lob wedge'}[s.toUpperCase()];
  if (long) return long;
  if (/^dr$/i.test(s)) return 'Driver';
  const m = /^(\d+)\s*([iwh])$/i.exec(s);
  return m ? m[1] + ' ' + ({i: 'iron', w: 'wood', h: 'hybrid'})[m[2].toLowerCase()] : s.replace(/^(\d+) degree wedge$/i, '$1° wedge');
};
function bagTabs(current) {
  return '<header class="page-head bg-head"><h1 class="serif">Your bag</h1></header><div class="seg bg-tabs" role="group" aria-label="Bag view">' +
    [['distances', 'Distances', 'bag'], ['wind', 'Wind', 'bag/distances'], ['accuracy', 'Accuracy', 'bag/accuracy']].map(([k, w, path]) =>
      '<button type="button" data-bag-tab="' + path + '" aria-pressed="' + (k === current) + '">' + w + '</button>').join('') + '</div>';
}

export function renderCalmDistances(root, ctx) {
  const {entries, patterns, unit = 'yd', todayWeather = null, locked = false, sample = false, go, fullShot, onExitSample} = ctx;
  const u = unit === 'm' ? 'm' : 'yd';
  const n = yd => yardsIn(yd, u);
  root.dataset.page = 'calm-distances';
  const header = sample
    ? '<div class="sub-bar"><button type="button" class="back dark" data-go="stats" aria-label="Back to Sample stats">' + icon('left') + 'Sample stats</button><b>Wind estimates</b></div>' +
      '<div class="sample-stats-source"><span>Sample 20 rounds · Read-only</span><button type="button" class="link" data-exit-sample>My stats</button></div>'
    : bagTabs('wind');
  const click = e => {
    const b = e.target.closest('button'); if (!b || !root.contains(b)) return;
    if (b.hasAttribute('data-exit-sample')) onExitSample?.();
    else if (b.dataset.bagTab) go(b.dataset.bagTab);
    else if (b.dataset.speed || b.dataset.dir) {
      windChoice = {...windChoice, ...(b.dataset.speed ? {speed: b.dataset.speed} : {dir: b.dataset.dir})};
      renderCalmDistances(root, ctx);
      root.querySelector(b.dataset.speed ? '[data-speed="' + b.dataset.speed + '"]' : '[data-dir="' + b.dataset.dir + '"]')?.focus({preventScroll: true});
    }
    else if (b.dataset.go) go(b.dataset.go);
  };
  if (locked) {
    root.innerHTML = '<div class="page bag-page cd-page">' + header +
      '<section class="card cd-locked"><h2>Off in competitions</h2>' +
      '<p class="muted">Wind estimates are advice, so they are off while a competition round is in play. Your distances are on the Distances tab.</p>' +
      '<button type="button" class="btn btn-line" data-go="bag">See your distances</button></section></div>';
    root.onclick = click;
    return;
  }
  const wx = todayWeather || (sample ? {mph: 15, deg: 225, tempC: 8} : null);
  const data = computeCalmDistances(entries, patterns, {fullShot, todayWeather: wx});
  if (!windChoice) windChoice = {speed: nearestSpeed(wx?.mph), dir: 'against'};
  const speed = SPEEDS.find(x => x[0] === windChoice.speed) || SPEEDS[1], dir = windChoice.dir === 'helping' ? 'helping' : 'against';
  const hasTemp = Number.isFinite(wx?.tempC);
  // No weather means no temperature adjustment. Calm then matches the baseline.
  const chosen = {mph: speed[2], tempC: hasTemp ? wx.tempC : REFERENCE_TEMP_C};
  // Bag order, as on the Distances tab (patterns come in bag order); never sorted by distance.
  const order = new Map((patterns || []).map((c, i) => [c.name, i]));
  const rows = data.rows.map(r => ({...r, todayYd: projectClub(r.calmYd, chosen, dir === 'against' ? +1 : -1)}))
    .sort((a, b) => (order.get(a.name) ?? 99) - (order.get(b.name) ?? 99));
  const seg = (attr, list, on) => '<div class="seg cw-seg" role="group" aria-label="' + (attr === 'speed' ? 'Wind strength' : 'Wind direction') + '">' +
    list.map(([k,w,mph]) => '<button type="button" data-'+attr+'="'+k+'" aria-pressed="'+(k===on)+'">'+
      (mph ? mph+' mph' : w)+'</button>').join('')+'</div>';
  // Use one caption only for like-for-like distances. A mixed bag keeps
  // per-club sources so a stock carry never reads as a measured total.
  const uniform = rows.length && rows.every(r => r.basis === rows[0].basis);
  const title = uniform ? ({'Playing total':'Playing totals','Adjusted total':'Adjusted totals',
    'Shot total':'Shot totals','Saved carry':'Saved carries','Sample carry':'Sample carries'})[rows[0].basis] : 'Wind estimates';
  const line = r => {
    const d = n(r.todayYd) - n(r.calmYd);
    const delta = '<span class="cw-delta ' + (d > 0 ? 'gain' : d < 0 ? 'loss' : '') + '">' + (d > 0 ? '+' : d < 0 ? '−' : '') + Math.abs(d) + '</span>';
    return '<tr><th scope="row">' + esc(clubName(r.label)) + (uniform ? '' : '<small>'+esc(r.basis)+'</small>')+'</th><td class="cw-calm">' + n(r.calmYd) + '</td><td class="cw-today"><b>' + n(r.todayYd) + '</b></td><td>' + delta + '</td></tr>';
  };
  const temp = hasTemp ? Math.round(wx.tempC)+'°C' : 'No temperature adjustment';
  // 45.12.53: calm air still changes a club when the day is cooler or warmer than the bag's own baseline, so say which it is.
  const gapC = hasTemp ? Math.round(wx.tempC) - REFERENCE_TEMP_C : 0;
  const tempWhy = Math.abs(gapC) >= 2 ? '<span class="cw-why">' + (gapC < 0 ? 'Cooler' : 'Warmer') + ' than your ' + REFERENCE_TEMP_C + '°C distances, so each club goes a little ' + (gapC < 0 ? 'shorter' : 'further') + (speed[2] ? ' before any wind' : '') + '.</span>' : '';
  const condition = speed[2] ? speed[2]+' mph '+(dir==='against'?'headwind':'tailwind') : 'Calm air';
  const controls = '<div class="cw-manual"><b>Manual wind</b><span>'+(hasTemp ? 'Temperature '+temp : temp)+'</span></div>';
  const caption = '<caption><div class="cw-caption" aria-live="polite" aria-atomic="true"><b>'+title+' · '+u+'</b><span>'+condition+'</span></div></caption>';
  const hints = [
    ['Shot total','Median finish distance from at least three recorded full shots, including roll.'],
    ['Adjusted total','Median finish distance with wind and temperature effects removed where recorded.'],
    ['Playing total','Estimated finish including roll, based on the club’s reference total and available course shots.'],
    ['Saved carry','Your saved distance through the air. Roll is excluded.'],
    ['Sample carry','An example distance through the air, excluding roll.']
  ].filter(([key])=>rows.some(r=>r.basis===key));
  const glossary = '<details class="cw-notes"><summary>How estimates work</summary><p>Choose wind strength and direction to model a shot. The calm baseline uses '+REFERENCE_TEMP_C+'°C. '+
    (hasTemp?'The estimate also adjusts for '+temp+' from '+(sample?'the sample.':'course weather.'):'Without course weather, only your selected wind changes the estimate.')+
    '</p>'+tempWhy+hints.map(([key,text])=>'<p><b>'+key+'</b> · '+text+'</p>').join('')+'</details>';
  root.innerHTML = '<div class="page bag-page cd-page">' + header +
    (rows.length
      ? '<section class="cw-controls">'+controls+seg('speed', SPEEDS, speed[0]) + (speed[2] ? seg('dir', [['helping', 'Helping'], ['against', 'Against']], dir) : '') + '</section>' +
        '<table class="cw-wind">'+caption+'<thead><tr><th scope="col">Club</th><th scope="col">Calm'+(hasTemp ? '<small>'+REFERENCE_TEMP_C+'°C</small>' : '')+'</th><th scope="col">Estimate</th><th scope="col">Change</th></tr></thead><tbody>' + rows.map(line).join('') + '</tbody></table>' + glossary
      : '<section class="card cd-locked"><h2>Add your distances</h2><p class="muted">Save a carry or track full shots to try different winds.</p>' +
        (sample?'':'<button type="button" class="btn btn-line" data-go="bag/edit">Edit carries</button>')+'</section>') +
    '</div>';
  root.onclick = click;
}

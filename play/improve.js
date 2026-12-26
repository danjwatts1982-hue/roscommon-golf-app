// Improve. 45.12.60: the road he is on, one job, one goal, one drill, and whether it worked. Gain Zone picks the job, so every page
// names the same one. A job is pinned when he starts practising it, and its count comes from the rounds he saves, never from the drill.
import {esc, icon, one, ordinal, plural, openSheet} from './ui.js?v=ux-r451317r1';
import {jobArea, jobGoal, jobRate, jobRounds, jobWords, jobInRound, practiceJobs, threePuttCause, clubName} from './gain-zone.js?v=ux-r451317r1';
import {ELITE_PRACTICE_KEY} from './player-store.js?v=ux-r451317r1';

export const ROAD = [100, 90, 80, 75, 72];
const BEFORE = 10, ENOUGH = 5, BALLS = 10;
const NUMBERS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
const inWords = n => NUMBERS[n] || String(n);
const dayWords = value => { const d = new Date(value); return Number.isNaN(d.getTime()) ? '' : new Intl.DateTimeFormat('en-IE', {weekday: 'short', day: 'numeric', month: 'short'}).format(d).replace(',', ''); };
const isRecord = v => v !== null && typeof v === 'object' && !Array.isArray(v);

// ---- what is kept: his goal, the job, the ten balls in progress and one log, beside the weeks older versions saved ----
const OLD_TITLES = {driving: 'Ten fairway drives', approach: 'Ten stock irons', short: 'Ten chips', putting: 'Ten six-footers'};
const weekTitle = key => { const [part, what] = key.split('@'); return key === 'short@sand' ? 'Bunker shots' : key === 'putting@lag' ? 'Lag putts' : part === 'approach' ? (what || '7-iron') + ' start line' : part === 'driving' ? (what || 'Driver') + ' accuracy' : part === 'short' ? 'Chip to a circle' : 'Short putts'; };
const goodLog = s => isRecord(s) && typeof s.title === 'string' && Number.isInteger(s.score) && s.score >= 0 && s.score <= BALLS && (s.at === null || Number.isFinite(Date.parse(s.at)));
function read(storage) {
  try { const all = JSON.parse(storage.getItem(ELITE_PRACTICE_KEY) || '{}'); return isRecord(all) ? all : {}; } catch { return {}; }
}
// The first time, drills logged on the old Improve page and in the Weekly report come together. Nothing older is deleted.
function gather(all, playerKey) {
  const log = [];
  let goal = null;
  try {
    const old = JSON.parse(localStorage.getItem('roscommon.improve.' + playerKey + '.drills') || '{}');
    for (const s of Array.isArray(old.sessions) ? old.sessions : []) if (OLD_TITLES[s?.part]) log.push({at: s.at, title: OLD_TITLES[s.part], score: s.score});
    // Scores from before drills were dated: keep the best, unless a dated one matches it.
    for (const part of Object.keys(OLD_TITLES)) if (Number.isInteger(old[part]) && !log.some(s => s.title === OLD_TITLES[part] && s.score >= old[part])) log.push({at: null, title: OLD_TITLES[part], score: old[part]});
    const target = Number(localStorage.getItem('roscommon.improve.' + playerKey + '.target'));
    if (target >= 65) goal = ROAD.find(n => n <= target) || ROAD.at(-1);
  } catch {}
  for (const week of Object.values(isRecord(all.weeks) ? all.weeks : {})) for (const [key, value] of Object.entries(isRecord(week?.logs) ? week.logs : {}))
    for (const s of Array.isArray(value?.sessions) ? value.sessions : []) if (Array.isArray(s?.balls)) log.push({at: s.date, title: weekTitle(key), score: s.balls.filter(b => b === 1).length});
  return {goal, job: null, draft: null, log: log.filter(goodLog)};
}
export function readImprove(storage, playerKey) {
  const all = read(storage), saved = isRecord(all.improve) ? all.improve : gather(all, playerKey);
  const job = isRecord(saved.job) && jobArea(String(saved.job.id)) && Number.isFinite(Date.parse(saved.job.at)) ? saved.job : null;
  return {goal: ROAD.includes(saved.goal) ? saved.goal : null, job,
    draft: job && saved.draft?.id === job.id && Array.isArray(saved.draft.balls) ? {id: job.id, balls: saved.draft.balls.filter(b => b === 0 || b === 1).slice(0, BALLS)} : null,
    log: (Array.isArray(saved.log) ? saved.log : []).filter(goodLog).sort((a, b) => (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0)).slice(0, 100)};
}
function writeImprove(storage, state) {
  try {
    const all = read(storage), text = JSON.stringify({...all, weeks: isRecord(all.weeks) ? all.weeks : {}, improve: state});
    storage.setItem(ELITE_PRACTICE_KEY, text);
    return storage.getItem(ELITE_PRACTICE_KEY) === text;
  } catch { return false; }
}

// ---- the job ----
// Gain Zone's search runs over every round, so its answer is kept until a round, the range or the unit changes.
let memo = null;
function offerOf(ctx) {
  const key = (ctx.range || '') + (ctx.unit || '') + '|' + (ctx.goal ?? '') + '|' + (ctx.entries || []).filter(e => e.finishedAt).map(e => e.id + ':' + (e.updatedAt || e.finishedAt)).join();
  if (memo?.key !== key) memo = {key, offer: practiceJobs(ctx.entries, optsOf(ctx)), rows: new Map()};
  return memo;
}
const roundsOf = (ctx, id) => { const {rows} = offerOf(ctx); if (!rows.has(id)) rows.set(id, jobRounds(id, ctx.entries, optsOf(ctx))); return rows.get(id); };
const optsOf = ctx => ({range: ctx.range || '20', clubTotal: ctx.clubTotal, unit: ctx.unit || 'yd', goal: ctx.goal ?? null});
// The job he is on, or the one to suggest: Gain Zone's best find that practice can fix, then the area that costs most, then three-putts.
export function jobNow(ctx, state = readImprove(ctx.storage, ctx.playerKey)) {
  const {offer} = offerOf(ctx);
  if (state.job) return {...state.job, pinned: true, offer};
  const pick = offer.first || (offer.jobs[0].save ? offer.jobs[0] : offer.jobs.find(j => j.area === 'putting'));
  return {id: pick.id, save: pick.save, pinned: false, offer};
}
function progress(ctx, job) {
  const rows = roundsOf(ctx, job.id), at = job.pinned ? Date.parse(job.at) : Infinity;
  const before = rows.filter(r => Date.parse(r.startedAt) <= at).slice(-BEFORE), since = rows.filter(r => Date.parse(r.startedAt) > at);
  const goal = job.pinned && Number.isFinite(job.goal) ? job.goal : jobGoal(job.id, before, job.save);
  return {before, since, goal, rate: jobRate(job.id, before), now: jobRate(job.id, since)};
}
const add = (rows, k) => rows.reduce((t, r) => t + r[k], 0);
const percent = v => Math.round(v * 100) + '%';
function countWords(id, rows, unit, started) {
  const w = jobWords(id, unit), hit = add(rows, 'hit'), of = add(rows, 'of'), one = rows.length === 1;
  const span = started ? 'the ' + (one ? 'round' : rows.length + ' rounds') + ' before you started' : 'your last ' + (one ? 'round' : rows.length + ' rounds');
  return w.bad ? (hit || 'None') + ' in ' + span + '.' : of ? hit + ' of ' + of + ' ' + w.did + ' in ' + span + ', ' + percent(hit / of) + '.' : 'None to count in ' + span + '.';
}
function goalWords(id, p, unit) {
  if (p.goal === null) return '';
  if (id === 'three-putt') { const g = Math.floor(p.goal * 10 + 1e-9); return 'Goal: ' + (g ? g + ' or fewer' : 'none') + ' in the next 10 rounds.'; }
  return 'Goal: ' + percent(p.goal) + ' ' + jobWords(id, unit).did + '.';
}
// The round he has just played, in the terms of the job. Used by the round's own pages, so they never name something else.
export function jobOfRound(ctx, facts) {
  if (!ctx?.storage || !facts?.tracking) return null;
  const job = jobNow(ctx), r = jobInRound(job.id, facts);
  if (!r) return null;
  const w = jobWords(job.id, ctx.unit), p = progress(ctx, job), usual = p.rate;
  const holes = [...new Set(r.tries.filter(t => t.hit).map(t => t.hole))], where = holes.length ? ', on the ' + holes.map(ordinal).join(', ').replace(/, ([^,]*)$/, ' and $1') : ' in this round';
  const text = w.bad ? (r.hit ? inWords(r.hit) + (r.hit === 1 ? ' ' + w.one : ' ' + w.one + 's') + where : 'No three-putts in this round') + '.' + (usual === null ? '' : ' You usually have ' + one(usual) + ' a round.')
    : r.of ? r.hit + ' of ' + r.of + ' ' + w.did + ' in this round.' + (usual === null ? '' : ' You usually manage ' + percent(usual) + '.') : 'Nothing to count in this round.';
  const drill = drillFor(job.id, ctx);
  // 45.12.95: a round with no three-putts was told to halve them. Say nothing, unless it is the job he chose himself.
  if (w.bad && !r.hit) return job.pinned ? {title: 'Your job is going well', pinned: true, text, drill: drill.how} : null;
  return {title: w.title, pinned: job.pinned, text, drill: drill.how};
}

// ---- the drill: ten balls that match the reason he is losing shots ----
export function drillFor(id, ctx) {
  const metric = ctx.unit === 'm', [kind, arg] = id.includes(':') ? [id.slice(0, id.indexOf(':')), id.slice(id.indexOf(':') + 1)] : [id, ''], low = Number(arg.split('-')[0]);
  const lag = (a, b) => ({title: 'Lag putts', item: 'Putt', from: [a, b], ask: 'Where did it stop?', yes: metric ? 'Inside a metre' : 'Inside 3 feet', no: metric ? 'Outside a metre' : 'Outside 3 feet',
    how: 'Ten putts, five from ' + a + ' and five from ' + b + '. Stop them inside ' + (metric ? 'a metre.' : '3 feet.')});
  const short = from => ({title: 'Putts from ' + from, item: 'Putt', from: [from], ask: 'Did it drop?', yes: 'Holed', no: 'Missed', how: 'Ten putts from ' + from + ', from all round the hole.'});
  if (kind === 'three-putt') return threePuttCause(ctx.entries, optsOf(ctx)) === 'short' ? short(metric ? '1.5 metres' : '5 feet') : lag(metric ? '6 metres' : '20 feet', metric ? '9 metres' : '30 feet');
  if (kind === 'putt') return low >= 30 ? lag(metric ? '9 metres' : '30 feet', metric ? '12 metres' : '40 feet') : low >= 15 ? lag(metric ? '5 metres' : '16 feet', metric ? '8 metres' : '26 feet') : short(low ? metric ? '3 metres' : '10 feet' : metric ? '1 metre' : '4 feet');
  if (kind === 'approach') {
    const at = {0: [45, 40], 60: [85, 75], 105: [130, 115], 150: [175, 160], 200: [210, 190]}[low] || [130, 115], far = metric ? at[1] + ' metres' : at[0] + ' yards';
    return {title: 'Irons from ' + far, item: 'Shot', from: [far], ask: 'Would it be on the green?', yes: 'On the green', no: 'Off the green', how: 'Ten shots at a flag about ' + far + ' away. Picture a green around it, 25 ' + (metric ? 'metres' : 'yards') + ' wide.'};
  }
  if (kind === 'short') return {title: 'Chips', item: 'Chip', from: null, ask: 'Where did it stop?', yes: metric ? 'Inside 2 metres' : 'Inside 6 feet', no: metric ? 'Outside 2 metres' : 'Outside 6 feet', how: 'Ten chips from different spots around a practice green. Finish them inside ' + (metric ? '2 metres.' : '6 feet.')};
  const club = arg ? clubName(arg).replace(/^Driver$/, 'driver') : 'driver';
  return {title: 'Fairways with your ' + club, item: 'Drive', from: null, ask: 'Would it be on the fairway?', yes: 'On the fairway', no: 'Off the fairway', how: 'Ten shots with your ' + club + ' between two targets, 30 ' + (metric ? 'metres' : 'yards') + ' apart.'};
}

// ---- the road ----
function road(ctx, state) {
  const full = (ctx.stats?.pool || []).filter(r => r.complete && Number.isFinite(r.total)), best = full.length ? Math.min(...full.map(r => r.total)) : null;
  const broken = n => best !== null && best < n, left = ROAD.filter(n => !broken(n));
  // With no full card yet, his handicap says where the road starts.
  const start = Number.isFinite(ctx.handicap) ? ROAD.find(n => n <= 72 + ctx.handicap) || ROAD.at(-1) : ROAD[0];
  const next = !left.length ? null : left.includes(state.goal) ? state.goal : best === null ? start : left[0];
  let along = 0;
  if (best !== null) { const k = ROAD.filter(broken).length; along = !k ? 0 : k === ROAD.length ? 1 : (k - 1 + Math.min(.88, Math.max(.12, (ROAD[k - 1] - best) / (ROAD[k - 1] - ROAD[k])))) / (ROAD.length - 1); }
  return {full, best, broken, next, along};
}
function roadHtml(ctx, r, look) {
  const avg = ctx.stats?.avgScore, average = Number.isFinite(avg) ? ' You average ' + one(avg).replace('.0', '') + '.' : '';
  let title, text;
  if (look !== null && r.broken(look)) {
    const under = r.full.filter(x => x.total < look), first = under[0];
    title = 'You broke ' + look;
    text = 'First with ' + first.total + ' on ' + dayWords(first.date) + '. ' + (under.length === r.full.length ? 'Every full round so far.' : (under.length === 1 ? 'Once' : under.length === 2 ? 'Twice' : inWords(under.length) + ' times') + ' in ' + plural(r.full.length, 'full round') + '.');
  } else if (r.next === null) { title = 'The road is done'; text = 'Your best is ' + r.best + '. Next is to beat it.'; }
  else {
    title = 'Break ' + r.next;
    const go = r.best === null ? null : r.best - (r.next - 1);
    text = go === null ? 'Finish 18 holes and the road starts here.' : 'Your best is ' + r.best + '. ' + inWords(go) + (go === 1 ? ' shot' : ' shots') + ' to go.' + average;
  }
  return '<section class="i60-road" aria-label="Your scoring road"><h2>' + title + '</h2><p>' + text + '</p>' +
    '<div class="i60-stops" style="--along:' + r.along.toFixed(3) + '">' + ROAD.map(n => {
      const done = r.broken(n), next = n === r.next;
      return '<button type="button" data-imp="stop" data-n="' + n + '" class="' + (done ? 'is-done' : next ? 'is-next' : '') + '" aria-label="' + (done ? 'Broken ' + n : next ? 'Next, break ' + n : 'Make break ' + n + ' the goal') + '"' + (look === n || look === null && next ? ' aria-current="true"' : '') + '><b>' + n + '</b></button>';
    }).join('') + '</div></section>';
}

// One column a round. Three-putts stack as they happened; the other jobs show every try, filled when it worked.
function chartHtml(id, p, unit) {
  const w = jobWords(id, unit), since = p.since.slice(-ENOUGH), rows = [...p.before.slice(-(BEFORE - since.length)), ...since], cut = rows.length - since.length;
  if (rows.length < 2 || !rows.some(r => r.of)) return '';
  const tall = Math.max(...rows.map(r => w.bad ? r.hit : r.of), 1), size = tall > 6 ? 9 : tall > 4 ? 12 : 15;
  return '<div class="i60-chart' + (w.bad ? ' is-bad' : '') + '" style="--dot:' + size + 'px" role="img" aria-label="' + esc(w.legend + ' ' + rows.map(r => w.bad ? r.hit : r.hit + ' of ' + r.of).join(', ')) + '">' +
    rows.map((r, i) => '<div' + (since.length && i === cut ? ' class="is-start"' : '') + '>' + (w.bad ? '<i></i>'.repeat(r.hit) || '<b></b>' : '<u></u>'.repeat(r.of - r.hit) + '<i></i>'.repeat(r.hit) || '<b></b>') + '</div>').join('') + '</div>' +
    '<p class="i60-note">' + w.legend + (since.length ? ' The line is where you started.' : '') + '</p>';
}
const row = (act, words, side = '', id = '') => '<button type="button" class="i60-row" data-imp="' + act + '"' + (id ? ' data-id="' + esc(id) + '"' : '') + '><span>' + words + '</span>' + (side ? '<em>' + side + '</em>' : '') + icon('chevron') + '</button>';

export function renderImprove(root, ctx) {
  const {storage, playerKey, unit = 'm', competitionLocked = false} = ctx, screen = ctx.screen || '';
  const state = readImprove(storage, playerKey);
  let look = null;
  const save = () => { if (writeImprove(storage, state)) return true; ctx.toast?.('Could not save on this phone. Check its free space.'); return false; };
  const frame = (title, body) => {
    root.dataset.page = 'improve';
    root.innerHTML = '<div class="imp-page i60"><header class="imp-bar"><button type="button" class="imp-back" data-imp="back" aria-label="' + (screen ? 'Back to Improve' : 'Back to Home') + '">' + icon('left') + '</button><h1>' + title + '</h1></header><div class="i60-body">' + body + '</div></div>';
  };
  const lastOf = title => state.log.find(s => s.title === title && s.at), bestOf = title => Math.max(-1, ...state.log.filter(s => s.title === title).map(s => s.score));

  // Pin the job: from here on, rounds count as after.
  function pin(offer) {
    const rows = roundsOf(ctx, offer.id).slice(-BEFORE);
    state.job = {id: offer.id, at: new Date().toISOString(), save: offer.save || null, rate: jobRate(offer.id, rows), goal: jobGoal(offer.id, rows, offer.save)};
    state.draft = null;
    return save();
  }
  const sessionsSince = job => job.pinned ? state.log.filter(s => s.job === job.id && Date.parse(s.at) >= Date.parse(job.at)).length : 0;

  function mainPage() {
    const r = road(ctx, state), top = roadHtml(ctx, r, look);
    if (competitionLocked) return frame('Improve', top + '<p class="i60-lock">' + icon('lock') + '<span>Practice advice is off during a competition round.</span></p>');
    const job = jobNow(ctx, state), w = jobWords(job.id, unit), p = progress(ctx, job), drill = drillFor(job.id, ctx);
    const rows = row('else', 'Work on something else') + (state.log.length ? row('log', 'Practice log', plural(state.log.length, 'session')) : '');
    if (job.pinned && p.since.length >= (job.stay || 0) + ENOUGH && p.rate !== null && p.now !== null) return frame('Improve', top + resultHtml(job, p, w, drill, rows));
    const worth = job.save >= .05 ? ' Worth about ' + (one(job.save) === '1.0' ? '1 shot' : one(job.save) + ' shots') + ' a round.' : '';
    const need = job.offer.need, known = p.before.length;
    const count = known ? countWords(job.id, p.before, unit, !!p.since.length) + worth : job.id === 'three-putt' ? 'Add your putts when you save a hole and they are counted here.' : 'Track your shots and they are counted here.';
    const more = !job.pinned && need ? ' Track your shots for ' + plural(need, known ? 'more round' : 'round') + ' and this page picks what saves you most.' : '';
    const since = p.since.length ? '<p class="i60-since">Since you started: ' + (w.bad ? (add(p.since, 'hit') || 'none') : add(p.since, 'hit') + ' of ' + add(p.since, 'of')) + ' in ' + plural(p.since.length, 'round') + '. After ' + ((job.stay || 0) + ENOUGH) + ' you will see if it is working.</p>' : '';
    const done = state.draft?.balls.length || 0, last = lastOf(drill.title);
    frame('Improve', top + '<section class="i60-job"><p class="i60-eyebrow">' + (job.pinned ? 'Working on' : 'Work on this next') + '</p><h2>' + esc(w.title) + '</h2><p>' + esc(count + more) + '</p>' +
      chartHtml(job.id, p, unit) + (known >= 3 ? '<p class="i60-goal">' + goalWords(job.id, p, unit) + '</p>' : '') + since + '</section>' +
      '<section class="i60-drill"><h3>' + esc(drill.title) + '</h3><p>' + esc(drill.how) + (last ? ' Last time ' + last.score + ' of 10.' : '') + '</p>' +
      '<button type="button" class="i60-go" data-imp="practise">' + (done ? 'Carry on, ' + done + ' of 10 done' : 'Start practice') + '</button></section><div class="i60-rows">' + rows + '</div>');
  }
  function resultHtml(job, p, w, drill, rows) {
    const show = v => w.bad ? one(v) : percent(v), gain = (p.now - p.rate) / ((p.goal - p.rate) || 1);
    const verdict = gain >= 1 ? p.since.length >= 10 ? 'Goal reached' : 'On track' : gain >= .4 ? 'Looking better' : gain > -.4 ? 'No change yet' : 'Not better yet', good = gain >= .4;
    const next = job.offer.jobs.find(j => j.id !== job.id && j.save) || null, nw = next && jobWords(next.id, unit), visits = sessionsSince(job);
    return '<section class="i60-job"><p class="i60-eyebrow">' + esc(w.title) + '</p><h2>' + verdict + '</h2>' +
      '<div class="i60-pair"><p><b>' + show(p.rate) + '</b><span>' + (w.bad ? 'three-putts a round' : w.did) + '<br>before</span></p><p><b>' + show(p.now) + '</b><span>since you<br>started</span></p></div>' +
      '<p class="i60-note">' + plural(p.before.length, 'round') + ' before, ' + p.since.length + ' since. ' + (visits ? plural(visits, 'practice session') + '. ' : '') + goalWords(job.id, p, unit) + (p.since.length < 10 ? ' A few rounds is only a hint.' : '') + '</p></section>' +
      (good && next ? '<section class="i60-drill"><h3>Next: ' + esc(nw.title.charAt(0).toLowerCase() + nw.title.slice(1)) + '</h3><p>Worth about ' + (one(next.save) === '1.0' ? '1 shot' : one(next.save) + ' shots') + ' a round.</p><button type="button" class="i60-go" data-imp="next" data-id="' + esc(next.id) + '">Start this next</button></section>'
        : '<section class="i60-drill"><h3>' + esc(drill.title) + '</h3><p>' + esc(drill.how) + '</p><button type="button" class="i60-go" data-imp="practise">Practise again</button></section>') +
      '<div class="i60-rows">' + (good && next ? row('stay', 'Stay on this job') : next ? row('next', 'Move on to ' + esc(nw.short.charAt(0).toLowerCase() + nw.short.slice(1)), '', next.id) : '') + rows + '</div>';
  }

  function practicePage() {
    const job = state.job;
    if (!job || competitionLocked) { ctx.go('improve', {replace: true}); return; }
    const drill = drillFor(job.id, ctx), balls = (state.draft ||= {id: job.id, balls: []}).balls, n = balls.length, hits = balls.filter(Boolean).length, last = lastOf(drill.title), best = bestOf(drill.title);
    const from = drill.from ? drill.from[drill.from.length > 1 && n >= 5 ? 1 : 0] : '';
    const past = last ? 'Last time ' + last.score + ' of 10.' + (best > last.score ? ' Best ' + best + '.' : '') : 'Your first go at this.';
    frame('Practice', '<section class="i60-practice"><p class="i60-eyebrow">' + esc(drill.title) + '</p>' +
      (n < BALLS ? '<h2 aria-live="polite">' + drill.item + ' ' + (n + 1) + (from ? ', from ' + esc(from) : '') + '</h2><p>' + drill.ask + '</p>' : '<h2 aria-live="polite">' + hits + ' of 10</h2><p>' + (last ? (hits > last.score ? 'Better than last time.' : hits === last.score ? 'Same as last time.' : 'Last time ' + last.score + '.') : 'That is your number to beat.') + '</p>') +
      '<div class="i60-balls" aria-hidden="true">' + Array.from({length: BALLS}, (_, i) => '<i class="' + (i >= n ? '' : balls[i] ? 'is-hit' : 'is-miss') + '">' + (i >= n ? i + 1 : balls[i] ? '<svg viewBox="0 0 24 24" width="17" height="17"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' : '') + '</i>').join('') + '</div>' +
      (n < BALLS ? '<div class="i60-ask"><button type="button" data-imp="ball" data-hit="1">' + drill.yes + '</button><button type="button" data-imp="ball" data-hit="0">' + drill.no + '</button></div>' : '<button type="button" class="i60-go" data-imp="save">Save ' + hits + ' of 10</button>') +
      '<div class="i60-under"><p class="i60-note">' + (n && n < BALLS ? hits + ' of ' + n + ' so far. ' : '') + (n < BALLS ? past : '') + '</p>' + (n ? '<button type="button" class="link" data-imp="undo">Undo last</button>' : '') + '</div></section>');
  }
  function logPage() {
    frame('Practice log', state.log.length ? '<ul class="i60-log">' + state.log.map(s => '<li><span><b>' + esc(s.title) + '</b><small>' + (s.at ? dayWords(s.at) : 'Your best before drills were dated') + '</small></span><strong>' + s.score + '<em> of 10</em></strong></li>').join('') + '</ul>' : '<p class="i60-lock"><span>Nothing logged yet.</span></p>');
  }
  const draw = () => screen === 'practice' ? practicePage() : screen === 'log' ? logPage() : mainPage();

  function openChoice() {
    const now = jobNow(ctx, state), jobs = now.offer.jobs.map(j => j.area === jobArea(now.id) ? {...j, id: now.id, save: now.save} : j);
    openSheet({name: 'improve-job', scrim: true, textScale: true, label: 'Work on something else',
      html: '<div class="sheet-head"><h2 class="sheet-title">Work on one thing</h2><button type="button" class="btn btn-line sheet-close-words" data-act="close">' + icon('close') + 'Close</button></div><div class="i60-choice">' +
        jobs.map(j => '<button type="button" data-act="job:' + esc(j.id) + '" aria-pressed="' + (j.id === now.id && now.pinned) + '"><b>' + esc(jobWords(j.id, unit).title) + '</b><small>' + (j.save >= .05 ? 'Worth about ' + (one(j.save) === '1.0' ? '1 shot' : one(j.save) + ' shots') + ' a round' : now.offer.need ? 'Not enough rounds to say yet' : 'Level with your handicap') + '</small></button>').join('') + '</div>',
      onClick(act, _b, sheet) {
        if (act === 'close') { sheet.close(); return; }
        const job = jobs.find(j => 'job:' + j.id === act);
        if (!job) return;
        sheet.close();
        if (state.job?.id !== job.id && !pin(job)) return;
        draw();
        root.querySelector('.i60-go')?.focus({preventScroll: true});
      }});
  }

  draw();
  root.onclick = event => {
    const b = event.target.closest('[data-imp]');
    if (!b || !root.contains(b)) return;
    const act = b.dataset.imp;
    if (act === 'back') { ctx.back?.(); return; }
    if (act === 'stop') {
      const n = Number(b.dataset.n), r = road(ctx, state);
      if (r.broken(n)) look = look === n ? null : n;
      else { look = null; if (n !== r.next) { state.goal = n; save(); } }
      draw(); root.querySelector('[data-n="' + n + '"]')?.focus({preventScroll: true}); return;
    }
    if (competitionLocked) return;
    if (act === 'else') openChoice();
    else if (act === 'log') ctx.go('improve/log');
    else if (act === 'practise') { if (state.job || pin(jobNow(ctx, state))) ctx.go('improve/practice'); }
    else if (act === 'next') { const job = jobNow(ctx, state).offer.jobs.find(j => j.id === b.dataset.id); if (job && pin(job)) { draw(); root.scrollTop = 0; } }
    else if (act === 'stay') { state.job.stay = progress(ctx, {...state.job, pinned: true}).since.length; if (save()) draw(); }
    else if (act === 'ball' || act === 'undo') {
      const balls = state.draft.balls;
      if (act === 'undo') balls.pop(); else if (balls.length < BALLS) balls.push(Number(b.dataset.hit));
      save(); draw();
      root.querySelector(balls.length === BALLS ? '[data-imp="save"]' : '[data-imp="ball"][data-hit="' + (b.dataset.hit || 1) + '"]')?.focus({preventScroll: true});
    } else if (act === 'save') {
      const balls = state.draft?.balls || [], drill = drillFor(state.job.id, ctx);
      if (balls.length !== BALLS) return;
      const entry = {at: new Date().toISOString(), title: drill.title, score: balls.filter(Boolean).length, job: state.job.id}, kept = state.draft;
      state.log.unshift(entry); state.draft = null;
      if (!save()) { state.log.shift(); state.draft = kept; draw(); return; }
      ctx.onLogged?.();
      ctx.go('improve');
      ctx.toast?.('Practice saved. ' + entry.score + ' of 10.');
    }
  };
}

// The Bag pages: the list of clubs, the gapping chart, one club's pattern, and the plain yardage card.
import {esc, icon, openSheet, closeSheet, yardsIn, plural} from './ui.js?v=ux-r451241r3';
import {loadSeedFile, BAG_GROUPS, carryGaps} from './bag.js?v=ux-r451241r3';
import {gapModeToggle, gapLadder} from './playing-gaps.js?v=ux-r451241r3';
import {clubText} from './fix-sheet.js?v=ux-r451241r3';
import {isClubShotEligible, shotFinish, puttStartForDistance} from './round.js?v=ux-r451241r3';

const SOURCE = {trackman: 'TrackMan', typed: 'My carry'};
const GROUP_RANK = Object.fromEntries(BAG_GROUPS.map((g, i) => [g, i]));
function bagOrder(list) {
  const idx = new Map(list.map((c, i) => [c.id, i]));
  return list.slice().sort((a, b) => {
    const ga = GROUP_RANK[a.group] ?? 99, gb = GROUP_RANK[b.group] ?? 99;
    if (ga !== gb) return ga - gb;
    if (a.carryYd !== null && b.carryYd !== null && a.carryYd !== b.carryYd) return b.carryYd - a.carryYd;
    return (idx.get(a.id) ?? 0) - (idx.get(b.id) ?? 0);
  });
}
// The name on the list: the club spelled out, as the storyboard asks ("7 iron", "Pitching wedge", "3 wood").
const longName = c => (c.label || clubText(c.name)).replace(/^(\d+) degree wedge$/i, '$1° wedge');
const median = v => { const s = v.slice().sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
// One tag a club: how far its number can be trusted. Course shots, once there are enough, outrank the range.
export function trustTag(c, tracked) {
  const n = tracked?.get(c.name)?.length || 0;
  if (n >= 30) return {text: 'Trusted', kind: 'done'};
  if (n >= 10) return {text: 'Building', kind: 'plain'};
  if (c.flag) return {text: c.flag, kind: c.flag === 'to confirm' ? 'line' : 'dash'};
  return c.source ? {text: SOURCE[c.source], kind: 'plain'} : null;
}
// Friendly starter carries (yards) for golfers who don't have launch-monitor numbers.
const BAG_PRESETS = {
  short:  { label: 'Shorter', drYd: 180, i7Yd: 115, map: { driver:180, '3w':162, '5w':150, '3h':148, '4h':140, '5h':132, '4i':136, '5i':129, '6i':122, '7i':115, '8i':106, '9i':97, pw:88, gw:76, sw:64, lw:52, '50':76, '52':72, '54':66, '56':60, '58':54, '60':48 } },
  typical:{ label: 'Typical', drYd: 213, i7Yd: 142, map: { driver:213, '3w':192, '5w':178, '3h':176, '4h':168, '5h':158, '4i':166, '5i':158, '6i':150, '7i':142, '8i':131, '9i':120, pw:109, gw:95, sw:82, lw:68, '50':96, '52':90, '54':84, '56':78, '58':70, '60':64 } },
  long:   { label: 'Longer',  drYd: 246, i7Yd: 164, map: { driver:246, '3w':223, '5w':206, '3h':204, '4h':194, '5h':184, '4i':192, '5i':182, '6i':173, '7i':164, '8i':152, '9i':140, pw:128, gw:112, sw:98, lw:82, '50':114, '52':108, '54':100, '56':92, '58':84, '60':76 } }
};
function presetCarryFor(club, preset) {
  const raw = String(club?.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const m = preset.map;
  if (raw.includes('driver') || raw === '1w') return m.driver;
  if (raw.includes('3w') || raw.includes('3wood')) return m['3w'];
  if (raw.includes('5w') || raw.includes('5wood')) return m['5w'];
  if (raw.includes('3h') || raw.includes('3hybrid')) return m['3h'];
  if (raw.includes('4h') || raw.includes('4hybrid')) return m['4h'];
  if (raw.includes('5h') || raw.includes('5hybrid')) return m['5h'];
  for (const n of ['4','5','6','7','8','9']) {
    if (raw === n + 'i' || raw === n + 'iron') return m[n + 'i'];
  }
  if (raw === 'pw' || raw.includes('pitching')) return m.pw;
  if (raw === 'gw' || raw.includes('gap')) return m.gw;
  if (raw === 'sw' || raw.includes('sand')) return m.sw;
  if (raw === 'lw' || raw.includes('lob')) return m.lw;
  const deg = raw.match(/(50|52|54|56|58|60)/);
  if (deg && m[deg[1]]) return m[deg[1]];
  if (club?.group === 'Woods') return m['3w'];
  if (club?.group === 'Hybrids') return m['4h'];
  if (club?.group === 'Wedges') return m.sw;
  return m['7i'];
}

let seed; // the shipped launch-monitor file, once fetched
let selectedBagBarId = null;
export function bagSeed() { return seed || null; }
// Fetch the shipped numbers once at start, so a corrected row reaches a golfer who never opens the Bag.
export async function primeSeed() {
  seed = await loadSeedFile();
  return seed;
}

// ---- Release 3 (J7-3): the Bag's three tabs. Distances = #bag, Wind = #bag/wind (old #bag/distances), Accuracy = #bag/accuracy. ----
export const BAG_TABS = [['distances', 'Distances', 'bag'], ['wind', 'Wind', 'bag/distances'], ['accuracy', 'Accuracy', 'bag/accuracy']];
export function bagTabsHtml(current) {
  return '<header class="page-head bg-head"><h1 class="serif">Your bag</h1></header><div class="seg bg-tabs" role="group" aria-label="Bag view">' +
    BAG_TABS.map(([k, words, path]) => '<button type="button" data-bag-tab="' + path + '" aria-pressed="' + (k === current) + '">' + words + '</button>').join('') + '</div>';
}
const SOURCE_WORDS = {trackman: 'TrackMan', typed: 'you typed', sample: 'typical'};

// J13-7: after "Add your clubs", the Bag says once which clubs were recorded. app.js writes the one-shot note
// sessionStorage['roscommon.clubs-added.v1'] = {id, at, clubs:[names]}; it is read and removed here, then kept in
// memory only while the golfer stays on Distances.
// 42.0.2 (review 2, fix 4): clubs-later.js leaves beside it which shot got which club ('roscommon.clubs-added-shots.v1' =
// {id, at, shots:[{hole, shotId, club}]}), so the note can say the truth for each shot: counted in the golfer's distances
// only when the shot is one of the club's measured shots (the same list the Bag's "Total from N shots" counts), otherwise
// "not counted" and why (a penalty shot, a drop after it, estimated, picked up ...). Nothing is worked out anew.
const NOTE_KEY = 'roscommon.clubs-added.v1';
const SHOTS_KEY = 'roscommon.clubs-added-shots.v1';
let clubsNote = null;
function takeClubsNote() {
  try {
    const raw = sessionStorage.getItem(NOTE_KEY), rawShots = sessionStorage.getItem(SHOTS_KEY);
    if (rawShots !== null) sessionStorage.removeItem(SHOTS_KEY);
    if (raw) {
      sessionStorage.removeItem(NOTE_KEY);
      const n = JSON.parse(raw);
      if (n && Array.isArray(n.clubs)) {
        let shots = null;
        try {
          const d = rawShots ? JSON.parse(rawShots) : null;
          // The shots belong to this note only when they are the same round and the same clubs, in the same order.
          if (d && d.id === n.id && Array.isArray(d.shots) && d.shots.length === n.clubs.length && d.shots.every((x, i) => x && x.shotId != null && x.club === n.clubs[i])) shots = d.shots;
        } catch {}
        clubsNote = {...n, shots, readAt: Date.now()};
      }
    }
  } catch {}
  if (clubsNote && Date.now() - clubsNote.readAt > 10 * 60 * 1000) clubsNote = null;
  return clubsNote;
}
const dateOf = v => { const d = new Date(v); return Number.isNaN(d.getTime()) ? '' : new Intl.DateTimeFormat('en-IE', {weekday:'short', day:'numeric', month:'short'}).format(d).replace(',', ''); };
// Shots in a finished round that have no club (penalty and drop shots included: they are listed in "Add your clubs" too).
const clubless = e => Object.values(e?.state?.holes || {}).reduce((t, h) => t + (Array.isArray(h?.shots) ? h.shots.filter(x => x && !x.club).length : 0), 0);
// Why a shot is left out of the club's distances, in plain words (one shot, several shots). The rule is clubPatterns()'s
// (iron-pattern-data.js); this only names the first reason that applies, in the order a golfer would think of it.
const LEFT_OUT = {
  review:['check the shot record','check the shot records'],
  penalty: ['penalty shot', 'penalty shots'],
  drop: ['you took a drop after it', 'you took a drop after each'],
  estimated: ['estimated shot', 'estimated shots'],
  pickedUp: ['you picked up', 'you picked up'],
  noFinish: ['no finish recorded', 'no finish recorded'],
  green: ['played on the green', 'played on the green'],
  short: ['shorter than a full swing', 'shorter than full swings']
};
const samePt = (a, b) => !!a && !!b && a.x === b.x && a.y === b.y;
// One added shot: 'counted' when it is among its club's measured shots, else the reason it is left out ('' when none of
// the named ones applies), or null when the Bag cannot tell (no shot list beside the note, or no patterns).
function addedShotStatus(entry, hole, shotId, patterns) {
  if (!entry || !Array.isArray(patterns)) return null;
  if (patterns.some(p => (p.points || []).some(x => x.roundId === entry.id && x.id === shotId))) return 'counted';
  const h = entry.state?.holes?.[hole], list = Array.isArray(h?.shots) ? h.shots : [];
  const i = list.findIndex(x => x?.id === shotId), s = list[i], next = list[i + 1];
  if (!s) return '';
  if (Number(s.penalty) > 0) return 'penalty';
  if (next?.drop) return 'drop';
  const end = shotFinish(s, next, puttStartForDistance(Number(hole), h?.puttStart));
  if (!isClubShotEligible(h,i)) return 'review';
  if (s.approx || s.reviewDistance || (next?.approx && samePt(end, next.pos))) return 'estimated';
  if (!end) return h?.pickedUp && !next ? 'pickedUp' : 'noFinish';
  if (s.lie === 'green') return 'green';
  if (patterns.some(p => (p.shortPoints || []).some(x => x.roundId === entry.id && x.id === shotId))) return 'short';
  return '';
}
// The note's shots, each with its status, in the order they were saved. Without the shot list: clubs only, status null.
function addedShots(note, entries, patterns) {
  const entry = (entries || []).find(e => e.id === note.id) || null;
  return note.shots ? note.shots.map(x => ({club: x.club, status: addedShotStatus(entry, x.hole, x.shotId, patterns)}))
    : note.clubs.map(club => ({club, status: null}));
}
function clubsNoteHtml(note, entries, added) {
  const entry = (entries || []).find(e => e.id === note.id), left = entry ? clubless(entry) : 0;
  // One line per club and outcome: "7 iron recorded · counted in your distances",
  // "7 iron recorded · not counted in your distances (penalty shot)"; with no shot list, just "7 iron recorded".
  const groups = new Map();
  for (const a of added) {
    const k = a.club + '\u0000' + a.status;
    if (!groups.has(k)) groups.set(k, {club: a.club, status: a.status, n: 0});
    groups.get(k).n++;
  }
  const line = g => clubText(g.club) + ' recorded' + (g.n > 1 ? ' on ' + g.n + ' shots' : '') +
    (g.status === null ? '' : g.status === 'counted' ? ' · counted in your distances'
      : ' · not counted in your distances' + (LEFT_OUT[g.status] ? ' (' + LEFT_OUT[g.status][g.n > 1 ? 1 : 0] + ')' : ''));
  const when = dateOf(entry?.finishedAt || note.at);
  const head = when ? 'Updated from ' + when : 'Updated';
  return '<section class="bg-note" role="status"><span class="bg-note-tick" aria-hidden="true">' + icon('check') + '</span><div class="bg-note-words">' +
    (groups.size ? '<b>' + esc(head + ':') + '</b><ul class="bg-note-list">' + [...groups.values()].map(g => '<li>' + esc(line(g)) + '</li>').join('') + '</ul>'
      : '<b>' + esc(head + ': No clubs were added.') + '</b>') +
    (left ? '<p>' + (left === 1 ? '1 shot is still without a club. It stays out of your distances.' : left + ' shots are still without a club. They stay out of your distances.') +
      ' <button type="button" class="link bg-note-add" data-go="round/' + esc(note.id) + '/clubs">' + (left === 1 ? 'Add it' : 'Add them') + '</button></p>' : '') + '</div></section>';
}
// Without a note: the latest finished round with shots that have no club, one quiet row (an entry point to "Add your clubs").
function clublessRow(entries) {
  const e = (entries || []).filter(x => x.finishedAt && x.source === 'course' && clubless(x)).sort((a, b) => new Date(b.finishedAt) - new Date(a.finishedAt))[0];
  if (!e) return '';
  const n = clubless(e);
  return '<button type="button" class="bg-clubless" data-go="round/' + esc(e.id) + '/clubs"><span><b>' + plural(n, 'shot') + ' from ' + esc(dateOf(e.finishedAt)) + (n === 1 ? ' has' : ' have') + ' no club</b>' +
    '<small>Add your clubs, and they count in your distances</small></span>' + icon('chevron') + '</button>';
}

// J7-3: each club's measured total (the middle of its course shots, once there are 3) and its carry, named by where the
// carry comes from: you typed it, TrackMan, or the typical bag. Bag order, never sorted by distance.
function distancesBody(ctx, carryClubs, putters, info) {
  const {unit, tracked, patterns = []} = ctx, u = v => yardsIn(v, unit);
  const sample = info.sample && !carryClubs.some(c => Number.isFinite(c.carryYd));
  const sampleCarry = new Map((sample ? ctx.carries || [] : []).map(c => [c.name, c.carryYd]));
  const pat = new Map(patterns.map(p => [p.name, p]));
  const note = ctx.view === 'clubs' ? takeClubsNote() : null;
  // 42.0.2 (fix 4): the "+N shots" badge counts only the added shots that are now in the club's distances.
  const added = note ? addedShots(note, ctx.entries, ctx.patterns) : [];
  const gained = new Map(); for (const a of added) if (a.status === 'counted') gained.set(a.club, (gained.get(a.club) || 0) + 1);
  const rows = bagOrder(carryClubs).map(c => {
    const p = pat.get(c.name), n = p?.eligibleCount ?? tracked?.get(c.name)?.length ?? 0;
    const total = n >= 3 && Number.isFinite(p?.courseMedian) ? p.courseMedian : null;
    const carry = Number.isFinite(c.carryYd) ? c.carryYd : sampleCarry.get(c.name) ?? null;
    const src = Number.isFinite(c.carryYd) ? SOURCE_WORDS[c.source] || '' : carry != null ? 'typical' : '';
    return {c, n, total, carry, src};
  });
  const shown = rows.filter(r => r.total != null || r.carry != null), empty = rows.filter(r => r.total == null && r.carry == null);
  const max = Math.max(1, ...shown.map(r => Math.max(r.total ?? 0, r.carry ?? 0)));
  const pct = v => Math.max(0, Math.min(100, 100 * v / max)).toFixed(1);
  const shots = rows.reduce((t, r) => t + r.n, 0);
  // J7-3 "Biggest gap in the irons". 42.0.1 (review, fix 6): worked out on CARRY for every club, never a measured total for
  // one club against a carry for the next, and between the same neighbours the comparison behind "See" shows (Gaps between
  // clubs, Carry gaps: every club with a carry, longest first, in the bag's own order where two are level). The widest step
  // between two hybrids or irons; wedges are left out, their shots are mostly part swings. The words say "carry".
  const rowOf = new Map(rows.map(r => [r.c, r]));
  const byCarry = carryClubs.map(c => rowOf.get(c)).filter(r => r && r.carry != null).sort((a, b) => b.carry - a.carry);
  const ironish = r => ['Hybrids', 'Irons'].includes(r.c.group);
  const gap = byCarry.slice(1).map((to, i) => ({from: byCarry[i], to, step: u(byCarry[i].carry) - u(to.carry)}))
    .filter(g => ironish(g.from) && ironish(g.to)).sort((a, b) => b.step - a.step)[0];
  const row = r => {
    const plus = gained.get(r.c.name);
    const detail = r.n ? plural(r.n, 'shot') : 'No shots';
    const source = r.src === 'you typed' ? 'Saved' : r.src === 'typical' ? 'Sample' : r.src;
    const value = v => v == null ? '—' : u(v) + ' ' + unit;
    return '<button type="button" class="bg-row bg-measure" data-club="' + esc(r.c.id) + '">' +
      '<span class="bg-name"><b>' + esc(longName(r.c)) + '</b><small>' + detail + '</small></span>' +
      '<span class="bg-stat bg-finish"><b>' + value(r.total) + '</b><small>Total</small></span>' +
      '<span class="bg-stat"><b>' + value(r.carry) + '</b><small>Carry</small></span>' +
      '<span class="bg-bars" aria-hidden="true">' + (r.total != null ? '<i class="bg-total" style="width:' + pct(r.total) + '%"></i>' : '') + (r.carry != null ? '<i class="bg-carry" style="width:' + pct(r.carry) + '%"></i>' : '') +
        (plus ? '<em class="bg-plus">+' + plural(plus, 'shot') + '</em>' : '') + '</span>' +
      (source ? '<small class="bg-source">' + esc(source) + ' carry</small>' : '') + '</button>';
  };
  const draft = ctx.pendingCarries;
  const actions = '<div class="bg-tools"><button type="button" data-go="bag/edit">' + icon('edit') + (draft ? 'Review edits' : 'Edit carries') + '</button>' +
    '<button type="button" data-go="bag/gapping">'+icon('stats')+'Gapping</button></div>';
  return (note ? clubsNoteHtml(note, ctx.entries, added) : clublessRow(ctx.entries)) +
    (draft ? '<p class="bg-foot" role="status">' + draft + (draft===1?' unsaved carry':' unsaved carries') + ' in this tab. The list shows saved values.</p>' : '') +
    actions +
    (sample ? '<p class="bg-sample">These are sample carries. Add your own distances or track shots.</p>' : '') +
    (gap && gap.step >= 1 ? '<div class="bg-gap"><span><b>Largest iron or hybrid carry gap</b><br>' + esc(longName(gap.from.c)) + ' to ' + esc(longName(gap.to.c).replace(/^./, ch => ch.toLowerCase())) + '</span><strong>' + gap.step + ' ' + unit + '</strong></div>' : '') +
    (shown.length ? '<p class="bg-readout"><b>Total</b> includes roll and shows the median of at least 3 full shots. <b>Carry</b> is the distance to first landing.</p>' +
      '<div class="bg-list">' + shown.map(row).join('') + '</div>' : '<div class="card empty"><b>Start with one carry</b><p class="muted">Choose a club and enter how far it flies before it bounces. You can also track shots during a round.</p></div>') +
    (empty.length || putters.length ? '<div class="bg-more">' + empty.map(r => '<button type="button" class="bg-more-row" data-edit="' + esc(r.c.id) + '"><b>' + esc(longName(r.c)) + '</b><span>Add a carry</span></button>').join('') +
      putters.map(c => '<button type="button" class="bg-more-row" data-go="bag/accuracy/' + esc(encodeURIComponent(c.name)) + '"><b>' + esc(longName(c)) + '</b><span>Putting</span></button>').join('') + '</div>' : '') +
    '<p class="bg-foot">' + (shots ? 'From ' + plural(shots, 'tracked shot') + ' on the course, on this phone. ' : 'No tracked shots yet. ') + '</p>';
}

// One golfer, one tab. A saved change supersedes an older draft for that club.
const draftCache = new WeakMap(), draftKey = 'roscommon.carry-drafts.v1';
function carryDrafts({bag,session,unit},carry) {
  let edits = draftCache.get(bag);
  if (!edits) {
    edits = new Map();
    try {
      const rows = JSON.parse(session?.getItem(draftKey)||'[]');
      if (Array.isArray(rows)) for (const r of rows) {
        if(typeof r?.id==='string' && typeof r.text==='string' && (r.text==='' || Number.isFinite(Number(r.text))) && ['m','yd'].includes(r.unit)) edits.set(r.id,r);
      }
    } catch {}
    draftCache.set(bag, edits);
  }
  function persist(){
    try {
      if(edits.size) session?.setItem(draftKey, JSON.stringify([...edits.values()]));
      else session?.removeItem(draftKey);
    } catch {} // In-memory drafts survive navigation if session storage is disabled.
  }
  const matches = (c,r) => c && c.enabled!==false && c.group!=='Putters' && c.carryYd===r.base && c.name===r.name;
  const previous = edits.size;
  for(const [id,r] of edits) if(!matches(carry.find(c=>c.id===id),r)) edits.delete(id);
  if(previous!==edits.size) persist();
  const yards = r => r.text==='' ? null : Number(r.text)/(r.unit==='m' ? .9144 : 1);
  function text(id){
    const r=edits.get(id);
    return !r || r.unit===unit || !r.text ? r?.text : String(Math.round(yards(r)*(unit==='m' ? .9144 : 1)*100)/100);
  }
  function record(input){
    const id=input.dataset.carryId,c=carry.find(c=>c.id===id);
    if (!c || input.validity.badInput) return;
    if(input.value===input.dataset.initial) edits.delete(id);
    else edits.set(id,{id,name:c.name,base:c.carryYd,unit,text:input.value});
  }
  return {edits,persist,record,yards,text,matches};
}

function carryImpact(pattern, yards, unit) {
  if(!pattern || (yards!=null && (!Number.isFinite(yards)||yards<=0||yards>500)))return '';
  const old=pattern.points.map(x=>x.total);
  const next=old.concat((pattern.shortPoints||[]).map(x=>x.total)).filter(v=>!yards||v>=yards*.7);
  if(old.length===next.length)return '';
  const show=a=>a.length>=3 ? yardsIn(median(a),unit)+' '+unit : '—';
  return 'Full shots '+old.length+' → '+next.length+'. '+(show(old)!==show(next)?'Median total '+show(old)+' → '+show(next)+'. ':'')+
    (yards?'Full shots must travel at least 70% of carry.':'Removing carry removes the 70% cutoff.')+' Recorded shots stay unchanged.';
}

export function renderBag(root, ctx) {
  const {bag, unit, view = 'clubs', tracked, go, onChange} = ctx;
  const again = () => renderBag(root, {...ctx,...ctx.refreshProfile?.()});
  root.dataset.page = 'bag';
  const clubs = bag.clubs().filter(c => c.enabled !== false), carry = clubs.filter(c => c.group !== 'Putters'), known = carry.filter(c => c.carryYd !== null), putters = clubs.filter(c => c.group === 'Putters');
  const draft = carryDrafts(ctx,carry);
  const info = bag.seedState(), offer = seed && !info.loaded && (!info.dismissed || view === 'edit');
  const u = v => yardsIn(v, unit);
  const head = view === 'gapping'
    ? '<div class="sub-bar"><button type="button" class="back dark" data-go="bag" aria-label="Back to Your bag">' + icon('left') + 'Your bag</button><b>Gaps between clubs</b></div>'
    : bagTabsHtml('distances');
  let body;
  if (view === 'gapping') {
    const mode = ctx.gapMode === 'playing' ? 'playing' : 'carry';
    const sampleNotice = info.sample && !known.length
      ? '<section class="card pg-sample-banner"><div><b>Sample bag distances</b><p class="muted small">Showing example carries until you enter your own clubs.</p></div><button type="button" class="btn btn-line" data-go="bag/edit">Edit carries</button></section>'
      : '';
    body = gapModeToggle(mode, {locked:ctx.competitionLocked}) + sampleNotice + gapLadder(ctx.patterns, {mode, unit, bag:true,locked:ctx.competitionLocked});
    if (!ctx.competitionLocked && mode === 'carry' && known.length) body += '<details class="card pg-carry-detail"><summary>Carry ranges and gap alerts</summary>' +
      gapping(known, tracked, unit) + '</details>';
  }
  else if (view === 'clubs') {
    body = distancesBody({...ctx,pendingCarries:draft.edits.size}, carry, putters, info);
  }
  else {
    const tag = c => { const t = trustTag(c, tracked); return t ? '<span class="tag tag-' + t.kind + '">' + esc(t.text) + '</span>' : ''; };
    const maxCarry = yardsIn(500, unit);
    const orderedCarry = bagOrder(carry);
    const row = c => {
      const val = c.carryYd != null ? u(c.carryYd) : '';
      return '<div class="club-row quick-carries-row">' +
        '<button type="button" class="club-name" data-edit="' + esc(c.id) + '" aria-label="Edit ' + esc(longName(c)) + ' details"><b>' + esc(longName(c)) + '</b>' + tag(c) + '</button>' +
        '<input type="number" inputmode="decimal" step="any" min="1" max="' + maxCarry + '" class="quick-carry-input" data-carry-id="' + esc(c.id) + '" data-initial="' + val + '" value="' + esc(draft.text(c.id) ?? val) + '" placeholder="—" aria-label="' + esc(longName(c)) + ' carry in ' + (unit === 'm' ? 'metres' : 'yards') + '">' +
        '<span class="quick-carries-unit">' + esc(unit) + '</span>' +
        (c.source === 'typed' && c.seedCarryYd !== null ? '<button type="button" class="link back-seed" data-reset="' + esc(c.id) + '">TrackMan ' + u(c.seedCarryYd) + '</button>' : '') +
        '</div><div class="bg-impact" role="status" hidden></div>';
    };
    const presetCards = Object.entries(BAG_PRESETS).map(([key, p]) =>
      '<button type="button" class="bag-preset-btn" data-preset="' + key + '"><b>' + p.label + '</b><small>Driver ' + u(p.drYd) + ' · 7i ' + u(p.i7Yd) + ' ' + unit + '</small></button>'
    ).join('');
    body = '<p class="eyebrow">Set up once · ' + plural(carry.length, 'club') + (putters.length ? ' and a putter' : '') + '</p>' +
      '<div class="title-row"><h2 class="serif">Your bag</h2>' + (carry.length && known.length === carry.length ? '<span class="pill pill-done">' + icon('check') + ' Numbers in</span>' : '<span class="pill">' + known.length + ' of ' + carry.length + ' in</span>') + '</div>' +
      '<details class="card bag-quickfill"' + (!known.length && !draft.edits.size?' open':'') + '><summary>Use starter distances</summary><p class="muted small">Choose an example set to fill the list. Review the numbers before saving.</p><div class="bag-preset-grid">' + presetCards + '</div></details>' +
      '<p class="muted small">Enter the distance to first landing in ' + (unit === 'm' ? 'metres' : 'yards') + '. Tap a club name to edit its details.</p>' +
      '<div class="bg-pending" hidden><span role="status"></span> <button type="submit" form="quickCarriesForm" class="link">Save carries</button><button type="button" class="link" data-discard>Discard edits</button></div>' +
      '<form id="quickCarriesForm" class="card club-list">' + orderedCarry.map(row).join('') + putters.map(c => '<div class="club-row"><button type="button" class="club-name" data-edit="' + esc(c.id) + '"><b>' + esc(longName(c)) + '</b></button><span class="muted club-none">No distance needed</span></div>').join('') +
      '<p class="form-error" id="quickCarriesError" role="alert"></p>' +
      '<div class="quick-carries-actions"><button type="button" class="btn btn-line" data-add>' + icon('plus') + ' Add club</button><button type="submit" class="btn btn-main">Save carries</button></div></form>' +
      (offer ? '<details class="card offer bag-import-details"><summary>Import launch-monitor numbers (optional)</summary><p class="muted small">' + esc(seed.about?.golfer ? seed.about.golfer + '’s TrackMan file' : 'Shipped launch-monitor file') + ' · ' + plural(seed.clubs.filter(c => Number.isFinite(c.carryYd)).length, 'club') + ' · load only if they are yours.</p><div class="pair"><button type="button" class="btn btn-line" data-seed="load">' + (seed.about?.golfer ? 'Use TrackMan' : 'Load them') + '</button><button type="button" class="btn btn-line" data-seed="later">Hide</button></div></details>' : '');
  }
  const unsavedBanner = bag.hasUnsavedChanges
    ? '<section class="warn bag-unsaved" role="alert"><div><b>Bag changes not saved to this phone</b><p>Storage is full. Free space or download a backup in Profile so your edited carries are kept.</p></div></section>'
    : '';
  root.innerHTML = '<div class="page bag-page' + (view === 'edit' ? ' bag-edit' : view === 'clubs' ? ' bg-page' : '') + '">' + (view === 'edit' ? '<div class="sub-bar"><button type="button" class="back dark" data-go="bag" aria-label="Back to Bag">' + icon('left') + 'Bag</button><b>Edit carries</b></div>' : head) + unsavedBanner + body + '</div>';
  const quickForm = root.querySelector('#quickCarriesForm');
  function updateDraft(){
    const note=root.querySelector('.bg-pending'), n=draft.edits.size;
    note.hidden=!n;
    note.querySelector('span').textContent=n+(n===1?' unsaved carry':' unsaved carries')+' in this tab';
    for (const field of quickForm.querySelectorAll('[data-carry-id]')) {
      const d=draft.edits.get(field.dataset.carryId);
      field.classList.toggle('bg-dirty',!!d);
      const note=field.closest('.club-row').nextElementSibling;
      const impact=d?carryImpact(ctx.patterns?.find(x=>x.name===d.name),draft.yards(d),unit):'';
      note.hidden=!impact;note.textContent=impact;
    }
  }
  if (quickForm) {
    updateDraft();
    quickForm.oninput=e=>{draft.record(e.target); draft.persist(); updateDraft();};
    quickForm.onsubmit = e => {
      e.preventDefault();
      const err = root.querySelector('#quickCarriesError');
      err.textContent = '';
      const fresh = new Map(bag.clubs().map(c=>[c.id,c]));
      for (const d of draft.edits.values()) {
        if (!draft.matches(fresh.get(d.id),d)) {
          err.textContent = d.name + ' changed elsewhere. Reopen Edit carries to check the latest value.';
          return;
        }
      }
      for (const input of quickForm.querySelectorAll('[data-carry-id]')) {
        const val = input.value.trim();
        if (val === input.dataset.initial) continue;
        const club = fresh.get(input.dataset.carryId);
        if (!club) continue;
        const edited = draft.edits.get(club.id);
        const carryYd = draft.yards(edited && draft.text(club.id) === val ? edited : {text:val,unit});
        const res = bag.save({id: club.id, name: club.name, group: club.group, carryYd});
        if (!res.ok) { err.textContent = club.name + ': ' + res.error; input.focus(); return; }
        draft.edits.delete(club.id);
      }
      draft.persist();
      onChange?.();
      go('bag');
    };
  }
  root.onclick = e => {
    const b = e.target.closest('button'); if (!b || !root.contains(b)) return;
    const changed = () => { onChange?.(); again(); };
    if (b.dataset.bagTab) { if (b.dataset.bagTab !== 'bag') clubsNote = null; go(b.dataset.bagTab); }
    else if (b.dataset.view) go(b.dataset.view === 'clubs' ? 'bag' : 'bag/' + b.dataset.view);
    else if (b.dataset.gapMode && b.dataset.gapMode !== ctx.gapMode) {
      go(b.dataset.gapMode === 'playing' ? 'bag/gapping/playing' : 'bag/gapping', {replace:true});
      root.querySelector('[data-gap-mode][aria-pressed=true]')?.focus({preventScroll:true});
    }
    else if (b.dataset.go) go(b.dataset.go);
    else if (b.dataset.barClub) { selectedBagBarId = b.dataset.barClub; again(); }
    else if (b.dataset.club) go('bag/club/' + b.dataset.club);
    else if (b.dataset.nudge) { const [id, d] = b.dataset.nudge.split(':'); if (bag.nudge(id, Number(d))) { changed(); root.querySelector('[data-nudge="' + id + ':' + d + '"]')?.focus({preventScroll: true}); } }
    else if (b.hasAttribute('data-discard')) {
      if (confirm('Discard all unsaved carry edits in this tab?')) {draft.edits.clear();draft.persist();again();}
    }
    else if (b.dataset.reset) { const original = seed?.clubs.find(r => bag.find(r.name)?.id === b.dataset.reset); if (original && bag.resetToSeed(b.dataset.reset, original)) {draft.edits.delete(b.dataset.reset);draft.persist();changed();} }
    else if (b.dataset.seed === 'later') { bag.dismissSeed(); again(); }
    else if (b.dataset.seed === 'load') {
      if (draft.edits.size && !confirm('Importing launch-monitor numbers may replace unsaved carry edits. Continue?')) return;
      loadSeed(bag, changed);
    }
    else if (b.dataset.preset && BAG_PRESETS[b.dataset.preset]) {
      if ((draft.edits.size || known.length) && !confirm('Replace the numbers in this form with starter distances? Your saved bag stays unchanged until you save.')) return;
      const preset = BAG_PRESETS[b.dataset.preset];
      for (const btn of root.querySelectorAll('[data-preset]')) btn.setAttribute('aria-pressed', String(btn === b));
      for (const input of root.querySelectorAll('[data-carry-id]')) {
        const club = bag.clubs().find(c => c.id === input.dataset.carryId);
        if (!club) continue;
        input.value = String(u(presetCarryFor(club, preset)));
        draft.record(input);
      }
      draft.persist(); updateDraft();
      const err = root.querySelector('#quickCarriesError');
      if (err) err.textContent = '';
    }
    else if (b.dataset.edit) {
      const id=b.dataset.edit,club=bag.clubs().find(c=>c.id===id);
      if(!club) return;
      const pending=draft.edits.get(id);
      // A sheet save commits this club only. Cancel leaves every draft intact.
      const current=pending ? {...club,carryYd:draft.yards(pending)} : club;
      editClub(bag,current,unit,()=>{draft.edits.delete(id);draft.persist();changed();},draft.text(id),ctx.patterns?.find(x=>x.name===club.name));
    }
    else if (b.hasAttribute('data-add')) editClub(bag, null, unit, changed);
  };
}
// Typed numbers are never replaced without asking.
function loadSeed(bag, done) {
  const conflicts = bag.seedConflicts(seed);
  if (!conflicts.length) { bag.loadSeed(seed); done(); return; }
  openSheet({name: 'seed', scrim: true, label: 'Replace typed numbers?',
    html: '<h2 class="sheet-title">Replace ' + plural(conflicts.length, 'typed number') + '?</h2><p class="sheet-text">' + esc(conflicts.join(', ')) + (conflicts.length === 1 ? ' has a carry' : ' have carries') + ' you typed.</p><div class="stack"><button type="button" class="btn btn-main" data-act="yes">Replace with launch-monitor numbers</button><button type="button" class="btn btn-line" data-act="no">Not now</button></div>',
    onClick: (act, _b, s) => { s.close(); if (act === 'yes') { bag.loadSeed(seed, {replaceTyped: true}); done(); } }});
}
function editClub(bag, club, unit, done, draftValue, pattern) {
  const shown = draftValue ?? (club?.carryYd != null ? yardsIn(club.carryYd, unit) : '');
  const initialGroup = club?.group || 'Irons';
  const groupPills = BAG_GROUPS.map(g =>
    '<button type="button" role="radio" class="club-type-pill" data-group="' + esc(g) + '" aria-checked="' + (g === initialGroup) + '">' + esc(g) + '</button>'
  ).join('');
  const sheet = openSheet({name: 'club-edit', scrim: true, label: club ? 'Edit club' : 'Add club',
    html: '<div class="sheet-head edit-club-head"><h2 class="sheet-title">' + (club ? 'Edit club' : 'Add club') + '</h2>' +
      '<button type="button" class="edit-club-close" data-act="cancel" aria-label="Close">' + icon('close') + '</button></div>' +
      '<form class="form" id="clubForm"><label>Club name<input name="clubName" type="text" maxlength="40" required autocomplete="off" placeholder="e.g. 3 hybrid" value="' + esc(club?.name || '') + '"></label>' +
      '<div class="edit-club-group"><span class="edit-club-lbl">Type</span><input type="hidden" name="group" value="' + esc(initialGroup) + '">' +
      '<div class="club-type-pills" role="radiogroup" aria-label="Club type">' + groupPills + '</div></div>' +
      '<label data-carry>My carry (' + unit + ')<input name="carry" type="number" inputmode="decimal" step="any" min="1" max="' + yardsIn(500, unit) + '" placeholder="e.g. ' + (unit === 'm' ? '145' : '160') + '" value="' + shown + '"></label>' +
      '<p class="form-error" role="alert"></p><div class="pair">' + (club ? '<button type="button" class="btn btn-line" data-act="remove">Remove club</button>' : '<button type="button" class="btn btn-line" data-act="cancel">Cancel</button>') + '<button type="submit" class="btn btn-main">Save club</button></div></form>',
    onClick: (act, b, s) => {
      if (act === 'cancel') s.close();
      else if (act === 'remove') { if (b.dataset.sure) { bag.remove(club.id); s.close(); done(); } else { b.dataset.sure = '1'; b.textContent = 'Confirm removal'; err.textContent = 'Past rounds keep this club.'; } }
    }});
  const f = sheet.body.querySelector('form'), err = f.querySelector('.form-error');
  const reflect = () => { const putter = f.elements.group.value === 'Putters'; f.querySelector('[data-carry]').hidden = putter; f.elements.carry.disabled = putter; };
  f.querySelector('.club-type-pills').onclick = e => {
    const pill = e.target.closest('[data-group]');
    if (!pill) return;
    f.elements.group.value = pill.dataset.group;
    for (const p of f.querySelectorAll('.club-type-pill')) p.setAttribute('aria-checked', String(p === pill));
    reflect();
  };
  const notice=document.createElement('div');
  notice.className='bg-impact';notice.setAttribute('role','status');
  f.querySelector('[data-carry]').append(notice);
  const preview=()=>{
    const val=f.elements.carry.value;
    notice.textContent=f.elements.clubName.value.trim()===club?.name?carryImpact(pattern,val?Number(val)/(unit==='m'?.9144:1):null,unit):'';
    notice.hidden=!notice.textContent;
  };
  f.addEventListener('input',preview);preview();
  reflect();
  f.onsubmit = e => {
    e.preventDefault();
    const value = f.elements.carry.value.trim(), same = club?.carryYd != null && String(shown) === value;
    const carryYd = f.elements.group.value === 'Putters' ? (club?.carryYd ?? null) : same ? club.carryYd : value === '' ? null : (unit === 'm' ? Number(value) / .9144 : Number(value));
    const result = bag.save({id: club?.id, name: f.elements.clubName.value, group: f.elements.group.value, carryYd});
    if (!result.ok) { err.textContent = result.error; return; }
    closeSheet(); done();
  };
}

// ---- Gapping: every club on one scale. A bar is where 8 in 10 land, short to long; the mark is the stock carry. ----
function gapping(known, tracked, unit) {
  if (!known.length) return '<div class="card empty"><b>No carries yet.</b><p class="muted">Add a carry to each club and the gaps show here.</p></div>';
  const clubs = known.slice().sort((a, b) => b.carryYd - a.carryYd), u = v => yardsIn(v, unit);
  const lo = Math.max(0, Math.floor((Math.min(...clubs.map(c => c.carry8in10?.[0] ?? c.carryYd)) - 12) / 50) * 50), hi = Math.ceil((Math.max(...clubs.map(c => c.carry8in10?.[1] ?? c.carryYd)) + 5) / 50) * 50;
  const pct = v => (100 * (v - lo) / (hi - lo)).toFixed(2);
  const ticks = []; for (let v = lo + 50; v <= hi; v += 50) ticks.push(v);
  // Call-outs: the biggest gap, and any three clubs inside 12 yards.
  const gaps = carryGaps(clubs).map(({from, to}) => ({from, to, yd: Math.round(from.carryYd - to.carryYd), shown: u(from.carryYd) - u(to.carryYd)})).filter(g => g.yd >= 17).sort((a, b) => b.yd - a.yd);
  let bunch = null;
  for (let i = 0; i < clubs.length - 2 && !bunch; i++) { let j = i; while (j + 1 < clubs.length && clubs[i].carryYd - clubs[j + 1].carryYd <= 12) j++; if (j - i >= 2) bunch = clubs.slice(i, j + 1); }
  const note = c => gaps[0]?.from === c ? '<span class="gap-note">Gap: ' + gaps[0].shown + ' ' + unit + ' to the ' + esc(longName(gaps[0].to)) + '</span>' : bunch?.[0] === c ? '<span class="gap-note">' + bunch.length + ' clubs bunched inside ' + u(12) + ' ' + unit + '</span>' : '';
  const rows = clubs.map(c => {
    const t = trustTag(c, tracked), range = c.carry8in10, n = tracked?.get(c.name)?.length || 0;
    const bar = range ? '<i class="gap-bar' + (c.spreadOwn === false ? ' borrowed' : '') + '" style="left:' + pct(range[0]) + '%;width:' + (pct(range[1]) - pct(range[0])).toFixed(2) + '%"></i>' : '';
    return '<div class="gap-row' + (bunch?.includes(c) ? ' bunched' : '') + '"><div class="gap-name"><b>' + esc(longName(c)) + '</b>' + (t ? '<span class="tag tag-' + t.kind + '">' + esc(t.text) + (n >= 10 ? ' · ' + n : c.shots ? ' · ' + c.shots : '') + '</span>' : '') + '</div>' +
      '<div class="gap-plot">' + ticks.map(v => '<i class="gap-tick" style="left:' + pct(v) + '%"></i>').join('') + bar + '<i class="gap-stock" style="left:' + pct(c.carryYd) + '%"></i>' + '</div><output>' + u(c.carryYd) + '</output>' + note(c) + '</div>';
  }).join('');
  const also = gaps.slice(1, 4).map(g => g.shown + ' ' + unit + ' ' + esc(longName(g.from)) + ' to ' + esc(longName(g.to)));
  return '<div class="card gap-card"><p class="gap-key"><span><i class="key-bar"></i> 8 in 10, short to long</span><span><i class="key-stock"></i> stock carry</span></p><p class="muted small">' + (clubs.some(c => c.source === 'trackman') ? 'Range shots at 25 °C. Expect less on a cold day.' : 'Typed numbers have no range of carries yet.') + '</p>' +
    '<div class="gap-scale"><span>' + (unit === 'm' ? 'metres' : 'yards') + ' of carry</span><div class="gap-plot">' + ticks.map(v => '<em style="left:' + pct(v) + '%">' + u(v) + '</em>').join('') + '</div><output></output></div>' + rows + '</div>' +
    (bunch ? '<p class="bunch-card"><i class="look-dot" aria-hidden="true"></i><span>' + esc(bunch.map(longName).slice(0, -1).join(', ') + ' and ' + longName(bunch.at(-1))) + ' carry within ' + (u(bunch[0].carryYd) - u(bunch.at(-1).carryYd)) + ' ' + unit + ' of each other.</span></p>' : '') +
    (also.length ? '<p class="muted small"><b>Also:</b> ' + also.join(', ') + '.</p>' : '') +
    '<p class="ladder-line"><span class="muted">Trust ladder</span> <b>My carry</b> › <b>TrackMan</b> › <b>Building</b> › <b>Trusted</b></p><p class="muted small">A dashed bar borrows its range from similar clubs. Building is 10 shots tracked on the course; Trusted is 30.</p>';
}

function clubGapSection(c, list, unit) {
  if (!Number.isFinite(c.carryYd)) return '';
  const u = v => yardsIn(v, unit);
  const neighbours = carryGaps(list).filter(({from, to}) => from.id === c.id || to.id === c.id);
  const rows = neighbours.map(({from, to}) => {
    const other = from.id === c.id ? to : from;
    const difference = u(other.carryYd) - u(c.carryYd);
    const label = Math.abs(difference) + ' ' + unit + (difference > 0 ? ' longer' : difference < 0 ? ' shorter' : '');
    return '<tr><th scope="row">' + esc(longName(other)) + '</th><td>' + u(other.carryYd) + ' ' + unit + '</td><td><b>' + label + '</b></td></tr>';
  });
  return '<section class="card"><div class="card-head"><h2>Carry gaps</h2><button type="button" class="link" data-go="bag/gapping">All clubs</button></div>' +
    (rows.length ? '<table class="yard-table"><thead><tr><th scope="col">Club</th><th scope="col">Carry</th><th scope="col">Gap</th></tr></thead><tbody>' + rows.join('') + '</tbody></table>'
      : '<p class="muted small">Add a carry for another club to see the gap here.</p>') + '</section>';
}

// ---- One club: its number, where its shots land, and how far it is from a number earned on the course. ----
export function renderClub(root, ctx) {
  const {bag, unit, id, tracked, go, onChange} = ctx;
  const again = () => renderClub(root, {...ctx,...ctx.refreshProfile?.()});
  root.dataset.page = 'club';
  const list = bagOrder(bag.clubs().filter(c => c.enabled !== false && c.group !== 'Putters'));
  const i = list.findIndex(c => c.id === id), c = list[i];
  if (!c) { go('bag'); return; }
  const u = v => yardsIn(v, unit), course = tracked?.get(c.name) || [];
  const row = seed?.clubs.find(r => bag.find(r.name)?.id === c.id);
  const shots = (seed?.shots || []).filter(s => row && s?.club === row.name && (row.name !== 'Driver' || s.own) &&
    Number.isFinite(s.sideYd) && Number.isFinite(s.carryYd));
  const range = c.carry8in10, note = c.source === 'trackman' && row?.notes?.[0] && row.name === 'Driver' ? row.notes[0] : c.flag === 'to confirm' ? 'These shots come from a report in another name. Confirm they are yours.' : c.flag === 'few shots' ? 'Too few shots for its own range. The bar borrows from similar clubs.' : c.flag === 'part swings' ? 'These look like part swings. The stock number is soft.' : '';
  let plot = '<p class="muted">No landing-area estimate for this club yet.</p>';
  if (Number.isFinite(c.carryYd) && range && range[1] > range[0] && c.side8in10 > 0) {
    const oval = row?.name === 'Driver' && c.source === 'trackman' && seed?.driverOval8in10 ? {side: seed.driverOval8in10.sideEachWayYd, lo: seed.driverOval8in10.carryFromToYd[0], hi: seed.driverOval8in10.carryFromToYd[1]} : {side: c.side8in10 * 1.4, lo: c.carryYd - (range[1] - range[0]) / 2 * 1.4, hi: c.carryYd + (range[1] - range[0]) / 2 * 1.4};
    const W = 330, H = 236, half = Math.max(oval.side * 1.45, ...shots.map(s => Math.abs(s.sideYd) * 1.05)), top = Math.max(oval.hi + 8, ...shots.map(s => s.carryYd + 4)), bottom = Math.min(oval.lo - 14, ...shots.map(s => s.carryYd - 6));
    const x = side => W / 2 + side / half * (W / 2 - 14), y = carry => 18 + (top - carry) / (top - bottom) * (H - 58), mid = (oval.lo + oval.hi) / 2;
    const depthRadius = (oval.hi - oval.lo) / 2;
    const inside = shots.filter(s => Math.hypot(s.sideYd / oval.side, (s.carryYd - mid) / depthRadius) <= 1).length;
    let observed = 'No recorded range shots to plot.';
    if (shots.length === 1) observed = 'The one recorded range shot landed ' + (inside ? 'inside' : 'outside') + ' the oval.';
    if (shots.length > 1) observed = inside + ' of ' + shots.length + ' plotted range shots landed inside the oval.';
    plot = '<svg class="land" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Estimated landing area for ' + esc(longName(c)) + '"><rect width="' + W + '" height="' + H + '" rx="12" fill="#a5cd7f"/>' +
      '<line x1="' + x(0) + '" y1="10" x2="' + x(0) + '" y2="' + (H - 28) + '" stroke="#0f2d23" stroke-width="1.5" stroke-dasharray="3 4"/><line x1="8" y1="' + y(c.carryYd) + '" x2="' + (W - 8) + '" y2="' + y(c.carryYd) + '" stroke="#0f2d23" stroke-dasharray="2 5" opacity=".6"/>' +
      '<ellipse cx="' + x(0) + '" cy="' + y(mid) + '" rx="' + (x(oval.side) - x(0)) + '" ry="' + (y(oval.lo) - y(mid)) + '" fill="#fffdf6" fill-opacity=".55" stroke="#0f2d23" stroke-width="2"/>' +
      shots.map(s => '<circle cx="' + x(s.sideYd) + '" cy="' + y(s.carryYd) + '" r="3.6" fill="#0f3d82" stroke="#fff" stroke-width="1"/>').join('') +
      '<g class="land-labels" fill="#0f2d23" font-family="Hanken Grotesk, system-ui, sans-serif" font-size="16" font-weight="600"><text x="10" y="' + (y(oval.hi) + 4) + '">' + u(oval.hi) + ' long</text><text x="10" y="' + (y(c.carryYd) - 5) + '">' + u(c.carryYd) + ' stock</text><text x="10" y="' + (y(oval.lo) + 4) + '">' + u(oval.lo) + ' short</text>' +
      '<text x="' + x(-oval.side) + '" y="' + (H - 8) + '" text-anchor="middle">' + u(oval.side) + ' left</text><text x="' + x(0) + '" y="' + (H - 8) + '" text-anchor="middle">aim line</text><text x="' + x(oval.side) + '" y="' + (H - 8) + '" text-anchor="middle">' + u(oval.side) + ' right</text></g></svg>' +
      '<p class="muted small">The oval shows the estimated landing area, from ' + u(oval.lo) + ' to ' + u(oval.hi) + ' ' + unit + ' of carry.' + (shots.length ? ' Each dot is a recorded range shot.' : '') + '</p><p><b>' + observed + '</b></p>' +
      '<p class="note-chip"><b>Left or right lean not known yet.</b> Centred on your aim line.</p>';
  }
  // J11-4: the club's number, where it comes from, and how far it can be trusted (the rule written out). D22: no
  // "use my own number" and no "leave it out of the caddie" (new caddie inputs); the page explains its number instead.
  const n = course.length, p = (ctx.patterns || []).find(x => x.name === c.name);
  const total = n >= 3 ? (Number.isFinite(p?.courseMedian) ? p.courseMedian : median(course)) : null;
  const sample = bag.seedState?.().sample && !Number.isFinite(c.carryYd);
  const carry = Number.isFinite(c.carryYd) ? c.carryYd : sample ? (ctx.carries || []).find(x => x.name === c.name)?.carryYd ?? null : null;
  const carrySrc = Number.isFinite(c.carryYd) ? ({trackman: 'TrackMan', typed: 'you typed'})[c.source] || '' : carry != null ? 'typical' : '';
  const estimate=!ctx.competitionLocked&&Number.isFinite(p?.playingTotal)&&p.eligibleCount ? p.playingTotal : null;
  const measured=total!=null;
  const includeRange=p?.distanceRange?.length===2;
  const carryLabel=sample?'Sample carry':'Saved carry';
  const display=v=>Number.isFinite(v)?u(v)+' '+unit:'—';
  const diff=!sample&&carry!=null&&((measured&&carry>total*1.1)||(estimate!=null&&carry>estimate));
  const last=course.slice(-10);
  const marker=v=>Math.max(3,Math.min(97,3+94*(v-low)/(high-low||1)));
  const low=Math.min(total,...last)-1, high=Math.max(total,...last)+1;
  const distribution=measured?'<div class="bc-trend"><div class="bc-between"><b>Last '+last.length+' finishes</b><span>'+display(Math.min(...last))+' – '+display(Math.max(...last))+'</span></div>'+
    '<div class="cl-strip" aria-hidden="true"><i class="cl-line"></i>'+last.map(v=>'<i class="cl-dot" style="left:'+marker(v)+'%"></i>').join('')+'<i class="cl-usual" style="left:'+marker(total)+'%"></i></div></div>':'';
  const source=sample?'Example distance':carrySrc==='TrackMan'?'TrackMan':carry!=null?'Entered in Bag':'Add a carry';
  const stats='<section class="bc-profile">'+
    '<div class="bc-between"><b>Median total</b><span>'+plural(n,'full swing')+'</span></div>'+
    (measured?'<div class="bc-between bc-number"><strong>'+u(total)+' <small>'+unit+'</small></strong>'+
       (includeRange?'<div>Middle 80%<b>'+u(p.distanceRange[0])+'–'+display(p.distanceRange[1])+'</b></div>':'<div>'+plural(10-n,'more shot')+' for a total range</div>')+'</div>':
       '<p>Confirm '+plural(3-n,'more full swing')+' to see your measured total.</p>')+
    '<div class="bc-values"><div>'+carryLabel+'<strong>'+display(carry)+'</strong><span>'+source+'</span></div>'+
    (estimate!=null?'<div>Caddie estimate<strong>'+display(estimate)+'</strong><span>Playing total</span></div>':'')+'</div>'+
    (diff?'<p class="bc-check">Saved carry is higher than the '+(estimate!=null&&carry>estimate?'Caddie estimate':'recorded median')+'. Course shots may reflect different conditions. Check the carry and units.</p>':'')+
    '<details><summary>How these distances work</summary><p>Total includes roll. The median uses full swings with a confirmed club and no penalty or drop. Carry ends at first landing. Changing carry updates the 70% cutoff for full shots, so past counts and medians can change.</p>'+
    (estimate!=null?'<p>The Caddie '+(p.courseWeight<1?'blends your measured total with the reference total. Course shots currently account for '+Math.round(p.courseWeight*100)+'%.':'uses your course median.')+'</p>':'')+
    '<p>The middle 80% appears at 10 shots. At 30 shots the sample is more reliable.</p></details></section>';
  root.innerHTML = '<div class="page club-page cl-page"><div class="sub-bar"><button type="button" class="back dark" data-go="bag" aria-label="Back to Your bag">' + icon('left') + 'Bag</button><b>' + esc(longName(c)) + '</b>' +
    '<span class="pager"><button type="button" class="sq" data-go="' + (list[i - 1] ? 'bag/club/' + esc(list[i - 1].id) : '') + '" ' + (list[i - 1] ? '' : 'disabled') + ' aria-label="Previous club">' + icon('up') + '</button><button type="button" class="sq" data-go="' + (list[i + 1] ? 'bag/club/' + esc(list[i + 1].id) : '') + '" ' + (list[i + 1] ? '' : 'disabled') + ' aria-label="Next club">' + icon('down') + '</button></span></div>' +
    '<div class="page-body cl-body">'+stats+
      (n?'<button type="button" class="btn btn-gold bc-action" data-go="bag/accuracy/'+esc(encodeURIComponent(c.name))+'">Pattern &amp; consistency '+icon('arrowRight')+'</button>':'')+
      '<div class="pair"><button type="button" class="btn btn-line" data-edit>Edit club</button>' + (c.source === 'typed' && c.seedCarryYd !== null ? '<button type="button" class="btn btn-line" data-reset>Back to TrackMan ' + display(c.seedCarryYd) + '</button>' : '') + '</div>'+
      distribution+clubGapSection(c,list,unit)+
      (note?'<p class="note-chip">'+esc(note)+'</p>':'')+
      (!ctx.competitionLocked && plot.startsWith('<svg')?'<details class="bc-extra"><summary>Range estimate and launch data</summary>'+plot+'</details>':'')+
      '</div></div>';
  root.onclick = e => {
    const b = e.target.closest('button'); if (!b || !root.contains(b) || b.disabled) return;
    if (b.dataset.go) go(b.dataset.go);
    else if (b.hasAttribute('data-edit')) editClub(bag, c, unit, () => { onChange?.(); again(); }, undefined, p);
    else if (b.hasAttribute('data-reset') && row && bag.resetToSeed(c.id, row)) { onChange?.(); again(); }
  };
}

// The plain card a golfer may read in a round that counts: numbers from before the round, nothing worked out.
export function yardagesHtml(rows, {frozen, unit}) {
  const u = v => yardsIn(v, unit) ?? '—';
  return '<div class="sheet-head"><div><h2 class="sheet-title sans">Your yardages</h2><p class="muted small">' + (frozen ? 'Fixed at the start · range shots at 25 °C' : 'From your bag · range shots at 25 °C') + '</p></div><button type="button" class="btn btn-line" data-act="close">Close</button></div>' +
    (rows.length ? '<table class="yard-table"><thead><tr><th>Club</th><th>Stock carry</th><th>Carry + roll</th></tr></thead><tbody>' + rows.map(r => '<tr><th>' + esc(longName(r)) + '</th><td><b>' + u(r.carryYd) + '</b></td><td>' + u(r.totalSoftYd) + '</td></tr>').join('') + '</tbody></table>' : '<p class="muted">No carries in your bag yet.</p>') +
    (frozen ? '<p class="note-chip">' + icon('lock') + '<span><b>Numbers from before this round.</b> Advice is off (Rule 4.3).</span></p>' : '');
}

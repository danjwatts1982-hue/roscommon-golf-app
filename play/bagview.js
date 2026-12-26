// The Bag pages: the list of clubs, the gapping chart, one club's pattern, and the plain yardage card.
import {esc, icon, openSheet, closeSheet, yardsIn, plural, toast} from './ui.js?v=ux-r451317r1';
import {quickEntry} from './bag-journey.js?v=ux-r451317r1';
import {previewCarry} from './iron-pattern-data.js?v=ux-r451317r1';
import {renderEvidence,reviewPrompt,learningLabel} from './evidence16.js?v=ux-r451317r1';
import {loadSeedFile, BAG_GROUPS, carryGaps, sampleBagCarries, byRank} from './bag.js?v=ux-r451317r1';
import {gapModeToggle, gapLadder} from './playing-gaps.js?v=ux-r451317r1';
import {clubText} from './fix-sheet.js?v=ux-r451317r1';
import {estimatedTee, isClubShotEligible, shotFinish, puttStartForDistance} from './round.js?v=ux-r451317r1';

const SOURCE = {trackman: 'TrackMan', typed: 'My carry'};
const GROUP_RANK = Object.fromEntries(BAG_GROUPS.map((g, i) => [g, i]));
function bagOrder(list) {
  const idx = new Map(list.map((c, i) => [c.id, i]));
  return list.slice().sort((a, b) => {
    const ga = GROUP_RANK[a.group] ?? 99, gb = GROUP_RANK[b.group] ?? 99;
    if (ga !== gb) return ga - gb;
    if (byRank(a)!==byRank(b)) return byRank(a)-byRank(b);
    return (idx.get(a.id) ?? 0) - (idx.get(b.id) ?? 0);
  });
}
// The name on the list: the club spelled out, as the storyboard asks ("7 iron", "Pitching wedge", "3 wood").
const longName = c => (c.label || clubText(c.name)).replace(/^(\d+) degree wedge$/i, '$1° wedge');
const median = v => { const s = v.slice().sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
// One tag a club: how far its number can be trusted. Course shots, once there are enough, outrank the range.
export function trustTag(c, tracked, patterns) {
  const pattern = patterns?.find(p => p.name === c.name);
  const n = pattern?.eligibleCount ?? tracked?.get(c.name)?.length ?? 0;
  if (pattern?.established) return {text: 'Established', kind: 'done'};
  if (n >= 10) return {text: 'Building', kind: 'plain'};
  if (c.flag) return {text: c.flag, kind: c.flag === 'to confirm' ? 'line' : 'dash'};
  return c.source ? {text: SOURCE[c.source], kind: 'plain'} : null;
}
let seed; // the shipped launch-monitor file, once fetched

export function bagSeed() { return seed || null; }
// Fetch the shipped numbers once at start, so a corrected row reaches a golfer who never opens the Bag.
export async function primeSeed() {
  seed = await loadSeedFile();
  return seed;
}

// ---- Release 3 (J7-3): the Bag's three tabs. Distances = #bag, Wind = #bag/wind (old #bag/distances), Accuracy = #bag/accuracy. ----
export const BAG_TABS = [['distances', 'Distances', 'bag'], ['wind', 'Wind', 'bag/distances'], ['accuracy', 'Accuracy', 'bag/accuracy']];
export function bagTabsHtml(current, edit = '', choose=false) {
  return '<header class="page-head bg-head"><h1 class="serif">My bag</h1>' + (edit ? '<button type="button" class="b58-edit" '+(choose?'data-choose':'data-go="bag/edit"')+'>' + esc(edit) + '</button>' : '') + '</header><div class="seg bg-tabs" role="group" aria-label="Bag view">' +
    BAG_TABS.map(([k, words, path]) => '<button type="button" data-bag-tab="' + path + '" aria-pressed="' + (k === current) + '">' + words + '</button>').join('') + '</div>';
}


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
  excluded:['left out of distance','left out of distance'],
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
  if (patterns.some(p => (p.points || []).some(x => !x.excluded && x.roundId === entry.id && x.id === shotId))) return 'counted';
  if (patterns.some(p => (p.points || []).some(x => x.excluded && x.roundId === entry.id && x.id === shotId))) return 'excluded';
  const h = entry.state?.holes?.[hole], list = Array.isArray(h?.shots) ? h.shots : [];
  const i = list.findIndex(x => x?.id === shotId), s = list[i], next = list[i + 1];
  if (!s) return '';
  if (Number(s.penalty) > 0) return 'penalty';
  if (next?.drop) return 'drop';
  if (estimatedTee(s)) return 'estimated';
  const end = shotFinish(s, next, puttStartForDistance(Number(hole), h?.puttStart));
  if (!isClubShotEligible(h,i)) return 'review';
  if (s.approx || s.reviewDistance || (next?.approx && samePt(end, next.pos))) return 'estimated';
  if (!end) return h?.pickedUp && !next ? 'pickedUp' : 'noFinish';
  if (s.lie === 'green') return 'green';
  if (patterns.some(p => (p.shortPoints || []).some(x => !x.excluded && x.roundId === entry.id && x.id === shotId))) return 'short';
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
  // 45.13.07: a whole round confirmed at once is one line, not a list of the bag.
  const counted = added.filter(a => a.status === 'counted').length, many = groups.size > 3;
  const when = dateOf(entry?.finishedAt || note.at);
  const head = when ? 'Updated from ' + when : 'Updated';
  return '<section class="bg-note" role="status"><span class="bg-note-tick" aria-hidden="true">' + icon('check') + '</span><div class="bg-note-words">' +
    (many ? '<b>' + esc(plural(added.length, 'club') + ' confirmed') + '</b><p>' + esc(counted === added.length ? 'All of them count in your distances.' : counted + ' of them count in your distances.') + '</p>'
      : groups.size ? '<b>' + esc(head + ':') + '</b><ul class="bg-note-list">' + [...groups.values()].map(g => '<li>' + esc(line(g)) + '</li>').join('') + '</ul>'
      : '<b>' + esc(head + ': No clubs were added.') + '</b>') +
    (left ? '<p>' + (left === 1 ? '1 shot is still without a club. It stays out of your distances.' : left + ' shots are still without a club. They stay out of your distances.') +
      ' <button type="button" class="link bg-note-add" data-go="round/' + esc(note.id) + '/clubs">' + (left === 1 ? 'Add it' : 'Add them') + '</button></p>' : '') + '</div></section>';
}
// Without a note: the latest finished round with shots that have no club, one quiet row (an entry point to "Add your clubs").
// 45.13.07: clubs the app suggested on the walk wait here too, until he confirms them.
const suggestedClubs = e => Object.values(e?.state?.holes || {}).reduce((t, h) => t + (Array.isArray(h?.shots) ? h.shots.filter(x => x?.club && x.clubSource === 'suggested').length : 0), 0);
function clublessRow(entries) {
  const c = (entries || []).filter(x => x.finishedAt && x.source === 'course' && suggestedClubs(x)).sort((a, b) => new Date(b.finishedAt) - new Date(a.finishedAt))[0];
  if (c) return '<button type="button" class="bg-clubless" data-go="round/' + esc(c.id) + '/clubs"><span><b>Check ' + plural(suggestedClubs(c), 'club') + ' from ' + esc(dateOf(c.finishedAt)) + '</b>' +
    '<small>They count in your distances once you confirm them</small></span>' + icon('chevron') + '</button>';
  const e = (entries || []).filter(x => x.finishedAt && x.source === 'course' && clubless(x)).sort((a, b) => new Date(b.finishedAt) - new Date(a.finishedAt))[0];
  if (!e) return '';
  const n = clubless(e);
  return '<button type="button" class="bg-clubless" data-go="round/' + esc(e.id) + '/clubs"><span><b>' + plural(n, 'shot') + ' from ' + esc(dateOf(e.finishedAt)) + (n === 1 ? ' has' : ' have') + ' no club</b>' +
    '<small>Add your clubs, and they count in your distances</small></span>' + icon('chevron') + '</button>';
}

// One visual selection per player. Inspecting a club is not a round or shot action.
const inspectedClub = new WeakMap();
function selectedClub(ctx, list){
  const previous = list.find(c=>c.id===inspectedClub.get(ctx.bag));
  const measured = list.filter(c=>c.group!=='Putters'&&Number.isFinite(c.carryYd));
  const prompt=!ctx.competitionLocked&&!ctx.roundActive&&list.find(c=>c.id===ctx.bagPrompt?.id);
  return previous || prompt || measured.find(c=>c.name==='7i') || measured[0] || list.find(c=>c.name==='7i') || list[0] || null;
}
function clubTileName(c) {
  if(c.name==='Driver')return 'D';
  if(c.name==='Putter')return 'P';
  if(c.name==='Utility iron')return 'UT';
  const standard=/^(\d+)\s*[- ]?\s*(wood|hybrid|iron)$/i.exec(c.name);
  return standard ? standard[1]+({wood:'W',hybrid:'H',iron:'i'})[standard[2].toLowerCase()] : c.name;
}
function clubFocus(ctx,c){
  const {unit,competitionLocked:locked}=ctx;
  const putter=c.group==='Putters',hasCarry=!putter&&Number.isFinite(c.carryYd);
  const pattern=ctx.patterns?.find(p=>p.name===c.name);
  const num=hasCarry?yardsIn(c.carryYd,unit):null;
  const measure=putter?'Putting':hasCarry?(c.source==='trackman'?'TrackMan carry':'Your carry'):'Carry';
  const yardage=hasCarry?num+' <small>'+unit+'</small>':putter?'No carry needed':'Not entered';
  const total=!locked&&pattern?.eligibleCount>=3&&Number.isFinite(pattern.courseMedian)?
    'Total '+yardsIn(pattern.courseMedian,unit)+' '+unit+' · ':'';
  const edit=putter?'Edit club':hasCarry?'Edit carry':'Add carry';
  const progress=locked?'Club details':total+learningLabel(pattern);
  return '<div class="b17-focus-top">'+
    '<div class="b17-focused"><span class="b17-eyebrow">'+esc(longName(c))+' <i>/</i> '+measure+'</span>'+
    '<strong'+(hasCarry?'':' class="b17-missing"')+'>'+yardage+'</strong></div>'+
    (locked?'':'<button type="button" class="b17-edit" data-edit="'+esc(c.id)+'">'+edit+'</button>')+'</div>'+
    (putter?'<div class="b17-progress">Counts towards the 14-club limit</div>':'<button type="button" class="b17-progress" data-club="'+esc(c.id)+'"><span>'+esc(progress)+'</span>'+
      '<b>'+(locked?'Open':pattern?.reviewCount?'Review':'Details')+icon('right')+'</b></button>');
}
function setTiles(list,selected,unit){
  // If a player gives a custom club the same shorthand as another, use the
  // full names instead. Never collapse multiple clubs into one by type or loft.
  const shorthands=list.map(clubTileName);
  const tile=c=>{
    const alias=clubTileName(c);
    const short=shorthands.indexOf(alias)===shorthands.lastIndexOf(alias)?alias:c.name;
    const value=c.group==='Putters'?'Putt':Number.isFinite(c.carryYd)?yardsIn(c.carryYd,unit):'—';
    const spoken=c.group==='Putters'?'no carry needed':value==='—'?'no carry entered':value+' '+unit+' carry';
    return '<button type="button" data-bag-pick="'+esc(c.id)+'" class="b17-tile'+(short.length>5?' b17-wide':'')+'"'+
      ' aria-label="'+esc(longName(c)+', '+spoken)+'" aria-controls="b17-focus" aria-pressed="'+(c.id===selected.id)+'">'+
      '<b>'+esc(short)+'</b><span'+(typeof value==='number'?' class="b17-number"':'')+'>'+value+'</span></button>';
  };
  const group=(title,groups)=>{
    const rows=list.filter(c=>groups.includes(c.group));
    return rows.length?'<div class="b17-group" role="group" aria-label="'+title+'"><h3 class="b17-eyebrow">'+title+'</h3>'+
      '<div class="b17-grid'+(rows.length===6?' b17-six':'')+'">'+rows.map(tile).join('')+'</div></div>':'';
  };
  const hasWedge=list.some(c=>c.group==='Wedges'),hasPutter=list.some(c=>c.group==='Putters');
  return group('Woods &amp; hybrids',['Woods','Hybrids'])+group('Irons',['Irons'])+
    group(hasWedge&&hasPutter?'Wedges &amp; putter':hasWedge?'Wedges':'Putting',['Wedges','Putters'])+
    group('Specialty clubs',['Other']);
}
function inspectClub(root,ctx,club,button){
  inspectedClub.set(ctx.bag,club.id);
  for(const tile of root.querySelectorAll('[data-bag-pick]')) tile.setAttribute('aria-pressed',String(tile===button));
  const hero=root.querySelector('#b17-focus');
  hero.innerHTML=clubFocus(ctx,club);
  // On small screens an off-screen hero should come back into view. Avoid
  // moving the player's target when the selected details are already visible.
  const clipping=root.getBoundingClientRect();
  if(hero.getBoundingClientRect().top<clipping.top)hero.scrollIntoView({block:'nearest'});
}
function playingSet(ctx,list){
  const selected=selectedClub(ctx,list);
  const putters=list.filter(c=>c.group==='Putters').length;
  const detail=plural(list.length,'club')+(putters===1?' including putter':putters?' including '+putters+' putters':'');
  return '<section class="b17-set" aria-label="My playing set">'+
    '<div class="b17-set-count"><span>'+detail+'</span><b aria-label="'+list.length+' of 14 clubs">'+list.length+' / 14</b></div>'+
    '<div id="b17-focus" aria-live="polite" aria-atomic="true">'+clubFocus(ctx,selected)+'</div>'+
    setTiles(list,selected,ctx.unit)+'</section>';
}
function distancesBody(ctx, carryClubs, putters, info) {
  const {bag,unit,bagPrompt,competitionLocked:locked}=ctx;
  const note=takeClubsNote(), added=note?addedShots(note,ctx.entries,ctx.patterns):[];
  const active=bagOrder(carryClubs), list=bagOrder([...active,...putters]);
  const size=list.length, known=active.filter(c=>Number.isFinite(c.carryYd)).length;
  const spares=bagOrder(bag.clubs().filter(c=>c.stored&&!c.enabled));
  const review=bag.needsSelection(), configured=bag.configured();
  const status=review?'Choose your playing clubs':configured?'No clubs selected':unit==='m'?'No distances yet':'No personal yardages yet';
  const detail=review?'Your saved list has more than 14 clubs. Choose which to bring. Every club keeps its history.':
    configured?'Your saved clubs stay in Other clubs. Choose which ones to take with you.':
    'You can play without distances. Choose your clubs or enter one carry to get started.';
  const ask=!review&&!locked&&!ctx.roundActive&&bagPrompt&&info.skipPrompt!==String(bagPrompt.roundId)&&active.find(c=>c.id===bagPrompt.id&&c.carryYd===null);
  const draft=ctx.pendingCarries;
  const prompt=ask?'<section class="bag16-question"><b>Know your '+esc(longName(ask))+' carry?</b><p>You used it '+(bagPrompt.count===1?'once':bagPrompt.count+' times')+' last round. Add how far it flies before the first bounce.</p>'+
    '<div class="pair"><button type="button" class="btn btn-main" data-edit="'+esc(ask.id)+'" data-prompt>Add carry</button>'+
    '<button type="button" class="btn btn-line" data-skip-prompt>I’m not sure</button></div></section>':'';
  const spareLabel=spares.length===0?'None yet':spares.length>2?plural(spares.length,'club'):spares.map(longName).join(', ');
  const tryDisabled=locked||ctx.roundActive;
  const available=active.length===1||!configured?carryWord(known):known+' of '+active.length+' carries';
  const carrySummary=active.length?available+' saved'+(known<active.length?' · Missing distances are fine':' · '+(unit==='m'?'Metres':'Yards')):'';
  const spareButton=locked?'':'<button type="button" class="b17-others" data-other><b>Other clubs</b><span>'+esc(spareLabel)+'</span>'+icon('right')+'</button>';
  const blank='<div class="bag16-summary"><div class="bag16-between"><span class="bag16-label">'+icon('bag')+' Playing bag</span><span class="bag16-count">0 of 14</span></div>'+
    '<h2>'+esc(status)+'</h2><p>'+esc(locked?'You can set up your playing bag after the round.':detail)+'</p>'+
    (locked?'':'<div class="bag16-links"><button class="bag16-link" type="button" data-choose>'+icon('plus')+'Choose my clubs</button>'+
    '<button type="button" class="bag16-link" data-other>Other clubs · '+spares.length+icon('right')+'</button></div>')+'</div>';
  const quick=!configured&&!locked?'<button type="button" class="bag16-row" data-quick-entry><span><b>'+(unit==='m'?'Add a distance':'Add a yardage')+'</b><small>Use the distance to first bounce.</small></span>'+icon('right')+'</button>':'';
  const editLink=locked?'':'<button type="button" class="bag16-link" data-go="bag/edit">'+(draft?'Review '+carryWord(draft)+' unsaved':active.length?'Edit all carries':'Edit carries')+'</button>';
  return '<section class="bag16-home b17-home">'+
    (locked?'<div class="b17-locked">'+icon('lock')+' Competition · Edit after the round</div>':reviewPrompt(ctx))+
    (size?playingSet(ctx,list)+spareButton:blank+quick)+
    (carrySummary?'<p class="b17-saved">'+esc(carrySummary)+'</p>':'')+
    '<div class="b17-actions"><button type="button" class="btn btn-main" data-try-bag'+(tryDisabled?' disabled':'')+'>Try this bag at Roscommon</button>'+
    (tryDisabled?'<small>Practice is available after the round.</small>':'')+editLink+'</div>'+
    prompt+
    (size?quick:'')+
    (note?clubsNoteHtml(note,ctx.entries,added):clublessRow(ctx.entries))+
    (known>1?'<button type="button" class="bag16-row" data-go="bag/gapping"><span><b>Gaps between clubs</b><small>Compare your saved carries</small></span>'+icon('right')+'</button>':'')+
    (!locked&&spares.length?'<details class="bag16-spares"><summary>Edit other clubs · '+spares.length+'</summary><p>Edit a spare here. Use Manage clubs to bring one back into play.</p>'+
      spares.map(c=>'<button type="button" class="bag16-row" data-edit="'+esc(c.id)+'"><span><b>'+esc(longName(c))+'</b><small>'+(Number.isFinite(c.carryYd)?yardsIn(c.carryYd,unit)+' '+unit+' carry':c.group==='Putters'?'Putter':'No carry yet')+'</small></span><em>Edit</em>'+icon('right')+'</button>').join('')+'</details>':'')+
    (!tryDisabled?'<button type="button" class="bag16-link" data-preview-bag>Preview sample distances '+icon('right')+'</button>':'')+
    '</section>';
}

function previewBag(unit){
  openSheet({name:'bag-preview',label:'Sample distances',scrim:true,
    html:'<section class="bag16-samples"><h2 class="sheet-title">Sample distances</h2><p>Examples only. These numbers stay out of your bag, rounds and statistics.</p>'+
      sampleBagCarries().map(c=>'<div class="bag16-spare"><b>'+esc(longName(c))+'</b><span>'+yardsIn(c.carryYd,unit)+' '+unit+' carry</span></div>').join('')+
      '<button class="btn btn-main" type="button" data-act="close">Done</button></section>',onClick:(_a,_b,s)=>s.close()});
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
  function record(input,clear=false){
    const id=input.dataset.carryId,c=carry.find(c=>c.id===id);
    if (!c || input.validity.badInput) return;
    if(input.value===input.dataset.initial||(!clear&&!input.value&&input.dataset.initial)) edits.delete(id);
    else edits.set(id,{id,name:c.name,base:c.carryYd,unit,text:input.value});
  }
  return {edits,persist,record,yards,text,matches};
}

function carryImpact(pattern, yards, unit) {
  if(!pattern?.allPoints?.length || (yards!=null && (!Number.isFinite(yards)||yards<=0||yards>500)))return '';
  const next=previewCarry(pattern,yards);
  const show=p=>p.eligibleCount>=3&&Number.isFinite(p.courseMedian)?yardsIn(p.courseMedian,unit)+' '+unit:'—';
  const changes=[];
  if(pattern.eligibleCount!==next.eligibleCount)changes.push('Full shots '+pattern.eligibleCount+' → '+next.eligibleCount+'.');
  if(pattern.reviewCount!==next.reviewCount)changes.push('To review '+pattern.reviewCount+' → '+next.reviewCount+'.');
  if(show(pattern)!==show(next))changes.push('Median total '+show(pattern)+' → '+show(next)+'.');
  if(!changes.length&&!next.allPoints.some((p,i)=>p.status!==pattern.allPoints[i].status))return '';
  return [...changes,'Your recorded shots stay the same.'].join(' ');
}

export function renderBag(root, ctx) {
  const {bag, unit, tracked, go, onChange} = ctx;
  if(ctx.competitionLocked&&ctx.view==='edit'){go('bag',{replace:true});return;}
  const view=ctx.view||'clubs';
  const again = () => renderBag(root, {...ctx,...ctx.refreshProfile?.()});
  root.dataset.page = 'bag';
  const clubs = bag.clubs().filter(c => c.enabled !== false), carry = clubs.filter(c => c.group !== 'Putters'), known = carry.filter(c => c.carryYd !== null), putters = clubs.filter(c => c.group === 'Putters');
  const draft = carryDrafts(ctx,carry);
  const info = bag.seedState(), offer = seed && !info.loaded && (!info.dismissed || view === 'edit');
  const u = v => yardsIn(v, unit);
  const head = view === 'gapping'
    ? '<div class="sub-bar"><button type="button" class="back dark" data-go="bag" aria-label="Back to Your bag">' + icon('left') + 'Your bag</button><b>Gaps between clubs</b></div>'
    : bagTabsHtml('distances',view==='clubs'&&!ctx.competitionLocked&&clubs.length?
      (bag.configured()?'Manage clubs':'Choose my clubs'):'',true);
  let body;
  if (view === 'gapping') {
    const mode = ctx.gapMode === 'playing' ? 'playing' : 'carry';
    body = gapModeToggle(mode, {locked:ctx.competitionLocked}) + gapLadder(ctx.patterns, {mode, unit, bag:true,locked:ctx.competitionLocked});
    if (!ctx.competitionLocked && mode === 'carry' && known.length) body += '<details class="card pg-carry-detail"><summary>Carry ranges and gap alerts</summary>' +
      gapping(known, tracked, unit, ctx.patterns) + '</details>';
  }
  else if (view === 'clubs') {
    body = distancesBody({...ctx,pendingCarries:draft.edits.size}, carry, putters, info);
  }
  else {
    const tag = c => { const t = trustTag(c, tracked, ctx.patterns); return t ? '<span class="tag tag-' + t.kind + '">' + esc(t.text) + '</span>' : ''; };
    const maxCarry = yardsIn(500, unit);
    const orderedCarry = bagOrder(carry);
    const row = c => {
      const val = c.carryYd != null ? u(c.carryYd) : '';
      return '<div class="club-row quick-carries-row">' +
        '<button type="button" class="club-name" data-edit="' + esc(c.id) + '" aria-label="Edit ' + esc(longName(c)) + ' details"><b>' + esc(longName(c)) + '</b>' + tag(c) + '</button>' +
        '<input type="number" inputmode="decimal" enterkeyhint="next" step="any" min="1" max="' + maxCarry + '" class="quick-carry-input" data-carry-id="' + esc(c.id) + '" data-initial="' + val + '" value="' + esc(draft.text(c.id) ?? val) + '" placeholder="—" aria-label="' + esc(longName(c)) + ' carry in ' + (unit === 'm' ? 'metres' : 'yards') + '">' +
        '<span class="quick-carries-unit">' + esc(unit) + '</span>' +
        (val!==''?'<button type="button" class="bag16-clear" data-clear-id="'+esc(c.id)+'" aria-label="Clear '+esc(longName(c))+' carry">Clear</button>':'') +
        (c.source === 'typed' && c.seedCarryYd !== null ? '<button type="button" class="link back-seed" data-reset="' + esc(c.id) + '">TrackMan ' + u(c.seedCarryYd) + '</button>' : '') +
        '</div><div class="bg-impact" role="status" hidden></div>';
    };
    body = '<div class="bag16-tools"><div class="bag16-between"><b>'+plural(clubs.length,'club')+' · '+carryWord(known.length)+'</b><button type="button" class="bag16-link" data-choose>Manage clubs '+icon('right')+'</button></div>'+
      '<p class="muted small">'+(carry.length?'Enter the distance to first bounce in '+(unit==='m'?'metres':'yards')+'. Leave unknowns blank. Use Clear to remove a saved carry.':'Choose your clubs to enter carries, or import your launch-monitor numbers below.')+'</p></div>'+
      '<div class="bg-pending" hidden><span role="status"></span> <button type="button" class="link" data-discard>Discard edits</button></div>' +
      '<form id="quickCarriesForm" class="card club-list">' + orderedCarry.map(row).join('') + putters.map(c => '<div class="club-row"><button type="button" class="club-name" data-edit="' + esc(c.id) + '"><b>' + esc(longName(c)) + '</b></button><span class="muted club-none">No distance needed</span></div>').join('') +
      '<p class="form-error" id="quickCarriesError" role="alert"></p>' +
      '<div class="quick-carries-actions"><button type="button" class="btn btn-line" data-add>' + icon('plus') + ' Add club</button><button type="submit" class="btn btn-main">Save carries</button></div></form>' +
      (offer ? '<details class="card offer bag-import-details"><summary>Import launch-monitor numbers (optional)</summary><p class="muted small">' + esc(seed.about?.golfer ? seed.about.golfer + '’s TrackMan file' : 'Shipped launch-monitor file') + ' · ' + plural(seed.clubs.filter(c => Number.isFinite(c.carryYd)).length, 'club') + ' · load only if they are yours.</p><div class="pair"><button type="button" class="btn btn-line" data-seed="load">' + (seed.about?.golfer ? 'Use TrackMan' : 'Load them') + '</button><button type="button" class="btn btn-line" data-seed="later">Hide</button></div></details>' : '');
  }
  const unsavedBanner = bag.hasUnsavedChanges
    ? '<section class="warn bag-unsaved" role="alert"><div><b>Bag changes not saved to this phone</b><p>Storage is full. Free space or download a backup in Profile so your edited carries are kept.</p></div></section>'
    : '';
  root.innerHTML = '<div class="page bag-page' + (view === 'edit' ? ' bag-edit' : view === 'clubs' ? ' bg-page' : '') + '">' + (view === 'edit' ? '<div class="sub-bar"><button type="button" class="back dark" data-go="bag" aria-label="Back to Bag">' + icon('left') + 'Bag</button><b>Edit carries</b></div>' : head) + unsavedBanner + body + '</div>';
  const tiles=root.querySelector('.b17-set');
  if(tiles)tiles.onkeydown=e=>{
    const button=e.target.closest('[data-bag-pick]');
    if(!button||e.metaKey||e.ctrlKey||e.altKey||!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
    const buttons=[...tiles.querySelectorAll('[data-bag-pick]')];
    const current=buttons.indexOf(button),box=button.getBoundingClientRect();
    let next;
    if(e.key==='Home')next=buttons[0];
    else if(e.key==='End')next=buttons.at(-1);
    else if(e.key==='ArrowLeft'||e.key==='ArrowRight')next=buttons[current+(e.key==='ArrowLeft'?-1:1)];
    else {
      const direction=e.key==='ArrowDown'?1:-1;
      const candidates=buttons.map(b=>({b,rect:b.getBoundingClientRect()}))
        .filter(x=>(x.rect.top-box.top)*direction>1)
        .sort((a,b)=>(a.rect.top-b.rect.top)*direction||Math.abs(a.rect.left-box.left)-Math.abs(b.rect.left-box.left));
      next=candidates[0]?.b;
    }
    e.preventDefault();
    if(next){next.focus();next.click();}
  };
  const quickForm = root.querySelector('#quickCarriesForm');
  function updateDraft(){
    const note=root.querySelector('.bg-pending'), n=draft.edits.size;
    note.hidden=!n;
    note.querySelector('span').textContent=n+(n===1?' unsaved carry':' unsaved carries');
    quickForm.querySelector('[type=submit]').textContent=n?'Save '+n+(n===1?' change':' changes'):'Done';
    for (const field of quickForm.querySelectorAll('[data-carry-id]')) {
      const d=draft.edits.get(field.dataset.carryId);
      field.classList.toggle('bg-dirty',!!d);
      const clear=field.closest('.club-row').querySelector('[data-clear-id]');
      if(clear)clear.textContent=d?.text===''?'Undo':'Clear';
      const note=field.closest('.club-row').nextElementSibling;
      const impact=d?carryImpact(ctx.patterns?.find(x=>x.name===d.name),draft.yards(d),unit):'';
      note.hidden=!impact;note.textContent=impact;
    }
  }
  if (quickForm) {
    updateDraft();
    quickForm.oninput=e=>{draft.record(e.target); draft.persist(); updateDraft();};
    const inputs=[...quickForm.querySelectorAll('[data-carry-id]')];
    if(inputs.length)inputs[inputs.length-1].setAttribute('enterkeyhint','done');
    quickForm.onkeydown=e=>{
      if(e.key!=='Enter'||!e.target.matches('[data-carry-id]'))return;
      const next=inputs[inputs.indexOf(e.target)+1];
      if(next){e.preventDefault();next.focus();next.select();}
    };
    quickForm.onfocusout=e=>{
      const x=e.target;
      if(x.matches('[data-carry-id]')&&!x.value&&x.dataset.initial&&!draft.edits.has(x.dataset.carryId))x.value=x.dataset.initial;
    };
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
      const rows=Array.from(draft.edits.values(),d=>({id:d.id,carryYd:draft.yards(d)}));
      const res=rows.length?bag.saveQuick(rows):{ok:true};
      if(!res.ok){err.textContent=res.error;return;}
      if(ctx.bagPrompt&&rows.some(r=>r.id===ctx.bagPrompt.id&&r.carryYd!=null))bag.skipPrompt(ctx.bagPrompt.roundId);
      draft.edits.clear();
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
    else if (b.dataset.bagPick) {
      const current=clubs.find(c=>c.id===b.dataset.bagPick);
      if(current)inspectClub(root,ctx,current,b);
    }
    else if (b.hasAttribute('data-try-bag')) {
      if(!ctx.competitionLocked&&!ctx.roundActive)ctx.tryBag?.(selectedClub(ctx,bagOrder(clubs)));
    }
    else if (b.dataset.club) go('bag/club/' + b.dataset.club);
    else if(ctx.competitionLocked)return;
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
    else if (b.hasAttribute('data-quick-entry')) quickEntry({bag,unit,stillMine:()=>root.contains(b),onSave:changed});
    else if (b.hasAttribute('data-preview-bag')) previewBag(unit);
    else if (b.hasAttribute('data-skip-prompt')) {bag.skipPrompt(ctx.bagPrompt.roundId);again();}
    else if (b.hasAttribute('data-choose')||b.hasAttribute('data-other')||b.hasAttribute('data-add')){
      if(draft.edits.size&&!confirm('Your carry edits are unsaved. Taking a club out will discard any unsaved edit for it. Continue?'))return;
      chooseBag({...ctx,startOther:b.hasAttribute('data-other'),onSave:changed});
    }
    else if (b.dataset.clearId) {
      const field=[...quickForm.querySelectorAll('[data-carry-id]')].find(x=>x.dataset.carryId===b.dataset.clearId);
      if(!field)return;
      const undo=draft.edits.get(b.dataset.clearId)?.text==='';
      field.value=undo?field.dataset.initial:'';
      draft.record(field,!undo);draft.persist();updateDraft();
    }
    else if (b.dataset.edit) {
      const id=b.dataset.edit,club=bag.clubs().find(c=>c.id===id);
      if(!club) return;
      const pending=draft.edits.get(id);
      // A sheet save commits this club only. Cancel leaves every draft intact.
      const current=pending ? {...club,carryYd:draft.yards(pending)} : club;
      editClub(bag,current,unit,()=>{
        draft.edits.delete(id);
        draft.persist();
        if(ctx.bagPrompt?.id===id&&bag.clubs().some(c=>c.id===id&&c.carryYd!=null))bag.skipPrompt(ctx.bagPrompt.roundId);
        changed();
      },draft.text(id),ctx.patterns?.find(x=>x.name===club.name));
    }

  };
}
// Typed numbers are never replaced without asking.
function loadSeed(bag, done) {
  const load=(opts={})=>{
    const res=bag.loadSeed(seed,opts);
    if(res.spares)toast(plural(res.spares,'club')+' in Other clubs. Your playing bag stays within 14.');
    done();
  };
  const conflicts = bag.seedConflicts(seed);
  if (!conflicts.length) {load();return;}
  openSheet({name: 'seed', scrim: true, label: 'Replace typed numbers?',
    html: '<h2 class="sheet-title">Replace ' + plural(conflicts.length, 'typed number') + '?</h2><p class="sheet-text">' + esc(conflicts.join(', ')) + (conflicts.length === 1 ? ' has a carry' : ' have carries') + ' you typed.</p><div class="stack"><button type="button" class="btn btn-main" data-act="yes">Replace with launch-monitor numbers</button><button type="button" class="btn btn-line" data-act="no">Not now</button></div>',
    onClick: (act, _b, s) => { s.close(); if (act === 'yes') { load({replaceTyped:true}); } }});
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
      (club?.carryYd!=null&&club.group!=='Putters'?'<button type="button" class="link" data-act="clear">Clear carry</button>':'')+
      '<p class="form-error" role="alert"></p><div class="pair">' + (club?.enabled ? '<button type="button" class="btn btn-line" data-act="remove">Remove club</button>' : '<button type="button" class="btn btn-line" data-act="cancel">Cancel</button>') + '<button type="submit" class="btn btn-main">Save club</button></div></form>',
    onClick: (act, b, s) => {
      if (act === 'cancel') s.close();
      else if (act === 'clear') {
        const undo=f.elements.carry.dataset.clear==='yes';
        f.elements.carry.value=undo?shown:'';
        f.elements.carry.dataset.clear=undo?'':'yes';
        b.textContent=undo?'Clear carry':'Undo clear';preview();
      }
      else if (act === 'remove') { if (b.dataset.sure) { bag.remove(club.id); s.close(); done(); } else { b.dataset.sure = '1'; b.textContent = 'Confirm removal'; err.textContent = 'Move to Other clubs with its yardage and history.'; } }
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
  f.elements.carry.oninput=()=>{
    f.elements.carry.dataset.clear='';
    const clear=f.querySelector('[data-act=clear]');if(clear)clear.textContent='Clear carry';
  };
  f.addEventListener('input',preview);preview();
  reflect();
  f.onsubmit = e => {
    e.preventDefault();
    const value = f.elements.carry.value.trim(), same = club?.carryYd != null && String(shown) === value;
    const carryYd = f.elements.group.value === 'Putters' ? (club?.carryYd ?? null) : same ? club.carryYd : value === '' ? null : (unit === 'm' ? Number(value) / .9144 : Number(value));
    const keep=value===''&&club?.carryYd!=null&&f.elements.carry.dataset.clear!=='yes';
    const change={id:club?.id,name:f.elements.clubName.value,group:f.elements.group.value,enabled:club?.enabled!==false,carryYd:keep?club.carryYd:carryYd};
    // Editing a quick carry does not mean the player has finished picking the bag.
    const quick=club?.enabled&&!bag.configured()&&change.name.trim()===club.name&&change.group===club.group&&club.group!=='Putters';
    const result=quick?bag.saveQuick([change]):bag.save(change);
    if (!result.ok) { err.textContent = result.error; return; }
    closeSheet(); done();
  };
}

// ---- Gapping: every club on one scale. A bar is where 8 in 10 land, short to long; the mark is the stock carry. ----
function gapping(known, tracked, unit, patterns) {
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
    const t = trustTag(c, tracked, patterns), range = c.carry8in10, n = patterns?.find(p=>p.name===c.name)?.eligibleCount ?? tracked?.get(c.name)?.length ?? 0;
    const bar = range ? '<i class="gap-bar' + (c.spreadOwn === false ? ' borrowed' : '') + '" style="left:' + pct(range[0]) + '%;width:' + (pct(range[1]) - pct(range[0])).toFixed(2) + '%"></i>' : '';
    return '<div class="gap-row' + (bunch?.includes(c) ? ' bunched' : '') + '"><div class="gap-name"><b>' + esc(longName(c)) + '</b>' + (t ? '<span class="tag tag-' + t.kind + '">' + esc(t.text) + (n >= 10 ? ' · ' + n : c.shots ? ' · ' + c.shots : '') + '</span>' : '') + '</div>' +
      '<div class="gap-plot">' + ticks.map(v => '<i class="gap-tick" style="left:' + pct(v) + '%"></i>').join('') + bar + '<i class="gap-stock" style="left:' + pct(c.carryYd) + '%"></i>' + '</div><output>' + u(c.carryYd) + '</output>' + note(c) + '</div>';
  }).join('');
  const also = gaps.slice(1, 4).map(g => g.shown + ' ' + unit + ' ' + esc(longName(g.from)) + ' to ' + esc(longName(g.to)));
  return '<div class="card gap-card"><p class="gap-key"><span><i class="key-bar"></i> 8 in 10, short to long</span><span><i class="key-stock"></i> stock carry</span></p><p class="muted small">' + (clubs.some(c => c.source === 'trackman') ? 'Range shots at 25 °C. Expect less on a cold day.' : 'Typed numbers have no range of carries yet.') + '</p>' +
    '<div class="gap-scale"><span>' + (unit === 'm' ? 'metres' : 'yards') + ' of carry</span><div class="gap-plot">' + ticks.map(v => '<em style="left:' + pct(v) + '%">' + u(v) + '</em>').join('') + '</div><output></output></div>' + rows + '</div>' +
    (bunch ? '<p class="bunch-card"><i class="look-dot" aria-hidden="true"></i><span>' + esc(bunch.map(longName).slice(0, -1).join(', ') + ' and ' + longName(bunch.at(-1))) + ' carry within ' + (u(bunch[0].carryYd) - u(bunch.at(-1).carryYd)) + ' ' + unit + ' of each other.</span></p>' : '') +
    (also.length ? '<p class="muted small"><b>Also:</b> ' + also.join(', ') + '.</p>' : '') +
    '<p class="muted small">A dashed bar borrows its range from similar clubs. Building starts at 10 full shots on the course. Established needs at least 30 full shots with consistent distances.</p>';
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
  const n = course.length, p = (ctx.patterns || []).find(x => x.name === c.name);
  const total = n >= 3 ? (Number.isFinite(p?.courseMedian) ? p.courseMedian : median(course)) : null;
  const measured=total!=null;
  const display=v=>Number.isFinite(v)?u(v)+' '+unit:'—';
  const last=course.slice(-10);
  const marker=v=>Math.max(3,Math.min(97,3+94*(v-low)/(high-low||1)));
  const low=Math.min(total,...last)-1, high=Math.max(total,...last)+1;
  const distribution=measured?'<div class="bc-trend"><div class="bc-between"><b>Last '+last.length+', calm-day distance</b><span>'+display(Math.min(...last))+' – '+display(Math.max(...last))+'</span></div>'+
    '<div class="cl-strip" aria-hidden="true"><i class="cl-line"></i>'+last.map(v=>'<i class="cl-dot" style="left:'+marker(v)+'%"></i>').join('')+'<i class="cl-usual" style="left:'+marker(total)+'%"></i></div></div>':'';
  const stats='<section class="evidence16"></section>';
  root.innerHTML = '<div class="page club-page cl-page"><div class="sub-bar"><button type="button" class="back dark" data-go="bag" aria-label="Back to Your bag">' + icon('left') + 'Bag</button><b>' + esc(longName(c)) + '</b>' +
    '<span class="pager"><button type="button" class="sq" data-go="' + (list[i - 1] ? 'bag/club/' + esc(list[i - 1].id) : '') + '" ' + (list[i - 1] ? '' : 'disabled') + ' aria-label="Previous club">' + icon('up') + '</button><button type="button" class="sq" data-go="' + (list[i + 1] ? 'bag/club/' + esc(list[i + 1].id) : '') + '" ' + (list[i + 1] ? '' : 'disabled') + ' aria-label="Next club">' + icon('down') + '</button></span></div>' +
    '<div class="page-body cl-body">'+stats+
      (p?.points?.length?'<button type="button" class="btn btn-gold bc-action" data-go="bag/accuracy/'+esc(encodeURIComponent(c.name))+'">Pattern &amp; consistency '+icon('arrowRight')+'</button>':'')+
      (ctx.competitionLocked?'':'<div class="pair"><button type="button" class="btn btn-line" data-edit>Edit club</button>' + (c.source === 'typed' && c.seedCarryYd !== null ? '<button type="button" class="btn btn-line" data-reset>Back to TrackMan ' + display(c.seedCarryYd) + '</button>' : '') + '</div>')+
      distribution+clubGapSection(c,list,unit)+
      (note?'<p class="note-chip">'+esc(note)+'</p>':'')+
      (!ctx.competitionLocked && plot.startsWith('<svg')?'<details class="bc-extra"><summary>Range estimate and launch data</summary>'+plot+'</details>':'')+
      '</div></div>';
  root.onclick = e => {
    const b = e.target.closest('button'); if (!b || !root.contains(b) || b.disabled) return;
    if (b.dataset.go) go(b.dataset.go);
    else if (ctx.competitionLocked)return;
    else if (b.hasAttribute('data-edit')) editClub(bag, c, unit, () => { onChange?.(); again(); }, undefined, p);
    else if (b.hasAttribute('data-reset') && row && bag.resetToSeed(c.id, row)) { onChange?.(); again(); }
  };
  renderEvidence(root,ctx,c,p,again);
}

// The plain card a golfer may read in a round that counts: numbers from before the round, nothing worked out.
export function yardagesHtml(rows, {frozen, unit}) {
  const u = v => yardsIn(v, unit) ?? '—';
  return '<div class="sheet-head"><div><h2 class="sheet-title sans">Your yardages</h2><p class="muted small">' + (frozen ? 'Fixed at the start · range shots at 25 °C' : 'From your bag · range shots at 25 °C') + '</p></div><button type="button" class="btn btn-line" data-act="close">Close</button></div>' +
    (rows.length ? '<table class="yard-table"><thead><tr><th>Club</th><th>Stock carry</th><th>Carry + roll</th></tr></thead><tbody>' + rows.map(r => '<tr><th>' + esc(longName(r)) + '</th><td><b>' + u(r.carryYd) + '</b></td><td>' + u(r.totalSoftYd) + '</td></tr>').join('') + '</tbody></table>' : '<p class="muted">No carries in your bag yet.</p>') +
    (frozen ? '<p class="note-chip">' + icon('lock') + '<span><b>Numbers from before this round.</b> Advice is off (Rule 4.3).</span></p>' : '');
}

// The same picker serves first setup, the saved-round draft and My bag.
// Until the player confirms, every choice (even a custom club) is local.
const BAG_LIMIT = 14;
const suggestedSet = ['Driver','3W','4H','4i','5i','6i','7i','8i','9i','PW','GW','SW','LW','Putter'];
const carryWord = n => n===1?'1 carry':n+' carries';
const shortClub = c => /^(PW|GW|SW|LW)$/.test(c.name)?c.name:longName(c);
const counts = list => {
  const putters=list.filter(c=>c.group==='Putters').length;
  const carry=list.filter(c=>c.group!=='Putters');
  return {putters, carry:carry.length,known:carry.filter(c=>Number.isFinite(c.carryYd)).length};
};
const selectionText = list => {
  const {putters,known}=counts(list);
  return plural(list.length,'club')+(putters===1?' including putter':putters?' including '+putters+' putters':'')+' · '+carryWord(known)+' saved';
};
const choiceBtn=(act,label,opts='')=>'<button type="button" class="bag16-link" data-act="'+act+'" '+opts+'>'+label+'</button>';
function bagPreview(active,leave,enter,unit){
  if(![leave,enter].every(c=>c?.group!=='Putters'&&Number.isFinite(c?.carryYd)))return '';
  const shown=c=>yardsIn(c.carryYd,unit);
  // Only compare like-for-like carries, never inferred totals. Re-sort after the swap.
  const band=(club,title)=>{
    const rows=[...active.filter(c=>c.id!==leave.id&&Number.isFinite(c.carryYd)&&c.group!=='Putters'),club]
      .sort((a,b)=>b.carryYd-a.carryYd);
    if(rows.length<2)return '';
    const mid=rows.indexOf(club);
    const nearby=rows.slice(Math.max(0,mid-1),mid+2);
    return '<div class="bag16-band"><div class="bag16-between"><b>'+title+'</b><small>Carry · '+unit+'</small></div><div class="bag16-ladder">'+
      nearby.map((c,i)=>(i?'<div class="bag16-gap"><small>Gap</small><span>'+ (shown(nearby[i-1])-shown(c)) +'</span></div>':'')+
        '<div'+(c===club?' class="bag16-focus"':'')+'><small>'+esc(shortClub(c))+'</small><strong>'+shown(c)+'</strong></div>').join('')+'</div></div>';
  };
  const sets=band(leave,'Current bag')+band(enter,'After swap');
  return sets?'<h3 class="bag16-label">Gaps between known carries</h3>'+sets:'';
}

export function chooseBag({bag,unit='yd',competitionLocked=false,roundActive=false,initialIds,onSave,onCancel,startOther=false}) {
  const all=bag.clubs(), index=new Map(all.map(c=>[c.id,c]));
  const known=id=>index.has(id);
  const old=all.filter(c=>c.enabled).map(c=>c.id);
  const initial=Array.from(new Set(initialIds??old)).filter(known);
  // A large draft can be narrowed down. Never choose on behalf of the golfer.
  const review=bag.needsSelection()||initial.length>BAG_LIMIT;
  const picked=new Set(initial.length>BAG_LIMIT?[]:initial);
  const additions=[], carryUpdates=new Map(), kept=new Set(initialIds?initial:[]);
  const owned=c=>c.stored||kept.has(c.id)||additions.includes(c);
  const list=()=>Array.from(picked,id=>index.get(id));
  const others=()=>bagOrder(all.filter(c=>!picked.has(c.id)&&owned(c)));
  let pendingCustomId=null;
  let page=startOther?'other':'choose', parent='choose', incoming=null, outgoing=null, customSource='choose', showMore=false;
  const selected=id=>picked.has(id);
  const header=(name,back=false)=>'<div class="bag16-head">'+choiceBtn(back?'back':'cancel',icon(back?'left':'close'),'aria-label="'+(back?'Back':'Cancel')+'"')+
    '<h2>'+esc(name)+'</h2><span class="bag16-count">'+picked.size+' of 14</span></div>';
  const lower=(text,action,detail='',extra='')=>'<div class="bag16-bottom">'+
    '<p role="alert" class="bag16-error" hidden></p>'+(detail?'<p class="bag16-caption">'+detail+'</p>':'')+
    '<button type="button" class="btn btn-main" data-act="'+action+'">'+esc(text)+'</button>'+extra+'</div>';
  const charBtn=c=>{
    const checked=selected(c.id);
    return '<button class="bag16-choice" type="button" aria-pressed="'+checked+'" data-act="club" data-id="'+esc(c.id)+'">'+icon(checked?'check':'plus')+'<span>'+esc(shortClub(c))+'</span></button>';
  };
  const grid=rows=>'<div class="bag16-grid">'+rows.map(charBtn).join('')+'</div>';
  const group=(title,rows,extra='')=>!rows.length?'':'<div class="bag16-group"><div class="bag16-between"><h3 class="bag16-label">'+title+'</h3>'+extra+'</div>'+grid(rows)+'</div>';
  const footer=()=>!picked.size&&!old.length&&!kept.size&&!review&&!bag.configured()?lower('Done','cancel','Choose clubs above or come back later.'):lower(picked.size?'Use '+(picked.size===1?'this club':'these '+picked.size+' clubs'):'Save empty bag','save',
    picked.size?esc(selectionText(list())):'The clubs you own stay in Other clubs.');
  function choose(){
    const visible=all.filter(c=>showMore||picked.has(c.id)||owned(c)||!['2i','3i','Utility iron','48°','50°','52°','54°','56°','58°','60°'].includes(c.name));
    const ordered=visible.sort((a,b)=>byRank(a)-byRank(b));
    const groups=(...names)=>ordered.filter(c=>names.includes(c.group));
    const withPutter=groups('Putters');
    return header('Choose my clubs')+'<div class="bag16-scroll">'+
      '<div class="bag16-between"><h3 class="bag16-title">In the bag today</h3>'+choiceBtn(picked.size?'clear':'suggest',picked.size?'Clear all':'Suggested set')+'</div>'+
      '<p class="bag16-info">'+(review?'Choose up to 14 to take. The rest will stay in Other clubs with their history.':'Pick up to 14, including your putter. You can play with fewer and add yardages later.')+'</p>'+
      '<div class="bag16-links">'+choiceBtn('custom',icon('plus')+' Add a club')+choiceBtn('other','Other clubs · '+others().length+icon('right'))+'</div>'+
      group('Woods &amp; hybrids',groups('Woods','Hybrids'))+
      group('Irons',groups('Irons'),choiceBtn('iron-set','Select 5–9 irons'))+
      group('Wedges &amp; putter',[...groups('Wedges'),...withPutter])+
      group('More',groups('Other'))+
      choiceBtn('more',showMore?'Show fewer options':'More irons &amp; wedge lofts '+icon('down'))+
      '</div>'+footer();
  }
  function other(){
    const rest=others();
    return header('Other clubs',true)+'<div class="bag16-scroll"><h3 class="bag16-title">Saved for another day</h3>'+
      '<p class="bag16-info">Keep as many clubs here as you like. Only the ones you bring count towards 14.</p>'+
      choiceBtn('custom',icon('plus')+' Add a spare club')+
      (rest.length?rest.map(c=>'<div class="bag16-spare"><div><b>'+esc(longName(c))+'</b><small>'+
        (c.group==='Putters'?'Putter':Number.isFinite(c.carryYd)?yardsIn(c.carryYd,unit)+' '+unit+' carry':'No carry yet')+
        '</small></div>'+choiceBtn('club',picked.size>=BAG_LIMIT?'Swap':'Add to bag','data-id="'+esc(c.id)+'"')+'</div>').join(''):
        '<p class="bag16-note">When you leave a club out, you’ll find it here with its yardage and history.</p>')+
      '</div>'+lower('Save my bag','save',esc(selectionText(list())));
  }
  function custom(){
    return header('Add a club',true)+'<div class="bag16-scroll"><h3 class="bag16-title">Give it a name</h3>'+
      '<p class="bag16-info">Use a loft or model to tell similar clubs apart. You can add a carry later.</p>'+
      '<form class="bag16-form" id="b16-custom"><label>Club name<input name="clubName" required maxlength="40" autocomplete="off" placeholder="e.g. 54° Tour"></label>'+
      '<label>Club type<select name="group">'+BAG_GROUPS.map(g=>'<option>'+esc(g)+'</option>').join('')+'</select></label>'+
      '<label data-carry>Carry to first bounce ('+unit+')<input name="carry" type="number" step="any" min="1" max="'+yardsIn(500,unit)+'" inputmode="decimal" placeholder="Optional"></label></form></div>'+
      lower(customSource==='other'?'Save in Other clubs':picked.size>=BAG_LIMIT?'Choose a swap':'Add to bag','create','',customSource==='other'?'':choiceBtn('keep-custom','Save in Other clubs'));
  }
  function swap(){
    const active=list();
    const compare=outgoing&&!competitionLocked&&!roundActive?bagPreview(active,outgoing,incoming,unit):'';
    const options=bagOrder(active).map(c=>'<option value="'+esc(c.id)+'"'+(outgoing?.id===c.id?' selected':'')+'>'+esc(longName(c))+'</option>').join('');
    return header('Swap clubs',true)+'<div class="bag16-scroll"><h3 class="bag16-title">Make room for '+esc(longName(incoming))+'</h3>'+
      '<p class="bag16-info">The club you leave out keeps its yardage and shot history in Other clubs.</p>'+
      '<label class="bag16-form">Leave out today<select data-out><option value="">Choose one of your 14 clubs</option>'+options+'</select></label>'+
      '<div class="bag16-comparison">'+compare+'</div></div>'+
      lower('Confirm swap · 14 clubs','swap','',choiceBtn('keep','Keep '+esc(shortClub(incoming))+' in Other clubs'));
  }
  function error(message){
    const p=sheet.body.querySelector('.bag16-error');p.hidden=false;p.textContent=message;
  }
  function finish(){
    if(JSON.stringify(bag.clubs().filter(c=>c.enabled).map(c=>c.id))!==JSON.stringify(old)){
      error('Your playing bag changed elsewhere. Reopen it to review the current clubs.');return;
    }
    const res=bag.select([...picked],{keepIds:[...kept],additions,carryUpdates});
    if(!res.ok){error(res.error);return;}
    sheet.close('saved');
    onSave?.(res);
  }
  function include(c,from){
    if(!c)return;
    if(selected(c.id)){picked.delete(c.id);render(true,c.id);}
    else if(picked.size>=BAG_LIMIT){incoming=c;outgoing=null;parent=from;page='swap';render();}
    else{picked.add(c.id);render(true,c.id);}
  }
  function create(keep){
    const f=sheet.body.querySelector('#b16-custom');
    if(!f.reportValidity())return;
    const name=f.elements.clubName.value.trim().replace(/\s+/g,' '),group=f.elements.group.value;
    if(!name){error('Enter a club name.');return;}
    const same=all.find(c=>[c.name,...c.aliases].some(n=>n.toLowerCase()===name.toLowerCase()));
    if(same){
      if(selected(same.id)||same.stored||kept.has(same.id)){
        error('That club is already listed. Choose it in the list or add a loft or model to the name.');return;
      }
    }
    const c=same||{id:globalThis.crypto?.randomUUID?.()||'custom-'+Date.now()+'-'+Math.random(),name,group,
      aliases:[],carryYd:group==='Putters'||!f.elements.carry.value?null:Number(f.elements.carry.value)/(unit==='m'?.9144:1)};
    if(same&&same.group!=='Putters'&&group!=='Putters'&&f.elements.carry.value){
      c.carryYd=Number(f.elements.carry.value)/(unit==='m'?.9144:1);
      carryUpdates.set(c.id,c.carryYd);
    }
    if(!same){all.push(c);index.set(c.id,c);additions.push(c);}
    kept.add(c.id);page=customSource;
    if(keep){finish();return;}
    if(picked.size<BAG_LIMIT){picked.add(c.id);finish();return;}
    pendingCustomId=c.id;include(c,customSource);
  }
  function render(stay=false,focus){
    const prior=stay?sheet.body.querySelector('.bag16-scroll')?.scrollTop||0:0;
    sheet.set('<div class="bag16-picker">'+({choose,custom,other,swap}[page]())+'</div>');
    const scroll=sheet.body.querySelector('.bag16-scroll');
    scroll.scrollTop=prior;
    if(focus){
      const target=[...scroll.querySelectorAll('[data-id]')].find(x=>x.dataset.id===focus);
      target?.focus({preventScroll:true});
    }
    const field=sheet.body.querySelector('[data-out]');
    if(field)field.onchange=()=>{
      outgoing=index.get(field.value);
      sheet.body.querySelector('.bag16-error').hidden=true;
      sheet.body.querySelector('.bag16-comparison').innerHTML=outgoing&&!competitionLocked&&!roundActive?bagPreview(list(),outgoing,incoming,unit):'';
    };
    const f=sheet.body.querySelector('#b16-custom');
    if(f){
      f.onsubmit=e=>{e.preventDefault();create(customSource==='other');};
      f.elements.group.onchange=()=>{const putter=f.elements.group.value==='Putters';f.querySelector('[data-carry]').hidden=putter;f.elements.carry.disabled=putter;};
    }
  }
  const sheet=openSheet({name:'bag-select',label:'Choose my clubs',full:true,scrim:true,html:'',
    onClose:reason=>{if(reason!=='saved'&&reason!=='replaced')onCancel?.();},
    onClick:(act,b)=>{
      switch(act){
        case 'cancel':sheet.close('cancel');return;
        case 'back':
          if(page==='swap'&&pendingCustomId){
            kept.delete(pendingCustomId);
            if(carryUpdates.delete(pendingCustomId))index.get(pendingCustomId).carryYd=null;
            if(additions.at(-1)?.id===pendingCustomId){index.delete(pendingCustomId);additions.pop();all.pop();}
            pendingCustomId=null;
          }
          page=page==='swap'?parent:page==='custom'?customSource:'choose';break;
        case 'more':showMore=!showMore;render(true);return;
        case 'other':page='other';break;
        case 'custom':customSource=page;page='custom';break;
        case 'create':create(customSource==='other');return;
        case 'keep-custom':create(true);return;
        case 'clear':picked.clear();break;
        case 'suggest':for(const name of suggestedSet){const c=all.find(c=>c.name===name);if(c)picked.add(c.id);}break;
        case 'iron-set':{
          const irons=all.filter(c=>/^[5-9]i$/.test(c.name)&&!selected(c.id));
          if(picked.size+irons.length>BAG_LIMIT){error('Leave out '+plural(picked.size+irons.length-BAG_LIMIT,'club')+' before adding the set.');return;}
          for(const c of irons)picked.add(c.id);
          render(true);return;
        }
        case 'club':include(index.get(b.dataset.id),page);return;
        case 'keep':kept.add(incoming.id);finish();return;
        case 'swap':
          if(!outgoing){error('Choose a club to leave out.');return;}
          picked.delete(outgoing.id);kept.add(outgoing.id);picked.add(incoming.id);finish();return;
        case 'save':finish();return;
      }
      render();
    }});
  render();
  return sheet;
}

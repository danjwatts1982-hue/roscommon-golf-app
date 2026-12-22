import {mapCredits} from './map-credits.js?v=ux-r451268r1';
import {teeTotal} from './play/tee-cards.js?v=ux-r451268r1';
import {holes, guideScorecard} from './course-guide.js?v=ux-r451268r1';
import {mountHoleGuide} from './guest-viewer.js?v=ux-r451268r1';
import {createSponsorBoard} from './sponsor-board.js?v=ux-r451268r1';
import {roundProgress} from './play/rounds-book.js?v=ux-r451268r1';
import {icon as tileIcon} from './play/ui.js?v=ux-r451268r1';
import {ordinal} from './play/course.js?v=ux-r451268r1';
import {activePlayer, BAG_KEY, BOOK_KEY, listSavedPlayers, MEMBER_KEY, playerStorage, PREFS_KEY, PROFILE_KEY, readPlayerProfile, signInPlayer, withProfileChange} from './play/player-store.js?v=ux-r451268r1';
import {deviceStorage} from './play/device-storage.js?v=ux-r451268r1';
import {readTextSize, setTextSize, zoomSupported} from './play/looks.js?v=ux-r451268r1';
let device = deviceStorage();
let profile = activePlayer(device);
const playerData = () => playerStorage(device, profile.id);
function activeWelcomeRound(owner = profile) {
  try {
    const book = JSON.parse(playerStorage(device, owner.id)?.getItem(BOOK_KEY) || 'null');
    const active = book?.rounds.find(r => r.id === book.activeId && !r.finishedAt);
    return active && (active.startedExplicitly || roundProgress(active.state).hasProgress) ? active : null;
  } catch { return null; }
}
const hasActiveRound = () => !!activeWelcomeRound();
const isCompetitionActive = () => activeWelcomeRound()?.state?.mode === 'distances';
function enterTracker(start = false) {
  const active = hasActiveRound();
  const dest = new URL('play/round.html', location.href);
  if (start && !active) {
    dest.searchParams.set('start', String(roundEntryHole));
    const fromGuide = currentHash().startsWith('hole-');
    dest.searchParams.set('tee', fromGuide ? selectedTee : readSetting('tee','white'));
    if (fromGuide) dest.searchParams.set('card', guideCards()(selectedTee).id);
  }
  dest.hash = active ? 'play' : start ? 'round-setup' : 'home';
  location.assign(dest);
}
import './first-hole-motion.js?v=ux-r451268r1';
import {fetchCourseWeather, isCurrent, refreshInterval} from './course-weather.js?v=ux-r451268r1';

const content = document.querySelector('#content');
const dialog = document.querySelector('#sheet');
const sheetBody = document.querySelector('#sheetBody');
const account = document.querySelector('#account');
const accountMenu = document.querySelector('#accountMenu');
const signOut = document.querySelector('#signOut');
const signOutNote = document.querySelector('#signOutNote');
const colours = ['red','green','white','blue'];
const numberFormat = new Intl.NumberFormat('en-IE', {useGrouping:true});
const capitalise = text => text[0].toUpperCase() + text.slice(1);
const icon = name => '<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const distanceUnits = '<div class="units" role="group" aria-label="Distance units"><button data-unit="m" aria-label="Metres">m</button><button data-unit="yd" aria-label="Yards">yd</button></div>';
const closeButton = '<button type="button" class="close" data-close aria-label="Close">'+icon('close')+'</button>';
const readSetting = (key,fallback) => {
  try {
    if (key === 'unit' || key === 'tee') {
      const prefs = JSON.parse(playerData()?.getItem(PREFS_KEY) || '{}');
      if (prefs[key]) return prefs[key];
      if (key === 'tee') return fallback;
    }
    return device?.getItem('qr-welcome-'+key) ?? fallback;
  } catch { return fallback; }
};
function storeSetting(key,value) {
  try {
    if (key === 'unit' && playerData()) {
      const store = playerData(), prefs = JSON.parse(store.getItem(PREFS_KEY) || '{}');
      store.setItem(PREFS_KEY, JSON.stringify({...prefs, unit:value}));
    } else device?.setItem('qr-welcome-'+key,value);
  } catch { /* The guide remains available without storage. */ }
}
const savedGuideUnit = () => readSetting('unit','m') === 'yd' ? 'yd' : 'm';
function savedGuideTee() {
  const tee = readSetting('tee','white');
  return colours.includes(tee) ? tee : 'white';
}
let unit = savedGuideUnit();
let gateIntent = 'account';
const firstName = name => (name || '').split(' ')[0];
function signIn(name) {
  profile = signInPlayer(device,name);
  unit = readSetting('unit',unit);
  storeSetting('unit',unit);
}
// Allocate under the same lock as profile creation. An unnamed visitor must
// never inherit a previous player's scores or an existing 'Golfer' account.
function guestName() {
  const taken = new Set(listSavedPlayers(device).map(p => p.name.toLowerCase()));
  let i = 1;
  while (taken.has('guest ' + i)) i++;
  return 'Guest ' + i;
}
let entering = false;
async function openPlayer(start = false) {
  if (!profile.id) {
    if (start && !listSavedPlayers(device).length) {
      gateIntent = 'round';
      return enterAs(null);
    }
    showGate(start ? 'round' : 'account');
    return;
  }
  storeSetting('unit',unit);
  if (start && !hasActiveRound()) {
    // Back from a first setup should reopen that same form for this player.
    try {
      const draft = JSON.parse(sessionStorage.getItem(FIRST_RUN_KEY));
      if (draft?.player === profile.id) {
        location.assign('play/round.html?start=' + roundEntryHole + '#setup/ready');
        return;
      }
    } catch {}
  }
  if (start || hasActiveRound()) enterTracker(start);
  else location.assign('play/round.html#home');
}
let selectedTee = savedGuideTee();
let roundEntryHole = Number(readSetting('start-hole','1'));
if (!holes.some(h => h.number === roundEntryHole)) roundEntryHole = 1;
let flight = null, flightTicket = 0, flightPlaying = false, didPlay = false;
let holeViewer;
let returnFocus;
let lastDirectoryVisit;
history.scrollRestoration = 'manual';
const isGuide = () => location.hash === '#guide';
const currentHash = () => location.hash.slice(1);

function navigate(hash) {
  if (currentHash() === hash) renderPage();
  else location.hash = hash;
}
function rememberDirectoryLink(link) {
  const card = link.closest('[data-card-hole]');
  if (!card) return;
  lastDirectoryVisit = {
    hole:Number(card.dataset.cardHole),
    tee:link.dataset.openTee,
    top:link.getBoundingClientRect().top
  };
  history.replaceState({...history.state, directoryVisit:lastDirectoryVisit}, '');
}
function restoreDirectoryVisit(visit) {
  if (!visit || !holes.some(hole => hole.number === visit.hole)) return false;
  const card = content.querySelector('[data-card-hole="'+visit.hole+'"]');
  const focusLink = colours.includes(visit.tee)
    ? card?.querySelector('[data-open-tee="'+visit.tee+'"]')
    : card?.querySelector('.directory-hole');
  if (!focusLink) return false;
  if (Number.isFinite(visit.top)) {
    const top = Math.max(0, Math.min(visit.top, window.innerHeight - Math.min(focusLink.offsetHeight, window.innerHeight)));
    window.scrollBy(0, focusLink.getBoundingClientRect().top - top);
  } else {
    card.scrollIntoView({block:'center'});
  }
  focusLink.focus({preventScroll:true});
  return true;
}
function returnToDirectory(number) {
  const visit = lastDirectoryVisit?.hole === number ? lastDirectoryVisit : {hole:number};
  history.pushState({directoryVisit:visit}, '', '#guide');
  renderPage();
}
let conditions = null, lastAttempt = 0, weatherPending = false;
function setFlagConditions(on) {
  const weather = on && isCurrent(conditions) ? conditions : null;
  document.querySelector('first-hole-motion')?.setConditions(weather, weather?.sky || 'neutral');
}
function paintWeather() {
  const line = document.querySelector('.weather');
  if (!line) return;
  if (isCurrent(conditions)) {
    const {svg,heading,wind} = conditions;
    line.innerHTML = '<a href="https://open-meteo.com/" target="_blank" rel="noopener" aria-label="Weather by Open-Meteo" title="Weather by Open-Meteo">'+svg+'</a><div>'+
      (heading || wind)+(heading && wind ? '<small>'+wind+'</small>' : '')+'</div>';
  } else {
    // No current weather: say nothing rather than "unavailable" on the front door.
    line.textContent = '';
  }
  setFlagConditions(!dialog.open);
}
async function refreshWeather() {
  if (document.hidden || !document.querySelector('.weather')) return;
  const interval = isCurrent(conditions) ? refreshInterval : 60000;
  if (weatherPending || Date.now()-lastAttempt < interval) { paintWeather(); return; }
  weatherPending = true;
  lastAttempt = Date.now();
  paintWeather();
  const next = await fetchCourseWeather();
  if (next) conditions = next;
  weatherPending = false;
  paintWeather();
}
document.addEventListener('visibilitychange',refreshWeather);
window.addEventListener('online',()=>{lastAttempt=0;refreshWeather();});
window.setInterval(refreshWeather,60000);
function updateUnits() {
  for (const cell of document.querySelectorAll('[data-tee-length]')) {
    cell.innerHTML = numberFormat.format(teeTotal(cell.dataset.teeLength,unit))+'<small> '+unit+'</small>';
  }
  for (const button of document.querySelectorAll('[data-unit]')) button.setAttribute('aria-pressed',String(button.dataset.unit === unit));
  const firstLine = document.querySelector('[data-first-length]');
  if (firstLine) firstLine.textContent = firstLength();
  for (const button of document.querySelectorAll('[data-guide-tee]')) button.setAttribute('aria-pressed',String(button.dataset.guideTee === selectedTee));
  const cardForTee = guideCards();
  const activeCard = cardForTee(selectedTee);
  for (const card of document.querySelectorAll('[data-card-hole]')) {
    const hole = holes[Number(card.dataset.cardHole) - 1];
    const distances = unit === 'yd' ? hole.yards : hole.metres;
    const par = activeCard.pars[hole.number - 1] ?? '\u2014';
    const si = activeCard.indexes[hole.number - 1];
    const singleLink = card.querySelector('.directory-single');
    if (singleLink) {
      singleLink.setAttribute('href', '#hole-' + hole.number + '/tee/' + selectedTee);
      singleLink.dataset.openTee = selectedTee;
      singleLink.querySelector('.directory-single-meta').innerHTML =
        '<i class="swatch ' + selectedTee + '" aria-hidden="true"></i>' +
        'Par ' + par + (si ? ' · SI ' + si : '');
      singleLink.querySelector('.directory-length').innerHTML = distances[selectedTee] + '<small> ' + unit + '</small>';
      singleLink.setAttribute('aria-label', 'Hole ' + hole.number + ', ' + hole.name + ', ' + selectedTee + ' tee, Par ' + par + ', ' + distances[selectedTee] + (unit === 'yd' ? ' yards' : ' metres'));
    }
    for (const link of card.querySelectorAll('[data-open-tee]:not(.directory-single)')) {
      const tee = link.dataset.openTee;
      link.querySelector('.directory-length').innerHTML = distances[tee] + '<small> ' + unit + '</small>';
      link.setAttribute('aria-label','Hole ' + hole.number + ', ' + tee + ' tee, ' +
        distances[tee] + (unit === 'yd' ? ' yards' : ' metres'));
    }
  }
}
function guideCards() {
  const round = activeWelcomeRound()?.state;
  const preference = profile.preferredCard;
  return tee => guideScorecard(tee, preference, round);
}
// Release 2, J1-1: the front door is a page from the yardage book. One gold button, the 18 holes, three plain promises.
// Release 3 (item 2, D1): the text-size choice drawn in J1-1, before any reading. It is the phone's setting (looks.js,
// device key roscommon.text-size.v1), so it survives sign-in and applies to every golfer on this phone. Hidden where the
// browser cannot zoom; there the phone's own text size setting is the way.
const TEXT_SIZES = [['standard', 'Standard text'], ['large', 'Large text'], ['largest', 'Largest text']];
// 42.0.7 (item 8, review p3): a page never lays out narrower than 320 px (looks.js textZoom), so on a narrow phone Largest
// looks like Large (under 400 px wide) or like Standard (at 320 px). The choice says so where it is made: one plain line,
// shown by the stylesheet only on screens narrower than 400 px (so it follows the phone when it turns).
const NARROW_TEXT_NOTE = 'On small screens, distances and key buttons grow more than the rest of the text.';
function textSizeControl(where) {
  if (!zoomSupported()) return '';
  const now = readTextSize();
  return '<div class="wl-text wl-text-' + where + '"><span class="wl-text-label" id="wlTs-' + where + '">Text size</span><div class="wl-sizes" role="group" aria-labelledby="wlTs-' + where + '">' +
    TEXT_SIZES.map(([k, label], i) => '<button type="button" class="wl-size wl-size-' + i + '" data-text-size="' + k + '" aria-label="' + label + '" aria-pressed="' + (k === now) + '">A</button>').join('') + '</div>' +
    '<p class="wl-text-narrow">' + NARROW_TEXT_NOTE + '</p></div>';
}
function chooseTextSize(button) {
  const size = setTextSize(button.dataset.textSize);
  for (const b of document.querySelectorAll('[data-text-size]')) b.setAttribute('aria-pressed', String(b.dataset.textSize === size));
}
const tickSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
const leftSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 5-7 7 7 7"/></svg>';
const alertSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 2.8 20h18.4zM12 10v4.5"/><circle cx="12" cy="17.3" r=".6"/></svg>';
// The one-shot first-run flag; the same key and shape as play/first-run.js (FIRST_RUN_KEY), written here by name.
const FIRST_RUN_KEY = 'roscommon.first-run.v1';
const RESTORED_NOTE_KEY = 'roscommon.restored.v1';
function firstLength() {
  const hole = holes[0], par = guideCards()(selectedTee).pars[0];
  const len = (unit === 'yd' ? hole.yards : hole.metres)[selectedTee];
  return ['Par ' + (par ?? '—'), Number.isFinite(len) ? len + ' ' + unit : ''].filter(Boolean).join(' · ');
}
// The visitor and player grids use the same order and the same icons. A profile
// only becomes necessary for personal views. Keep the public course guide open.
const sections = [
  ['rounds', 'My rounds', 'rounds'],
  ['stats', 'Statistics', 'stats'],
  ['bag', 'My bag', 'bag'],
  ['guide', 'Course guide', 'guide'],
  ['gain-zone', 'Gain Zone', 'gain'],
  ['improve', 'Improve', 'improve']
];
function playerSection(key) {
  if (!profile.id) { showGate(key); return; }
  const state = activeWelcomeRound()?.state;
  const hole = holes.some(h => h.number === state?.hole) ? state.hole : 1;
  const tee = colours.includes(state?.tee) ? state.tee : savedGuideTee();
  const route = key === 'gain-zone' ? 'stats/gain-zone/' + hole + '/' + tee : key;
  location.assign('play/round.html#' + route);
}
function welcomeGrid() {
  const tiles = sections.map(([key,label,ic]) => {
    const target = key === 'guide' ? 'data-guide aria-label="Course guide · Explore the 18 holes"' : 'data-section="' + key + '"';
    return '<button type="button" class="wl-tile" ' + target + '>' + tileIcon(ic) + '<span>' + label + '</span></button>';
  }).join('');
  return '<nav class="wl-grid" aria-label="Clubhouse">' + tiles + '</nav>';
}
function showWelcome() {
  document.body.classList.add('is-welcome-hybrid');
  const activeRound = activeWelcomeRound(), playingHole = activeRound?.state?.hole;
  const startLabel = activeRound
    ? (Number.isInteger(playingHole) && playingHole >= 1 && playingHole <= 18 ? 'Resume ' + esc(profile.name) + ' · Hole ' + playingHole : 'Resume round')
    : 'Play a round today';
  const startAction = '<button type="button" class="btn gold wl-h-cta" data-round="1">' + startLabel + '</button>';
  const modeName = activeRound?.state?.mode === 'distances' ? 'Competition' : 'Casual';
  const scoreMode = activeRound?.state?.tracking ? 'Shot tracking' : 'Score only';
  const statusPill = activeRound
    ? '<p class="wl-h-status">' + esc(modeName + ' · ' + capitalise(activeRound.state.tee || 'white') + ' tees · ' + scoreMode) + '</p>'
    : '';
  const exploreAction = '<button type="button" class="wl-h-explore" data-guide aria-label="Explore all 18 holes' + (profile.id ? '' : ', no sign-in required') + '">' +
    '<span class="wl-h-explore-l">' + icon('map') + '<span>Explore all 18 holes</span></span>' +
    '<span class="wl-h-explore-r" aria-hidden="true">›</span>' +
    '</button>';
  const clubhouseLink = profile.id
    ? '<button type="button" class="wl-h-home-link" data-tracker>Open Clubhouse Home ›</button>'
    : '';
  const textSizeBtn = zoomSupported()
    ? '<button type="button" class="wl-h-foot-item" data-open-text-size>Text size Aa</button>'
    : '';
  content.innerHTML = '<div class="welcome wl-hybrid">' +
    '<section class="wl-h-canvas" aria-label="Roscommon Golf Club">' +
      '<div class="wl-h-art" style="background-image:url(covers/hole-01.webp)"></div>' +
      '<first-hole-motion aria-hidden="true"></first-hole-motion>' +
      '<div class="wl-h-scrim" aria-hidden="true"></div>' +
      '<header class="wl-h-brand">' +
        '<img class="wl-h-crest" src="roscommon-golf-club-crest.webp" alt="" width="160" height="204">' +
        '<h1 class="wl-h-name">Roscommon</h1>' +
        '<p class="wl-h-sub">Golf Club · Est. 1904</p>' +
        statusPill +
      '</header>' +
      '<div class="wl-h-spacer" aria-hidden="true"></div>' +
      '<div class="wl-h-bottom">' +
        '<div class="wl-h-actions">' + startAction + (activeRound ? '<button type="button" class="wl-h-explore" data-guest>Play as a new guest</button>' : '') + exploreAction + clubhouseLink + '</div>' +
        '<p class="wl-h-trust">Free GPS · Offline after download · Saved on this phone</p>' +
        '<footer class="wl-h-footer" aria-label="Site utilities">' +
          textSizeBtn +
          '<a class="wl-h-foot-item" href="play/privacy.html">Privacy</a>' +
          '<button type="button" class="wl-h-foot-item" data-open-credits>Map credits</button>' +
        '</footer>' +
      '</div>' +
    '</section>' +
  '</div>';
  setFlagConditions(true);
}
// J12-9: a new phone. The golfer opens the copy he sent himself, sees whose it is and what is in it, and restores it.
let restoreDraft = null;
function backupSummary(backup) {
  const parse = key => { try { return JSON.parse(backup.keys[key] || 'null'); } catch { return null; } };
  const book = parse(BOOK_KEY), bag = parse(BAG_KEY), prefs = parse(PREFS_KEY) || {};
  const saved = (book?.rounds || []).filter(r => r.finishedAt);
  const last = saved.map(r => r.finishedAt).sort().at(-1);
  const clubs = (bag?.clubs || []).filter(c => c && c.enabled !== false);
  const carries = clubs.some(c => Number.isFinite(c.carryYd));
  const h = prefs.defaultPlayingHandicap;
  const index = h?.handicapMethod === 'index' && Number.isFinite(Number(h.handicapIndex)) ? Number(h.handicapIndex) : null;
  const card = backup.player?.preferredCard === 'women' ? 'Women’s card' : backup.player?.preferredCard === 'men' ? 'Men’s card' : '';
  const day = value => new Intl.DateTimeFormat('en-IE', {weekday:'short', day:'numeric', month:'short'}).format(new Date(value)).replace(',', '');
  const handicapLine = index != null ? 'Handicap Index ' + (index < 0 ? '+' + Math.abs(index).toFixed(1) : index.toFixed(1))
    : Number.isFinite(h?.value) ? 'Playing handicap ' + h.value : '';
  return {
    rounds:saved.length, bag:clubs.length > 0, handicap:!!handicapLine,
    lines:[
      saved.length ? saved.length + (saved.length === 1 ? ' round' : ' rounds') + (last ? ', the last on ' + day(last) : '') : 'No saved rounds yet',
      clubs.length ? 'Bag: ' + clubs.length + ' clubs' + (carries ? ' with your distances' : '') : '',
      [handicapLine, card].filter(Boolean).join(' · ')
    ].filter(Boolean)
  };
}
function showRestore() {
  const d = restoreDraft;
  const step = (n, words, first) => '<li'+(first ? '' : ' class="wl-step-line"')+'><b aria-hidden="true">'+n+'</b><span>'+words+'</span></li>';
  let body;
  if (d?.summary) {
    const name = d.backup.player.name, mine = listSavedPlayers(device).find(p => p.name.trim().toLowerCase() === name.trim().toLowerCase());
    let warn = '';
    if (mine) {
      try {
        const book = JSON.parse(playerStorage(device, mine.id)?.getItem(BOOK_KEY) || 'null');
        const count = (book?.rounds || []).filter(r => r.finishedAt || r.startedExplicitly).length;
        if (count) warn = '<p class="wl-warn" role="note">'+alertSvg+'<span>'+esc(name)+' already has '+count+(count === 1 ? ' round' : ' rounds')+' on this phone. Restoring replaces them with the copy.</span></p>';
      } catch {}
    }
    body = '<div class="wl-found"><span class="wl-chip">'+tickSvg+'Copy found</span><b class="wl-found-name">'+esc(name)+'</b>'+
        d.summary.lines.map(l => '<span>'+esc(l)+'</span>').join('')+
        (d.backup.drills ? '<span>Includes drill history'+(mine ? ' · replaces the practice log on this device for '+esc(name) : '')+'</span>' : '')+'</div>'+warn+
      '<button type="button" class="btn gold wl-go" data-restore-go>'+tickSvg+'Restore as '+esc(name)+'</button>'+
      '<button type="button" class="btn wl-quiet" data-restore-not>This is not me</button>';
  } else {
    body = (d?.error ? '<p class="wl-warn" role="alert">'+alertSvg+'<span>'+esc(d.error)+'</span></p>' : '')+
      '<label class="btn gold wl-go wl-pick">Open the copy<input type="file" accept="application/json,.json" data-restore-file hidden></label>';
  }
  content.innerHTML = '<section class="wl-restore" aria-labelledby="restoreTitle">'+
    '<button type="button" class="wl-back" data-restore-back>'+leftSvg+'Back</button>'+
    '<h1 id="restoreTitle">Bring your rounds to this phone</h1>'+
    '<ol class="wl-steps">'+step(1, 'On your old phone: tap your name, then <b>Send a copy</b>', true)+step(2, 'Open that copy on this phone')+step(3, 'Check it is you')+'</ol>'+
    body+'<p class="wl-small">Nothing leaves this phone. The copy is a file you keep.</p></section>';
  content.querySelector('[data-restore-file]')?.addEventListener('change', async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const {readPlayerBackup} = await import('./play/player-backup.js?v=ux-r451268r1');
      const backup = readPlayerBackup(await file.text());
      if (!backup.personal) throw new Error('This is an older copy that can hold several golfers. Sign in first, then use Copy or restore rounds in your profile.');
      restoreDraft = {backup, summary:backupSummary(backup)};
    } catch (error) {
      restoreDraft = {error:error?.message || 'This file is not a copy of your rounds. Nothing was changed.'};
    }
    showRestore();
    content.querySelector('[data-restore-go], [data-restore-file]')?.focus({preventScroll:true});
  });
}
async function restoreFromCopy() {
  const d = restoreDraft;
  if (!d?.backup) return;
  const button = content.querySelector('[data-restore-go]');
  if (button) button.disabled = true;
  try {
    const {restorePlayerBackup} = await import('./play/player-backup.js?v=ux-r451268r1');
    await withProfileChange(() => signIn(d.backup.player.name));
    await restorePlayerBackup(d.backup, {device, storage:playerData(), owner:profile.id});
    // Home's one-shot "Restored: ..." line (J12-10); app.js reads and removes this key.
    try { sessionStorage.setItem(RESTORED_NOTE_KEY, JSON.stringify({rounds:d.summary.rounds, bag:d.summary.bag, handicap:d.summary.handicap})); } catch {}
    restoreDraft = null;
    location.replace(new URL('play/round.html#home', location.href));
  } catch (error) {
    restoreDraft = {...d, summary:d.summary};
    showRestore();
    const warn = document.createElement('p');
    warn.className = 'wl-warn'; warn.setAttribute('role', 'alert');
    warn.textContent = error?.name === 'QuotaExceededError' ? 'There is not enough space on this phone to restore the copy. Nothing was changed.' : (error?.message || 'The copy could not be restored. Nothing was changed.');
    content.querySelector('.wl-found')?.after(warn);
  }
}
const esc = text => String(text ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
function showGuide() {
  function holeCard(hole) {
    const path = '#hole-' + hole.number;
    const cover = 'covers/hole-' + String(hole.number).padStart(2,'0') + '.webp';
    return '<article class="directory-card" data-card-hole="'+hole.number+'">'+
      '<h3><a class="directory-hole" href="'+path+'/tee/'+selectedTee+'" aria-label="Explore hole '+hole.number+', '+hole.name+'"><img alt="" loading="lazy" width="720" height="740" src="'+cover+'">'+
      '<span class="directory-caption"><small>Hole '+hole.number+'</small><span>'+hole.name+'</span></span></a></h3>'+
      '<a class="directory-single" data-open-tee="'+selectedTee+'" href="'+path+'/tee/'+selectedTee+'">'+
      '<span class="directory-single-meta"></span><strong class="directory-length"></strong></a></article>';
  }
  function nine(title, group) {
    return '<section class="guide-nine"><h2>'+title+'</h2><div class="directory-cards">'+group.map(holeCard).join('')+'</div></section>';
  }
  const teeRibbon = '<div class="guide-tee-bar" role="group" aria-label="Select tees">' +
    colours.map(tee => '<button type="button" data-guide-tee="'+tee+'" aria-pressed="'+String(tee === selectedTee)+'"><i class="swatch '+tee+'" aria-hidden="true"></i>'+capitalise(tee)+'</button>').join('') +
    '</div>';
  const compBanner = isCompetitionActive()
    ? '<p class="course-card-basis" role="status">Competition round · 3D terrain and flyovers are unavailable.</p>' : '';
  content.innerHTML = '<section class="guide-directory"><div class="guide-head"><h1>Explore all 18 holes</h1>'+distanceUnits+'</div>'+compBanner+teeRibbon+
    '<div class="guide-nines">'+nine('Front nine',holes.slice(0,9))+nine('Back nine',holes.slice(9))+'</div>'+
    // Mid-round, the 18-hole page keeps a way back to the round and to the player home.
    (hasActiveRound() ? '<div class="guide-return"><button class="btn forest" data-round="1">'+icon('flag')+'Resume round</button>'+
      '<button class="btn" data-tracker>Home</button></div>' : '')+'</section>';
  updateUnits();
}
function showHole(number, mode) {
  const competition = isCompetitionActive();
  holeViewer = mountHoleGuide(content,{
    isCompetitionActive,
    hole:holes[number-1],initialMode:competition && mode==='3d' ? 'satellite' : mode,tee:selectedTee,unit,cardForTee:guideCards(),resuming:hasActiveRound(),competition,
    onTee(next) {
      selectedTee=next;
      if (currentHash().includes('/tee/')) history.replaceState(history.state,'','#hole-'+number+'/tee/'+next);
    },
    onUnit(next) { unit=next; storeSetting('unit',next); }
  });
}
function startRound(number) {
  roundEntryHole = number;
  storeSetting('start-hole',String(number));
  openPlayer(true);
}
function renderPage() {
  document.body.classList.remove('is-welcome-hybrid');
  holeViewer?.destroy();
  holeViewer=null;
  if(dialog.open) dialog.close();
  const hasSavedPlayers = listSavedPlayers(device).length > 0;
  account.querySelector('span').textContent = profile.id ? profile.name : (hasSavedPlayers ? 'Players' : 'Sign in');
  account.setAttribute('aria-label', profile.id ? profile.name + ', account options' : (hasSavedPlayers ? 'Players on this phone' : 'Sign in'));
  account.querySelector('.account-chevron').toggleAttribute('hidden', !profile.id);
  setAccountMenu(false);
  const holePage = /^hole-([1-9]|1[0-8])(?:\/(satellite|plan|3d|ground|sponsor)|\/tee\/(red|green|white|blue))?$/.exec(currentHash());
  if (isGuide()) {
    showGuide();
    if (restoreDirectoryVisit(history.state?.directoryVisit)) return;
  }
  else if (holePage) {
    let mode=holePage[2];
    if (holePage[3]) {
      selectedTee = holePage[3];
    }
    if (mode==='plan' || (mode==='3d' && isCompetitionActive())) {
      mode='satellite';
      history.replaceState(history.state,'','#hole-'+holePage[1]);
    } else if (mode==='sponsor') {
      mode='ground';
      history.replaceState(history.state,'','#hole-'+holePage[1]+'/ground');
    }
    showHole(Number(holePage[1]),mode);
  }
  else if (currentHash() === 'restore') { if (profile.id) { history.replaceState(null,'','#welcome'); showWelcome(); } else showRestore(); }
  else if (currentHash() === 'round' || currentHash() === 'player') {
    const start = currentHash() === 'round';
    if (profile.id) { openPlayer(start); return; }
    history.replaceState(null,'','#welcome');
    showWelcome();
    if (listSavedPlayers(device).length) showGate(start ? 'round' : 'account');
    else if (start) openPlayer(true);
  }
  else showWelcome();
  window.scrollTo(0,0);
}
function showTextSizeSheet() {
  sheetBody.innerHTML = '<div class="sheet-content wl-util-sheet"><div class="dialog-top"><h2 id="dialogTitle">Text size</h2>' + closeButton + '</div>' +
    '<p class="note">Applies across the welcome guide, scorecard and clubhouse.</p>' +
    textSizeControl('sheet') +
    '<button type="button" class="wl-util-done" data-close>Done</button></div>';
  openDialog('gate');
}
function showCreditsSheet() {
  sheetBody.innerHTML = '<div class="sheet-content wl-util-sheet"><div class="dialog-top"><h2 id="dialogTitle">Map credits</h2>' + closeButton + '</div>' +
    '<div class="wl-credits-body">' + mapCredits.replace('<details class="map-credits">', '<div class="map-credits-open">').replace('</details>', '</div>').replace(/<summary>[\s\S]*?<\/summary>/, '') + '</div>' +
    '<button type="button" class="wl-util-done" data-close>Done</button></div>';
  openDialog('gate');
}
function openDialog(kind) {
  dialog.className = kind;
  if (!dialog.open) {
    returnFocus = document.activeElement;
    dialog.showModal();
    setFlagConditions(false);
  }
  dialog.querySelector('[data-close]')?.focus({preventScroll:true});
}
function showGate(intent = 'account') {
  gateIntent = intent;
  const saved = listSavedPlayers(device);
  const destination = sections.find(([key]) => key === intent);
  const players = saved.map(owner => {
    const active = activeWelcomeRound(owner);
    const st = active?.state;
    const line = st ? (st.mode === 'distances' ? 'Competition' : 'Casual') +
      ' · ' + capitalise(st.tee || 'white') + ' tees · Hole ' + st.hole : 'Saved on this phone';
    const title = st ? 'Resume ' + owner.name + '’s round' : 'Continue as ' + owner.name;
    return '<button type="button" class="wl-player" data-pick-player="' + esc(owner.name) + '">' +
      '<span><b>' + esc(title) + '</b><small>' + esc(line) + '</small></span><span aria-hidden="true">→</span></button>';
  });
  const primary = players.shift() || '';
  const choices = players.length ? '<div class="wl-players">' + players.join('') + '</div>' : '';
  const form = '<form data-sign-in novalidate>' +
    '<label class="name-field">Your name<input name="player" type="text" placeholder="e.g. Dan" maxlength="24" autocomplete="given-name" autocapitalize="words" enterkeyhint="go" aria-describedby="signNote" required></label>' +
    '<p class="field-error" role="alert" hidden>Enter a name or play as a new guest.</p>' +
    '<button class="btn forest" type="submit">Continue</button></form>';
  sheetBody.innerHTML = '<div class="sheet-content sign-in wl-choices">' +
    '<div class="dialog-top"><h2 id="dialogTitle">' + esc(destination?.[1] || 'Players on this phone') + '</h2>' + closeButton + '</div>' +
    primary + '<button class="btn ' + (primary ? 'wl-skip' : 'gold') + '" type="button" data-skip>＋ Play as a new guest</button>' +
    '<p class="note">Start a blank card. Existing rounds stay saved.</p>' +
    (primary ? '<details><summary>Switch or add a player</summary>' + choices + form + '</details>' : form) +
    (!profile.id ? '<button type="button" class="wl-link" data-restore>Restore a backup</button>' : '') +
    '<p class="note" id="signNote">Anyone using this browser can open these profiles. Back up your rounds to move phones.</p></div>';
  openDialog('gate');
}
function storageBlocked(value) {
  sheetBody.innerHTML = '<div class="sheet-content sign-in wl-choices">' +
    '<div class="dialog-top"><h2 id="dialogTitle">We can’t save a round yet</h2>' + closeButton + '</div>' +
    '<p class="note" role="alert">Allow site storage in your browser or free up space on your phone, then try again.</p>' +
    '<button type="button" class="btn gold" data-retry>Retry save</button>' +
    '<button type="button" class="btn wl-skip" data-browse>Open course guide</button>' +
    '<p class="note">Explore all 18 holes without scoring.</p></div>';
  sheetBody.querySelector('[data-retry]').onclick = () => {
    // Site permissions can change while this recovery screen is open.
    device = deviceStorage();
    profile = activePlayer(device);
    enterAs(value);
  };
  openDialog('gate');
}
// A null name always requests a fresh guest. Named players keep their own book.
async function enterAs(name) {
  if (entering) return;
  entering = true;
  try {
    const isGuest = name === null;
    const fresh = await withProfileChange(() => {
      const known = new Set(listSavedPlayers(device).map(p => p.id));
      signIn(isGuest ? guestName() : name);
      return !known.has(profile.id);
    });
    if (dialog.open) dialog.close();
    if (sections.some(([key]) => key === gateIntent)) { playerSection(gateIntent); return; }
    if (fresh && !hasActiveRound()) {
      try { sessionStorage.setItem(FIRST_RUN_KEY, JSON.stringify({v:1, player:profile.id, step:'ready', askName:isGuest, draftName:''})); } catch {}
      const dest = new URL('play/round.html', location.href);
      if (gateIntent === 'round' && (roundEntryHole !== 1 || currentHash().startsWith('hole-'))) {
        dest.searchParams.set('start',String(roundEntryHole));
        dest.searchParams.set('tee',selectedTee);
        dest.searchParams.set('card',guideCards()(selectedTee).id);
      }
      dest.hash = 'setup/ready';
      location.assign(dest);
    } else if (gateIntent === 'round' || hasActiveRound()) enterTracker(gateIntent === 'round');
    else location.assign('play/round.html#home');
  } catch {
    entering = false;
    storageBlocked(name);
  }
}
function showSponsorBoard(number) {
  const hole=holes[number-1];
  if (!hole) return;
  sheetBody.innerHTML='<div class="flight-header"><h2 id="dialogTitle">'+hole.name+' \u00b7 Tee board</h2>'+closeButton+
    '</div><div class="enlarged-board-stage"><div class="enlarged-board-frame"></div></div>';
  const frame=sheetBody.querySelector('.enlarged-board-frame');
  const cardForTee=guideCards();
  const board=createSponsorBoard({number,tee:selectedTee,unit,scorecard:cardForTee(selectedTee)});
  frame.append(board);
  openDialog('sponsor-sheet');
  const fit=()=>{board.style.transform='scale('+frame.clientWidth/560+')';};
  fit();
  const observer=new ResizeObserver(fit);
  observer.observe(frame);
  dialog.addEventListener('close',()=>observer.disconnect(),{once:true});
}
async function openFlight(number) {
  if (isCompetitionActive()) return;
  sheetBody.innerHTML = '<div class="flight-header"><h2 id="dialogTitle">'+holes[number-1].name+' \u00b7 3D flyover</h2>'+closeButton+'</div><div class="flight-stage"></div>'+
    '<p class="flight-status" role="status">Loading the hole\u2026</p><div class="flight-foot"><small>Terrain \u00b7 GSI / OPW LiDAR 2011 \u00b7 CC BY 4.0</small><button class="btn forest" data-play disabled>Play flyover</button></div>';
  openDialog('flight');
  const ticket = ++flightTicket;
  const stage = sheetBody.querySelector('.flight-stage'), status = sheetBody.querySelector('[role=status]'), control = sheetBody.querySelector('[data-play]');
  let startWhenReady = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cancelAutoplay = () => { if(document.hidden) startWhenReady=false; };
  const events=new AbortController();
  document.addEventListener('visibilitychange',cancelAutoplay,{signal:events.signal});
  dialog.addEventListener('close',()=>events.abort(),{once:true});
  const current = () => ticket === flightTicket && dialog.open && stage.isConnected;
  function failed(message) {
    if(!current()) return;
    control.disabled = true;
    status.hidden = false;
    status.textContent = message;
  }
  try {
    const {mountFlyover} = await import('./flyover.js?v=ux-r451268r1');
    if (!current()) return;
    flight = mountFlyover(stage, {
      holeNumber:number,
      unit,
      onReady() {
        if(!current()) return;
        control.disabled = false;
        status.hidden = true;
        queueMicrotask(()=>{if (current() && startWhenReady) flight?.play();});
      },
      onPlay(active) {
        if (!current()) return;
        flightPlaying = active;
        if(active) didPlay=true;
        control.textContent = active ? 'Stop flyover' : didPlay ? 'Replay flyover' : 'Play flyover';
      },
      onError:failed
    });
  } catch { failed('The flyover could not load. Close it and try again.'); }
}
content.addEventListener('change', event => {
  if (event.target.name === 'tryStart') {
    content.querySelector('[data-trial="score"]').hidden = !event.target.value.startsWith('hole');
  }
});
content.addEventListener('click', event => {
  const directoryLink=event.target.closest('.directory-card a');
  if (directoryLink && event.button===0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    rememberDirectoryLink(directoryLink);
    return;
  }
  const button = event.target.closest('button');
  if(!button) return;
  if (button.hasAttribute('data-text-size')) chooseTextSize(button);
  else if (button.hasAttribute('data-unit')) { unit=button.dataset.unit;storeSetting('unit',unit);updateUnits(); }
  else if (button.hasAttribute('data-guide-tee')) {
    selectedTee = button.dataset.guideTee;
    for (const a of content.querySelectorAll('.directory-hole')) {
      const card = a.closest('[data-card-hole]');
      if (card) a.setAttribute('href', '#hole-' + card.dataset.cardHole + '/tee/' + selectedTee);
    }
    updateUnits();
  }
  else if (button.hasAttribute('data-fly')) openFlight(Number(button.dataset.fly));
  else if (button.hasAttribute('data-read-board')) showSponsorBoard(Number(button.dataset.readBoard));
  else if (button.hasAttribute('data-trial')) {
    // Stay inside the site. Resume always belongs to the golfer, even if a test is in progress.
    const mode = button.dataset.trial;
    const point = content.querySelector('select[name="tryStart"]')?.value;
    const start = /^(hole([1-9]|1[0-8])|green|water|ob|return|pond)$/.test(point) ? point : 'hole1';
    if (mode === 'jamie' || mode === 'competition' || (mode === 'score' && start.startsWith('hole'))) location.assign('play/?test='+mode+'&trial='+start+'#new-test');
  }
  else if (sections.some(([key]) => key === button.dataset.section)) playerSection(button.dataset.section);
  else if (button.hasAttribute('data-tracker')) location.assign('play/round.html#home');
  else if (button.hasAttribute('data-restore')) navigate('restore');
  else if (button.hasAttribute('data-restore-back')) { restoreDraft = null; navigate('welcome'); }
  else if (button.hasAttribute('data-restore-not')) { restoreDraft = null; showRestore(); content.querySelector('[data-restore-file]')?.focus({preventScroll:true}); }
  else if (button.hasAttribute('data-restore-go')) restoreFromCopy();
  else if (button.hasAttribute('data-open-text-size')) showTextSizeSheet();
  else if (button.hasAttribute('data-open-credits')) showCreditsSheet();
  else if (button.hasAttribute('data-open-demo')) {
    const demo = content.querySelector('#wlDemo');
    if (demo) { demo.open = !demo.open; if (demo.open) demo.scrollIntoView({behavior:'smooth', block:'nearest'}); }
  }
  else if (button.hasAttribute('data-guest')) { gateIntent='round'; roundEntryHole=1; enterAs(null); }
  else if (button.hasAttribute('data-round')) startRound(Number(button.dataset.round));
  else if (button.hasAttribute('data-guide')) {
    const currentHole = /^hole-(\d+)/.exec(currentHash());
    if (currentHole) returnToDirectory(Number(currentHole[1]));
    else navigate('guide');
  }
});
dialog.addEventListener('click', event => {
  const button=event.target.closest('button');
  if (button?.hasAttribute('data-text-size')) chooseTextSize(button);
  else if (event.target===dialog || button?.hasAttribute('data-close')) dialog.close();
  else if (button?.hasAttribute('data-play')) flightPlaying ? flight?.stop() : flight?.play();
  else if (button?.hasAttribute('data-skip')) enterAs(null);
  else if (button?.hasAttribute('data-browse')) { dialog.close(); navigate('guide'); }
  else if (button?.hasAttribute('data-restore')) { dialog.close(); navigate('restore'); }
  else if (button?.hasAttribute('data-pick-player')) enterAs(button.dataset.pickPlayer);
});
dialog.addEventListener('submit', async event => {
  if (!event.target.matches('[data-sign-in]')) return;
  event.preventDefault();
  const input = event.target.elements.player, name = input.value.trim().replace(/\s+/g,' ').slice(0,24);
  if (!name) {
    event.target.querySelector('.field-error').hidden = false;
    input.setAttribute('aria-invalid','true');
    input.focus();
    return;
  }
  await enterAs(name);
});
dialog.addEventListener('close',()=>{
  flightTicket++;
  flight?.destroy();
  flight=null;
  flightPlaying=false;
  didPlay=false;
  if (returnFocus?.isConnected) returnFocus.focus({preventScroll:true});
  setFlagConditions(true);
});
function setAccountMenu(open) {
  accountMenu.hidden = !open;
  if (profile.id) {
    account.setAttribute('aria-controls', accountMenu.id);
    account.setAttribute('aria-expanded', String(open));
  } else {
    account.removeAttribute('aria-controls');
    account.removeAttribute('aria-expanded');
  }
  if (open) {
    document.querySelector('#menuResume').hidden = !hasActiveRound();
    signOutNote.hidden = !hasActiveRound();
    if (signOutNote.hidden) signOut.removeAttribute('aria-describedby');
    else signOut.setAttribute('aria-describedby', signOutNote.id);
  }
}
account.addEventListener('click', () => {
  if (profile.id) setAccountMenu(accountMenu.hidden);
  else showGate('account');
});
document.querySelector('#switchPlayer').addEventListener('click', () => { setAccountMenu(false); showGate('round'); });
signOut.addEventListener('click', () => {
  storeSetting('member', '');
  try { sessionStorage.removeItem('qr-welcome-member'); } catch { /* Older sessions may have no storage. */ }
  profile = {};
  selectedTee = savedGuideTee();
  unit = savedGuideUnit();
  setAccountMenu(false);
  navigate('welcome');
  account.focus({preventScroll:true});
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !accountMenu.hidden) {
    setAccountMenu(false);
    account.focus({preventScroll:true});
  }
});
function dismissAccountMenu(event) {
  if (!accountMenu.hidden && !account.parentElement.contains(event.target)) setAccountMenu(false);
}
document.addEventListener('pointerdown', dismissAccountMenu);
document.addEventListener('focusin', dismissAccountMenu);
window.addEventListener('storage', event => {
  if (event.key && event.key !== MEMBER_KEY && event.key !== PROFILE_KEY &&
      !(profile.id && event.key.endsWith(BOOK_KEY))) return;
  const previousId = profile.id;
  profile = activePlayer(device);
  if (profile.id !== previousId) selectedTee = savedGuideTee();
  unit = savedGuideUnit();
  renderPage();
});
document.querySelector('#brand').addEventListener('click',()=>navigate('welcome'));
window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
window.addEventListener('hashchange',renderPage);
// Returning signed-in golfers landing on the bare root URL go straight into Clubhouse Home when no round is active,
// while explicit #welcome, #guide, #hole-N, or ?walk=1 / ?stay=welcome visits stay on the public Welcome experience.
const searchParams = new URLSearchParams(location.search);
if (profile.id && !hasActiveRound() && !location.hash && searchParams.get('walk') !== '1' && searchParams.get('stay') !== 'welcome') {
  location.replace(new URL('play/round.html#home', location.href).href);
} else {
  renderPage();
}

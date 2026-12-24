import {mapCredits} from './map-credits.js?v=ux-r451290r1';
import {teeTotal, courseDefaults, TEE_COLORS} from './play/tee-cards.js?v=ux-r451290r1';
import {holes, guideScorecard} from './course-guide.js?v=ux-r451290r1';
import {mountHoleGuide} from './guest-viewer.js?v=ux-r451290r1';
import {createSponsorBoard} from './sponsor-board.js?v=ux-r451290r1';
import {roundProgress} from './play/rounds-book.js?v=ux-r451290r1';
import {icon as tileIcon} from './play/ui.js?v=ux-r451290r1';
import {ordinal} from './play/course.js?v=ux-r451290r1';
import {activePlayer, beginGuest, GUEST_KEY, BOOK_KEY, listSavedPlayers, MEMBER_KEY, playerStorage, PREFS_KEY, PROFILE_KEY, readPlayerProfile, signInPlayer, withProfileChange} from './play/player-store.js?v=ux-r451290r1';
import {deviceStorage} from './play/device-storage.js?v=ux-r451290r1';
import {readTextSize, setTextSize, zoomSupported} from './play/looks.js?v=ux-r451290r1';
// A browser Back from setup can bypass the in-app Cancel button.
// Retire only this tab’s draft. Real players and their books live separately.
try { sessionStorage.removeItem(GUEST_KEY); } catch {}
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
    if (fromGuide) dest.searchParams.set('tee', selectedTee);
    if (fromGuide) dest.searchParams.set('card', guideCards()(selectedTee).id);
  }
  dest.hash = active ? 'play' : start ? 'round-setup' : 'home';
  location.assign(dest);
}
import './first-hole-motion.js?v=ux-r451290r1';
import {fetchCourseWeather, isCurrent, refreshInterval} from './course-weather.js?v=ux-r451290r1';

const content = document.querySelector('#content');
const dialog = document.querySelector('#sheet');
const sheetBody = document.querySelector('#sheetBody');
const account = document.querySelector('#account');
const colours = TEE_COLORS;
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
      if (profile.id || key === 'tee') return fallback;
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
const savedGuideUnit = () => readSetting('unit',courseDefaults(profile.preferredCard).unit) === 'm' ? 'm' : 'yd';
function savedGuideTee() {
  const tee = activeWelcomeRound()?.state?.tee || readSetting('tee',null);
  return colours.includes(tee) ? tee : courseDefaults(profile.preferredCard).tee;
}
let unit = savedGuideUnit();
let gateIntent = 'account';
const firstName = name => (name || '').split(' ')[0];
function signIn(name) {
  profile = signInPlayer(device,name);
  unit = savedGuideUnit();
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
  if (start && !hasActiveRound()) {
    // Back from a first setup should reopen that same form for this player.
    try {
      const draft = JSON.parse(sessionStorage.getItem(FIRST_RUN_KEY));
      if (draft?.player === profile.id) {
        const dest = new URL('play/round.html',location.href);
        if (currentHash().startsWith('hole-')) {
          dest.searchParams.set('start',String(roundEntryHole));
          dest.searchParams.set('tee',selectedTee);
          dest.searchParams.set('card',guideCards()(selectedTee).id);
        }
        dest.hash = 'setup/ready';
        location.assign(dest);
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
  const focusLink = card?.querySelector('.hole-link');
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
  const basis = content.querySelector('[data-guide-card]');
  if (basis) basis.textContent = 'Card lengths · ' + activeCard.label + ' · ' + capitalise(selectedTee) + ' tees';
  for (const card of document.querySelectorAll('[data-card-hole]')) {
    const hole = holes[Number(card.dataset.cardHole) - 1];
    const distances = unit === 'yd' ? hole.yards : hole.metres;
    const par = activeCard.pars[hole.number - 1] ?? '\u2014';
    const si = activeCard.indexes[hole.number - 1];
    const singleLink = card.querySelector('.directory-single');
    if (singleLink) {
      singleLink.setAttribute('href', '#hole-' + hole.number + '/tee/' + selectedTee);
      singleLink.dataset.openTee = selectedTee;
      singleLink.querySelector('.directory-single-meta').textContent = 'Par ' + par + (si ? ' · SI ' + si : '');
      singleLink.querySelector('.directory-length').textContent = distances[selectedTee] + ' ' + unit;
      singleLink.setAttribute('aria-label', 'Hole ' + hole.number + (holeTitle(hole) ? ', ' + hole.name : '') +
        ', ' + capitalise(selectedTee) + ' tees, ' + activeCard.label + ', card length ' + distances[selectedTee] +
        (unit === 'yd' ? ' yards' : ' metres') + ', par ' + par + (si ? ', stroke index ' + si : ''));
    }
  }
}
function holeTitle(hole) {
  const ordinalNames = 'First Second Third Fourth Fifth Sixth Seventh Eighth Ninth Tenth Eleventh Twelfth Thirteenth Fourteenth Fifteenth Sixteenth Seventeenth Eighteenth'.split(' ');
  return hole.name === 'The ' + ordinalNames[hole.number - 1] ? '' : hole.name;
}
function guideCards() {
  const round = activeWelcomeRound()?.state;
  let start;
  try { start = JSON.parse(playerData()?.getItem(PREFS_KEY) || '{}').start; } catch {}
  return tee => guideScorecard(tee, start?.cardTee === tee && start.card || profile.preferredCard, round);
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
  const startLabel = activeRound ? 'Resume' + (playingHole ? ' · Hole ' + playingHole : ' round') : 'Play a round';
  const playerLabel = activeRound ? ' aria-label="' + esc(startLabel + ', ' + profile.name) + '"' : '';
  const startAction = '<button type="button" class="btn gold wl-h-cta" data-round="1"' + playerLabel + '>' + startLabel + '</button>';
  const modeName = activeRound?.state?.mode === 'distances' ? 'Competition' : 'Casual';
  const scoreMode = activeRound?.state?.tracking ? 'Track shots' : 'Score only';
  const statusPill = activeRound
    ? '<p class="wl-h-status">' + esc(modeName + ' · ' + capitalise(activeRound.state.tee || 'white') + ' tees · ' + scoreMode) + '</p>'
    : '';
  const exploreAction = '<button type="button" class="wl-h-explore" data-guide><span class="wl-h-explore-l">' +
    icon('map') + 'Explore holes</span></button>';
  const secondary = profile.id ? '<div class="wl-pair"><button type="button" class="wl-h-explore" data-tracker>Home</button>' +
    exploreAction + '</div>' : exploreAction;
  const switchAction = activeRound ? '<button class="wl-switch" data-switch>' + icon('user') + 'Switch player or guest</button>' : '';
  const trust = activeRound ? 'Saved on this phone' : profile.id ? 'Rounds stay on this phone' : 'Free for members · No account · Works without signal';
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
        '<p class="wl-h-sub">Golf Club · Est. 1904</p><p class="wl-h-promise">GPS yardages, a caddie and your scorecard for all 18 holes.</p>' +
        statusPill +
      '</header>' +
      '<div class="wl-h-spacer" aria-hidden="true"></div>' +
      '<div class="wl-h-bottom">' +
        '<div class="wl-h-actions">' + startAction + secondary + switchAction + '</div>' +
        '<p class="wl-h-trust">' + trust + '</p>' +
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
function showRestore() {
  const d = restoreDraft, summary = d?.summary;
  const step = (n, words) => '<li'+(n === 1 ? '' : ' class="wl-step-line"')+'><b aria-hidden="true">'+n+'</b><span>'+words+'</span></li>';
  const picker = '<input type="file" accept="application/json,.json" data-restore-file hidden>';
  const error = d?.error ? '<p class="wl-warn" role="alert">'+alertSvg+'<span>'+esc(d.error)+'</span></p>' : '';
  const review = summary ?
    '<h1 id="restoreTitle" tabindex="-1" aria-describedby="restoreInfo restoreWarning">'+summary.title+'</h1>'+
    d.html + error +
    '<button type="button" class="btn gold wl-go" data-restore-back>Cancel</button>'+
    (!d.error ? '<button type="button" class="btn wl-quiet" data-restore-go>'+esc(summary.action)+'</button>' : '')+
    '<button type="button" class="wl-repick" data-restore-choose>Choose a different file</button>' :
    '<button type="button" class="wl-back" data-restore-back>'+leftSvg+'Back</button>'+
    '<h1 id="restoreTitle">Bring your rounds to this phone</h1>'+
    '<ol class="wl-steps">'+step(1,'On your old phone, open <b>Back up &amp; restore</b> and send a copy.')+
    step(2,'Open that copy on this phone.')+step(3,'Check the player and rounds before restoring.')+'</ol>'+error+
    '<button type="button" class="btn gold wl-go wl-pick" data-restore-choose>Open the copy</button>';
  document.body.classList.toggle('restore-review81',!!summary);
  content.innerHTML = '<section class="wl-restore'+(summary?' restore81':'')+'" aria-labelledby="restoreTitle">'+review+picker+
    '<p class="wl-small">The original backup file stays with you.</p></section>';
  const input = content.querySelector('[data-restore-file]');
  const choose = content.querySelector('[data-restore-choose]');
  choose.onclick = () => { input.value = ''; input.click(); };
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    if (!file) return;
    const valid = () => input.isConnected && currentHash()==='restore' && input.files?.[0]===file;
    for (const b of content.querySelectorAll('button:not([data-restore-back])')) b.disabled = true;
    try {
      const {readPlayerBackup,reviewBackup,reviewContents} = await import('./play/player-backup.js?v=ux-r451290r1');
      const backup = readPlayerBackup(await file.text());
      if (!valid()) return;
      if (!backup.personal) throw new Error('This older file can contain several golfers. Choose a player, then use Back up & restore in Profile & settings.');
      const summary = reviewBackup(backup,device);
      restoreDraft = {backup, summary, html:reviewContents(summary,esc)};
    } catch (error) {
      if (!valid()) return;
      restoreDraft = {error:error?.message || 'This file could not be opened. Nothing was changed.'};
    }
    showRestore();
  });
  if (summary || d?.error) {
    window.scrollTo(0,0);
    (summary ? content.querySelector('#restoreTitle') : choose).focus({preventScroll:!!summary});
  }
}
async function restoreFromCopy() {
  const d = restoreDraft;
  if (!d?.backup || d.busy || d.error) return;
  const button = content.querySelector('[data-restore-go]');
  const stillOpen = () => button?.isConnected && currentHash()==='restore' && restoreDraft === d;
  d.busy = true;
  for (const b of content.querySelectorAll('button')) b.disabled = true;
  try {
    const {restorePlayerBackup} = await import('./play/player-backup.js?v=ux-r451290r1');
    await restorePlayerBackup(d.backup, {device,review:d.summary,stillOpen});
    try { sessionStorage.setItem(RESTORED_NOTE_KEY, JSON.stringify({rounds:d.summary.rounds,bag:d.summary.bag,handicap:d.summary.handicap})); } catch {}
    restoreDraft = null;
    location.replace(new URL('play/round.html#home', location.href));
  } catch (error) {
    if (!stillOpen()) return;
    restoreDraft = {...d, busy:false, error:error?.name === 'QuotaExceededError' ?
      'Storage full. Free up space and choose the file again.' : error?.message || 'The copy could not be restored. Nothing was changed.'};
    showRestore();
  }
}
const esc = text => String(text ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
function showGuide() {
  function holeCard(hole) {
    const path = '#hole-' + hole.number;
    const cover = 'covers/hole-' + String(hole.number).padStart(2,'0') + '.webp';
    return '<article class="directory-card" data-card-hole="'+hole.number+'">'+
      '<a class="directory-single hole-link" data-open-tee="'+selectedTee+'" href="'+path+'/tee/'+selectedTee+'">'+
      '<img alt="" loading="lazy" width="720" height="740" src="'+cover+'">'+
      '<span class="hole-line"><b>Hole '+hole.number+'</b><strong class="directory-length"></strong></span>'+
      (holeTitle(hole) ? '<span>'+esc(hole.name)+'</span>' : '') +
      '<span class="directory-single-meta"></span></a></article>';
  }
  function nine(title, group) {
    return '<section class="guide-nine"><h2>'+title+'</h2><div class="directory-cards">'+group.map(holeCard).join('')+'</div></section>';
  }
  const teeRibbon = '<div class="guide-tee-bar" role="group" aria-label="Select tees">' +
    colours.map(tee => '<button type="button" data-guide-tee="'+tee+'" aria-pressed="'+String(tee === selectedTee)+'"><i class="swatch '+tee+'" aria-hidden="true"></i>'+capitalise(tee)+'</button>').join('') +
    '</div>';
  const compBanner = isCompetitionActive()
    ? '<p class="course-card-basis" role="status">Competition keeps 3D, Ground, slopes and club advice off.</p>' : '';
  content.innerHTML = '<section class="guide-directory"><div class="guide-head"><h1>Explore all 18 holes</h1>'+distanceUnits+'</div>'+compBanner+
    '<div class="guide-selection">'+teeRibbon+'<div role="status" data-guide-card></div></div>'+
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
    hole:holes[number-1],initialMode:competition && mode!=='satellite' ? 'satellite' : mode,tee:selectedTee,unit,cardForTee:guideCards(),resuming:hasActiveRound(),competition,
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
  document.body.classList.remove('is-welcome-hybrid','restore-review81');
  if (currentHash() !== 'restore' || profile.id) restoreDraft = null;
  holeViewer?.destroy();
  holeViewer=null;
  if(dialog.open) dialog.close();
  account.querySelector('span').textContent = profile.id ? profile.name : 'Players';
  account.setAttribute('aria-label', profile.id ? profile.name + ', players on this phone' : 'Players on this phone');
  account.setAttribute('aria-haspopup','dialog');
  account.querySelector('.account-chevron').toggleAttribute('hidden', !profile.id);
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
    if (mode==='plan' || (['3d','ground','sponsor'].includes(mode) && isCompetitionActive())) {
      mode='satellite';
      history.replaceState(history.state,'','#hole-'+holePage[1]);
    } else if (mode==='sponsor') {
      mode='ground';
      history.replaceState(history.state,'','#hole-'+holePage[1]+'/ground');
    }
    showHole(Number(holePage[1]),mode);
  }
  else if (currentHash() === 'players') {
    history.replaceState(null,'','#welcome');
    showWelcome();
    showGate('account');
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
      ' · ' + capitalise(st.tee || 'white') + ' tees · Hole ' + st.hole : 'No active round';
    const current = owner.id === profile.id;
    return '<button type="button" class="wl-player" data-pick-player="' + esc(owner.name) + '"' +
      (current ? ' aria-current="true"' : '') + '><span><b>' + esc(owner.name) + '</b><small>' + esc(line) +
      '</small></span><span class="wl-mark" aria-hidden="true">' + (current ? '✓' : '›') + '</span></button>';
  });
  const choices = players.length ? '<div class="wl-players">' + players.join('') + '</div>' : '';
  const currentRound = profile.id && activeWelcomeRound();
  const resume = currentRound ? '<button type="button" class="btn gold" data-resume-player aria-label="Resume · Hole '+
    currentRound.state.hole+' for '+esc(profile.name)+'">Resume · Hole '+currentRound.state.hole+'</button>' : '';
  const form = '<form data-sign-in novalidate>' +
    '<label class="name-field">Your name<input name="player" type="text" placeholder="e.g. Dan" maxlength="24" autocomplete="given-name" autocapitalize="words" enterkeyhint="go" aria-describedby="signNote" required></label>' +
    '<p class="field-error" role="alert" hidden>Enter a name or play as a new guest.</p>' +
    '<button class="btn forest" type="submit">Continue</button></form>';
  sheetBody.innerHTML = '<div class="sheet-content sign-in wl-choices">' +
    '<div class="dialog-top"><h2 id="dialogTitle">' + esc(destination?.[1] || 'Players on this phone') + '</h2>' + closeButton + '</div>' +
    choices + resume + '<button class="btn ' + (choices ? 'wl-skip' : 'gold') + '" type="button" data-skip>＋ Play as a new guest</button>' +
    '<p class="note">A guest starts a blank card. Existing rounds stay on this phone.</p>' +
    '<details><summary>Add a player</summary>' + form + '</details>' +
    '<p class="note" id="signNote">Anyone using this browser can open these profiles. Back up your data before changing phones.</p>' +
    (profile.id ? '<div class="wl-player-links"><a href="play/round.html#home">Home</a>' +
      '<a href="play/round.html?profile=1#home">Profile &amp; settings</a><button type="button" id="signOut">Sign out</button></div>' :
      '<button type="button" class="wl-link" data-restore>Restore a backup</button>') + '</div>';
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
    if (name === null) {
      const dest = new URL('play/round.html', location.href);
      const visitorUnit = !profile.id ? readSetting('unit',null) : null;
      dest.searchParams.set('guest',beginGuest(device,sessionStorage,visitorUnit));
      if (gateIntent === 'round' && currentHash().startsWith('hole-')) {
        dest.searchParams.set('start',String(roundEntryHole));
        dest.searchParams.set('tee',selectedTee);
        dest.searchParams.set('card',guideCards()(selectedTee).id);
      }
      dest.hash = 'setup/ready';
      if (dialog.open) dialog.close();
      location.assign(dest);
      return;
    }
    const fresh = await withProfileChange(() => {
      const known = new Set(listSavedPlayers(device).map(p => p.id));
      const visitorUnit = !profile.id && readSetting('unit', null);
      signIn(name);
      if (!known.has(profile.id) && ['m','yd'].includes(visitorUnit)) {
        unit = visitorUnit;
        storeSetting('unit',unit);
      }
      return !known.has(profile.id);
    });
    if (dialog.open) dialog.close();
    if (sections.some(([key]) => key === gateIntent)) { playerSection(gateIntent); return; }
    if (fresh && !hasActiveRound()) {
      try { sessionStorage.setItem(FIRST_RUN_KEY, JSON.stringify({v:1, player:profile.id, step:'ready', askName:false, draftName:''})); } catch {}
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
    const {mountFlyover} = await import('./flyover.js?v=ux-r451290r1');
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
  else if (button.hasAttribute('data-restore-go')) restoreFromCopy();
  else if (button.hasAttribute('data-open-text-size')) showTextSizeSheet();
  else if (button.hasAttribute('data-open-credits')) showCreditsSheet();
  else if (button.hasAttribute('data-open-demo')) {
    const demo = content.querySelector('#wlDemo');
    if (demo) { demo.open = !demo.open; if (demo.open) demo.scrollIntoView({behavior:'smooth', block:'nearest'}); }
  }
  else if (button.hasAttribute('data-switch')) { roundEntryHole=1; showGate('account'); }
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
  else if (button?.id === 'signOut') { dialog.close(); signOut(); }
  else if (button?.hasAttribute('data-resume-player')) {
    if (profile.id && activePlayer(device).id === profile.id && hasActiveRound()) enterAs(profile.name);
    else { profile = activePlayer(device); showGate(); }
  }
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
account.addEventListener('click', () => showGate('account'));
function signOut() {
  storeSetting('member', '');
  try { sessionStorage.removeItem('qr-welcome-member'); } catch { /* Older sessions may have no storage. */ }
  profile = {};
  selectedTee = savedGuideTee();
  unit = savedGuideUnit();
  navigate('welcome');
  account.focus({preventScroll:true});
}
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

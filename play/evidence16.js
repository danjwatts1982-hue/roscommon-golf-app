import {clubText} from './fix-sheet.js?v=ux-r451317r1';
import {dayText, esc, icon, plural, yardsIn} from './ui.js?v=ux-r451317r1';
import {distanceExclusionKey} from './iron-pattern-data.js?v=ux-r451317r1';

const firstPage = 6;
const restoredPages = new WeakMap();
const lieNames = {tee:'Tee',fairway:'Fairway',rough:'Rough',sand:'Sand',bunker:'Bunker',trees:'Trees',recovery:'Recovery'};
const statusNames = {full:'Full shot', mishit:'Topped or mishit', partial:'Punch or partial', review:'Needs review', excluded:'Left out', rejected:'Not used'};
const pointStatus = p => p.status || (p.excluded ? 'excluded' : 'full');
const samples = pattern => pattern?.allPoints || pattern?.points || [];
const reviewLink = (clubId, roundId) => 'bag/club/' + clubId + '/review' + (roundId ? '/' + encodeURIComponent(roundId) : '');
const canReview = ctx => !ctx.competitionLocked && !ctx.roundActive;
const reviewable = (pattern, roundId) => (roundId ? pattern?.promptPoints || [] : samples(pattern)).filter(
  p => pointStatus(p) === 'review' && (!roundId || p.roundId === roundId) && distanceExclusionKey(p)
);

// The round receipt only calls attention to new exceptions in that round.
// In My bag, deferred shots and old unconfirmed tags remain available.
function pendingShots(ctx, roundId) {
  if (!canReview(ctx) || !ctx.patterns?.length) return [];
  const active = new Map(ctx.bag.clubs().filter(c => c.enabled !== false && c.group !== 'Putters').map(c => [c.name,c.id]));
  return ctx.patterns.flatMap(pattern => {
    const clubId = active.get(pattern.name);
    if (!clubId) return [];
    return reviewable(pattern, roundId).reverse().map(point => ({clubId, point}));
  });
}

export function reviewPrompt(ctx, roundId) {
  const queue = pendingShots(ctx, roundId);
  if (!queue.length) return '';
  return '<button type="button" class="ev17-prompt" data-go="' + esc(reviewLink(queue[0].clubId, roundId)) + '">' +
    icon('shots') + '<span><b>Review unusual shots</b><small>' + plural(queue.length,'shot') +
    ' left out of your distances</small></span>' + icon('right') + '</button>';
}

// The next step is specific to the club. The spread counts mishits, too,
// so it can reach eight while the total is still based on fewer finishes.
function progress(pattern) {
  const n = pattern.eligibleCount || 0, rounds = pattern.completedRoundCount ?? pattern.roundCount ?? 0;
  const saved = pattern.completedCount ?? n;
  const more = num => (num === 1 ? 'One' : num === 2 ? 'Two' : num === 3 ? 'Three' : num) + ' more full ' + (num === 1 ? 'shot' : 'shots');
  if (n < 3) return {now:n, goal:3, title:n ? more(3-n) : 'Your first total',
    detail:'Confirm the club and mark the finish on 3 full shots. You’ll see the middle distance, including roll.'};
  if (saved < 5) return {now:saved, goal:5, title:n > saved ? 'Finish this round' : more(5-saved),
    detail:(rounds ? 'You’ve used this club in ' + plural(rounds,'saved round') + '. ' : '') +
      'Five consistent full shots over 2 rounds qualify a club for Casual comparisons.'};
  if (rounds < 2) return {now:rounds, goal:2, unit:'rounds', title:'One more round',
    detail:'Record a full shot in another round. Casual total comparisons need 5 consistent shots across at least 2 rounds.'};
  if (!pattern.spreadReady && n < 8) {
    const now = Math.min(8, pattern.spreadShotCount ?? n);
    return {now, goal:8, unit:'finishes', title:'Your shot spread',
      detail:'Eight usable finishes start to show how widely your shots land. Mishits count towards spread, too.'};
  }
  if (n < 10) return {now:n, goal:10, title:more(10-n),
    detail:'At 10 full shots you’ll see the middle 80% of your adjusted totals.'};
  if (n < 30) return {now:n, goal:30, title:more(30-n),
    detail:'At 30 full shots we check consistency before marking this distance Established.'};
  return {now:n,goal:30,title:pattern.established ? 'Established' : 'Check consistency',
    detail:pattern.established ? 'Your finishes give a consistent picture of this club’s distance.' :
      'Your finishes still vary. Check for partial swings or an incorrect club tag.'};
}

export function learningLabel(pattern = {}) {
  if (pattern.reviewCount) return plural(pattern.reviewCount,'shot') + ' to review';
  const step = progress(pattern);
  return step.now >= 30 ? step.now + ' full shots' + (pattern.established ? ' · Established' : '')
    : step.now + ' of ' + step.goal + ' ' + (step.unit || 'full shots');
}

function progressHtml(pattern) {
  const n = pattern.eligibleCount || 0;
  const {now,goal,unit,title,detail} = progress(pattern);
  const number = now >= 30 ? plural(now,'shot') : now + ' of ' + goal;
  const parts = Array.from({length:goal},(_,i) => i < now ? '<i class="filled"></i>' : '<i></i>').join('');
  const consistency = (pattern.completedCount ?? n) >= 5 && n < 30 && (pattern.completedConsistent ?? pattern.consistent) === false ?
    '<p class="ev16-muted">Finishes still vary. Check for a punch, a mishit or a wrong club tag.</p>' : '';
  return '<div class="ev16-row ev16-title"><h2>' + title + '</h2><b>' + number + '</b></div>' +
    '<div class="ev17-progress" role="progressbar" aria-label="Progress in ' + (unit || 'full shots') +
    '" aria-valuenow="' + Math.min(now,goal) + '" aria-valuemin="0" aria-valuemax="' + goal + '">' + parts + '</div>' +
    '<p>' + detail + '</p>' + consistency +
    (pattern.trialReady ? '<p class="ev17-qualified">' + icon('check') + 'Qualifies for Casual total comparisons</p>' : '');
}

function methodHtml(pattern, ctx, club, label) {
  const n = pattern.eligibleCount || 0;
  const carry = Number.isFinite(club.carryYd);
  const source = club.source === 'trackman' ? 'From TrackMan' : carry ? 'Saved in My bag' : 'No carry saved';
  const estimate = !ctx.competitionLocked && ctx.adviceReady && carry && n >= 3 && Number.isFinite(pattern.playingTotal);
  const facts = [
    [3,'Early total', n >= 3],
    [5,'Consistent across 2 rounds', pattern.trialReady],
    [8,'Shot spread', pattern.spreadReady],
    [10,'Middle 80% range', !!pattern.distanceRange],
    [30,'Established distance', pattern.established]
  ];
  return '<details class="ev16-how"><summary>How these distances work</summary>' +
    '<p><b>' + source + '.</b> Carry ends at the first bounce. GPS records the finish, including roll. Those totals never replace your carry.</p>' +
    '<p>We use the middle adjusted total of your full shots. With an even number we average the middle two. We adjust for slope and, where available, wind and temperature' +
    (n ? ' (' + (pattern.weatherCount || 0) + ' of ' + n + ' shots with weather)' : '') + '.</p>' +
    '<p>A shot needs a confirmed club and usable start and finish. We leave out penalties, drops and unreliable positions. Unusual distances stay out until you review them.</p>' +
    '<div class="ev17-milestones">' + facts.map(([num,name,reached]) =>
      '<div><b>' + num + '</b><span>' + name + '</span>' + (reached ? '<span aria-label="Reached">' + icon('check') + '</span>' : '') + '</div>').join('') + '</div>' +
    '<p>For consistency, the middle 80% must span no more than 20% of the median. At least 9 in 10 shots must be within 20% of it. Mishits help show spread. A recovery or partial swing stays separate.</p>' +
    (ctx.competitionLocked ? '' : '<p>Casual can compare totals for two qualifying clubs on an open target. A total can’t tell you if a shot will carry a hazard.</p>') +
    (estimate ? '<p><b>Caddie estimate · ' + label(pattern.playingTotal) + '.</b> ' +
      (pattern.courseWeight < 1 ? 'The estimate combines ' + Math.round(100 * pattern.courseWeight) + '% tracked distance with the ' + (pattern.referenceTotal != null ? 'reference total' : 'saved carry') + '.' : 'The estimate uses the tracked total.') +
      ' With plays-like off or no forecast, it uses the original finishes.</p>' : '') + '</details>';
}

// A decision changes a club's distance preferences. The saved shot is only
// edited by the explicit correction route. Re-find shots by identity after
// recalculation, since their status and even their list position can change.
export function renderEvidence(root, ctx, club, pattern, again) {
  pattern ||= {};
  const view = root.querySelector('.evidence16');
  const body = root.querySelector('.cl-body');
  const unit = ctx.unit === 'm' ? 'm' : 'yd';
  const u = yd => yardsIn(yd, unit);
  const label = yd => Number.isFinite(yd) ? u(yd) + ' ' + unit : '—';
  const n = pattern.eligibleCount || 0, carry = club.carryYd;
  const median = n >= 3 ? pattern.courseMedian : null;
  const range = pattern.distanceRange;
  const hasCarry = Number.isFinite(carry);
  const review = canReview(ctx);
  const rejected = (pattern.rejectedPoints || []).map(p => ({...p,status:'rejected'}));
  const points = [...samples(pattern),...rejected].reverse();
  if (rejected.length) points.sort((a,b) => +new Date(b.date) - +new Date(a.date));
  const outside = Math.max(0,(pattern.seen || 0) - samples(pattern).length);
  const state = restoredPages.get(root);
  const linked = review && ctx.reviewRound != null;
  const queued = linked && !state ? reviewable(pattern,ctx.reviewRound).at(-1) : null;
  const focused = state?.key || distanceExclusionKey(queued);
  const restored = focused ? points.findIndex(p => distanceExclusionKey(p) === focused) : -1;
  let shown = 0;
  let current = review && (state?.open || queued) ? restored : -1;
  let returnTop = state?.returnTop || 0;
  const pointName = p => 'Hole ' + esc(p.hole) + ' · Shot ' + esc(p.number);
  const editable = p => review && distanceExclusionKey(p) && pointStatus(p) !== 'rejected';
  const isManual = p => !!p.review || pointStatus(p) === 'excluded';
  const word = p => statusNames[pointStatus(p)] || 'Not used';
  const adjustments = p => Number.isFinite(p.normal) ? label(p.normal) + ' adjusted for ' +
    (p.weathered ? 'slope, wind and temperature.' : 'slope only. No weather saved.') : '';
  const countRow = (title, count) => '<div class="ev16-row"><span>' + title + '</span><b>' + count + '</b></div>';
  const undo = (i, title='Undo') => '<button type="button" class="ev16-link" aria-label="' + title +
    ' on hole ' + points[i].hole + ', shot ' + points[i].number + '" data-omit="' + i + '">' + title + '</button>';
  const focus = el => el?.focus({preventScroll:true});
  const top = () => { root.scrollTop = 0; if (body) body.scrollTop = 0; };

  function showClub() {
    current = -1;
    view.classList.remove('ev17-check');
    const status = pattern.established ? 'Established' : n >= 10 ? 'Range ready' : n >= 3 ? 'Early result' : n ? 'Building' : 'Getting started';
    const estimate = !ctx.competitionLocked && ctx.adviceReady && hasCarry && n >= 3 && Number.isFinite(pattern.playingTotal) ? pattern.playingTotal : null;
    const warning = !ctx.competitionLocked && hasCarry && Number.isFinite(median) && (carry > median * 1.1 || (estimate != null && carry > estimate));
    const pending = reviewable(pattern);
    const counts = [['Topped or mishit',pattern.mishitCount],['Punch or partial',pattern.partialCount],
      ['Left out by you',pattern.excludedCount],['Awaiting review',pattern.reviewCount],['Other shots not used',outside]];
    const count = pattern.seen ?? points.length;
    const tally = n + ' counted' + (count > n ? ' · ' + (count-n) + ' left out' : '');
    const why = n < 3 ? '' : '<p class="ev16-muted">Median adjusted for calm, level conditions.</p>';
    const link = points.length ? '<button type="button" class="btn btn-gold ev17-main" data-show-shots>' +
      (review ? 'Review ' : 'See ') + (points.length > 1 ? 'all ' : '') + plural(points.length,'shot') + icon('arrowDown') + '</button>' : '';
    view.innerHTML = '<div class="ev16-top"><span class="ev16-kicker">Tracked total</span>' +
      '<strong class="ev17-number">' + (Number.isFinite(median) ? u(median) + ' <small>' + unit + '</small>' : '—') + '</strong>' +
      '<span>' + status + ' · Includes roll</span>' +
      (range ? '<div class="ev16-row ev16-range"><span>Middle 80% of totals</span><b>' + u(range[0]) + '–' + label(range[1]) + '</b></div>' : '') + '</div>' +
      (ctx.competitionLocked ? '<p>Review distances after the competition.</p>' : progressHtml(pattern)) +
      '<div class="ev16-row ev17-carry"><div><span class="ev16-kicker">Carry to first bounce</span><strong>' +
      (hasCarry ? label(carry) : 'Unknown') + '</strong></div>' +
      (!ctx.competitionLocked ? '<button type="button" data-edit>' + (hasCarry ? 'Edit carry' : 'Add carry') + '</button>' : '') + '</div>' +
      (warning ? '<p class="bc-check">Your carry is longer than the ' + (estimate != null && carry > estimate ? 'playing estimate' : 'tracked total') + '. Check the distance and units.</p>' : '') +
      '<section class="ev17-counts"><h2>What counts</h2>' + countRow('Recorded with this club', count) + countRow('Full shots used',n) +
      counts.map(([title,num]) => num ? countRow(title,num) : '').join('') + why + '</section>' +
      (review && pending.length ? '<button type="button" class="ev17-prompt" data-review-first>' +
        icon('shots') + '<span><b>Review unusual shots</b></span>' + icon('right') + '</button>' : '') +
      link + methodHtml(pattern,ctx,club,label) +
      (points.length ? '<div class="ev16-row ev16-count"><b>Shot history</b><span>' + tally + '</span></div>' +
        '<p class="ev16-tip">' + (review ? 'Open any shot to check it, even a mishit that rolled a long way. Your score stays the same.' :
          'You can review these shots after the round.') + '</p><div role="status" class="ev16-notice"></div>' +
        '<div data-evidence-list></div><button type="button" class="ev16-link" data-evidence-more hidden>Show more shots</button>' : '');
    if (points.length) {
      shown = 0;
      showThrough(Math.max(firstPage,state?.shown || 0,restored+1));
    }
  }

  function showThrough(end) {
    const limit = Math.min(points.length,end);
    let html = '';
    for (let i=shown; i<limit; i++) {
      const p = points[i], off = pointStatus(p) !== 'full';
      const when = dayText(p.date,true), place = lieNames[p.lie] || 'Course';
      const direct = editable(p) && !isManual(p) && !off ?
        '<button type="button" class="ev16-link" data-omit="' + i + '">Leave out of distance</button>' : '';
      const correct = review && ctx.correctShot && distanceExclusionKey(p);
      const action = editable(p) || correct ?
        '<button type="button" class="ev17-action" data-check-shot="' + i + '">' +
        (editable(p) ? 'Check this shot' : 'Wrong club or location') + icon('right') + '</button>' : '';
      html += '<div class="ev16-shot' + (off ? ' is-out' : '') + '"><details><summary>' +
        icon(off ? 'shots' : 'check') + '<span><b>' + pointName(p) + '</b><small>' + esc(when) + '</small>' +
        '<small>' + word(p) + '</small></span><b class="ev16-yard">' + label(p.total) + '</b>' + icon('right') + '</summary>' +
        '<div class="ev16-detail"><p>' + place + ' · ' + (Number.isFinite(p.total) ? label(p.total) + ' including roll' : 'No measured finish') + '</p>' +
        (p.reason ? '<p>' + esc(p.reason) + '</p>' : '') + '<p>' + adjustments(p) + '</p>' + action + direct + '</div></details>' +
        (editable(p) && isManual(p) ? undo(i) : '') + '</div>';
    }
    view.querySelector('[data-evidence-list]').insertAdjacentHTML('beforeend',html);
    shown = limit;
    view.querySelector('[data-evidence-more]').hidden = shown >= points.length;
  }

  function checkShot(i) {
    if (!review || !points[i]) return;
    if (current < 0) returnTop = root.scrollTop || 0;
    current = i;
    const p = points[i], status = pointStatus(p), key = distanceExclusionKey(p);
    const others = points.filter(o => o !== p && pointStatus(o) === 'full' && Number.isFinite(o.total));
    const sameLie = others.filter(o => o.lie === p.lie);
    const compared = (sameLie.length ? sameLie : others).slice(0,2);
    const chosen = state?.key === key && state.message;
    const next = chosen && pendingShots(ctx,ctx.reviewRound).find(item =>
      distanceExclusionKey(item.point) !== key && item.point.review !== 'review');
    const choice = (value,title,note) => '<button type="button" class="ev17-choice" data-shot-review="' + value + '"' +
      (value === 'correct' ? '' : ' aria-pressed="' + (p.review === value) + '"') + '><b>' + title + '</b><span>' +
      note + icon('right') + '</span></button>';
    const used = status === 'full' ? 'Counts towards total' : status === 'review' ? 'Left out for now' :
      status === 'mishit' ? 'Miss · Left out of total' : status === 'partial' ? 'Recovery · Left out of total' : 'Left out of total';
    const direct = editable(p) && isManual(p);
    view.classList.add('ev17-check');
    view.innerHTML = '<div class="ev16-row ev17-heading"><h2 tabindex="-1">Check one shot</h2>' +
      '<button type="button" class="ev16-link" data-review-done>' + (chosen ? 'Done' : 'Later') + '</button></div>' +
      '<p class="ev16-muted">' + pointName(p) + ' · ' + esc(dayText(p.date,true)) + '</p>' +
      '<div class="ev16-top"><span class="ev16-kicker">' + esc(club.label || clubText(club.name)) + ' · ' + (lieNames[p.lie] || 'Course') + '</span>' +
      '<div class="ev16-row"><strong class="ev17-number">' + label(p.total) + '</strong><span>Recorded total</span></div>' +
      (compared.length ? '<div class="ev16-row ev17-other"><span>' + (sameLie.length && p.lie === 'fairway' ? 'Other fairway shots' : 'Other finishes') + '</span><b>' +
        compared.map(o => u(o.total)).join(' · ') + ' ' + unit + '</b></div>' : '') +
      '<div class="ev16-row ev17-state"><b>' + used + '</b>' + (direct && !state?.undo ? undo(i) : '') + '</div>' +
      (p.reason ? '<p class="ev16-muted">' + esc(p.reason) + '</p>' : '') + '</div>' +
      '<div class="ev16-notice" role="status" tabindex="-1">' + (chosen ? '<span>' + esc(chosen) + '</span>' +
        (state.undo ? '<button type="button" class="ev16-link" data-review-undo>Undo</button>' : '') : '') + '</div>' +
      (next ? '<button type="button" data-review-next class="btn btn-gold ev17-main">Review next' + icon('arrowRight') + '</button>' : '') +
      (editable(p) ? '<h2>What happened?</h2><p>Only full shots shape your usual distance.</p>' : '') +
      '<div class="ev17-actions">' + (editable(p) ?
        choice('mishit','Topped or mishit','Keep in misses') + choice('partial','Punch or partial','Keep as recovery') +
        choice('full','Full shot','Count this shot') : '') +
        (ctx.correctShot && key ? choice('correct','Wrong club or location','Correct record') : '') + '</div>' +
      '<p class="ev17-safe">Your score stays the same.</p>' +
      (editable(p) ? '<button type="button" class="ev17-later" data-shot-review="review">I’m not sure · Leave for later</button>' : '');
    top();
    focus(view.querySelector(chosen ? '.ev16-notice' : 'h2'));
    const nextButton = view.querySelector('[data-review-next]');
    if (nextButton) nextButton.onclick = () => {
      if (next.clubId !== club.id) ctx.go(reviewLink(next.clubId,ctx.reviewRound));
      else checkShot(points.findIndex(o => distanceExclusionKey(o) === distanceExclusionKey(next.point)));
    };
  }

  function save(i, action, undoing = false) {
    const p = points[i];
    if (!p || !editable(p)) return;
    const key = distanceExclusionKey(p);
    const previous = action.legacy ? {legacy:true,value:!!p.legacyExcluded || pointStatus(p) === 'excluded'} : {value:p.review || null};
    const saved = action.legacy ? ctx.bag.setDistanceExcluded(club.id,key,action.value) :
      ctx.bag.setShotReview(club.id,key,action.value);
    const note = view.querySelector('.ev16-notice');
    if (!saved) {
      note.textContent = 'Could not save this change. Check your bag and try again.';
      note.scrollIntoView({block:'nearest'});
      return;
    }
    const message = undoing ? 'Previous choice restored.' : action.legacy ? (action.value ? 'Left out of this distance.' : 'Exclusion removed.') :
      action.value === null ? 'Automatic checks restored.' : action.value === 'review' ? 'Saved for later.' : statusNames[action.value] + ' saved.';
    const restore = {key,shown,open:current >= 0,returnTop,scrollTop:root.scrollTop || 0,message,undo:undoing ? null : previous};
    ctx.onChange?.();
    restoredPages.set(root,restore);
    try { again(); } finally { restoredPages.delete(root); }
  }

  function goToRow(i, scrollTop) {
    if (i >= shown) showThrough(i+1);
    const row = view.querySelector('[data-evidence-list]')?.children[i];
    if (!row) return;
    if (Number.isFinite(scrollTop)) root.scrollTop = scrollTop;
    focus(row.querySelector('summary'));
    row.scrollIntoView({block:'nearest'});
  }

  view.onclick = e => {
    const button = e.target.closest('button');
    if (!button || !view.contains(button)) return;
    const d = button.dataset;
    if ('showShots' in d) {
      const first = view.querySelector('.ev16-count');
      first?.scrollIntoView({block:'start'});
      focus(view.querySelector('[data-evidence-list] summary'));
    } else if ('evidenceMore' in d) {
      const start = shown;
      showThrough(shown + 12);
      goToRow(start);
    } else if (!review) return;
    else if ('reviewFirst' in d) checkShot(points.findIndex(p => pointStatus(p) === 'review' && distanceExclusionKey(p)));
    else if ('checkShot' in d) checkShot(Number(d.checkShot));
    else if ('reviewDone' in d) {
      const i = current;
      if (linked && ctx.go) {ctx.go('bag/club/' + club.id,{replace:true}); return;}
      showClub();
      goToRow(i,returnTop);
    } else if ('reviewUndo' in d && state?.undo && state.key === distanceExclusionKey(points[current])) {
      save(current,state.undo,true);
    } else if ('omit' in d) {
      const i = Number(d.omit), p = points[i];
      if (p) save(i,p.review ? {value:null} : {legacy:true,value:pointStatus(p) !== 'excluded'});
    } else if (d.shotReview && current >= 0) {
      const p = points[current];
      if (d.shotReview === 'correct') {ctx.correctShot?.(p); return;}
      if (p.review === d.shotReview) {view.querySelector('[data-review-done]')?.click();return;}
      if (['mishit','partial','full','review'].includes(d.shotReview)) save(current,{value:d.shotReview});
    }
  };

  if (current >= 0) checkShot(current);
  else {
    showClub();
    if (state && restored >= 0) {
      view.querySelector('.ev16-notice').textContent = pointName(points[restored]) + ' · ' + state.message;
      goToRow(restored,state.scrollTop);
    }
  }
}

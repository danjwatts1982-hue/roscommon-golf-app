// What a golfer does in the app, as small steps the round scripts share.
// If a redesign moves a button, fix the step here once; the expected answers
// (yardages, scores, clubs, saved data) should not need to change.
'use strict';
const {standAt} = require('./harness');

const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const asPattern = label => typeof label === 'string' ? new RegExp('^\\s*' + escape(label) + '\\s*$') : label;

// Tap a visible button by its words (exact text or a pattern). Looks inside the hole screen too.
async function tap(page, label, {settle = 400, timeout = 8000, last = false} = {}) {
  const all = page.locator('button:visible').filter({hasText: asPattern(label)});
  const button = last ? all.last() : all.first();
  await button.waitFor({state: 'visible', timeout});
  // Taps go to the element itself: sheets slide over the bar while they animate.
  await button.evaluate(el => el.click());
  await page.waitForTimeout(settle);
}

// Sign in from the welcome page (QR landing, D-030). A new golfer lands on the round setup.
async function signIn(page, base, {name = 'Golden'} = {}) {
  await page.goto(base);
  await page.waitForTimeout(1200);
  await page.getByRole('button', {name: 'Sign in', exact: true}).first().click();
  await page.waitForTimeout(500);
  await page.fill('input[name="player"]', name);
  await tap(page, 'Continue', {settle: 2000});
}

// Round setup (D-022, D-024, D-031): round type, how much help, yards, then tee off.
// type: 'Casual' or 'Competition'. comfort: 'Score only', 'Track shots' or 'Caddie as well'.
// before: setup taps made first (round 3 picks Caddie in a casual set-up, then switches to Competition).
async function startRound(page, {type = 'Casual', comfort = 'Caddie as well', before = [], gps = true} = {}) {
  if (gps) await standAt(page, 1, 'tee');
  for (const label of before) await tap(page, label);
  await tap(page, type);
  await tap(page, comfort);
  await tap(page, 'Yards');
  await tap(page, /^\s*Tee off on the 1st/, {settle: 2500});
}

// Everything on the hole screen that must not change.
async function readings(page) {
  return page.evaluate(() => {
    const host = [...document.querySelectorAll('*')].find(e => e.shadowRoot?.getElementById('track'));
    const root = host?.shadowRoot;
    if (!root) return {screen: 'no hole screen'};
    const $ = id => root.getElementById(id);
    const txt = el => el && !el.closest('[hidden]') ? el.textContent.replace(/\s+/g, ' ').trim() : null;
    const caddie = $('quickCaddie88');
    const shown = el => el && !el.hidden && el.getClientRects().length > 0;
    return {
      hole: txt($('hole')),
      front: txt($('front')), centre: txt($('mid')), back: txt($('backY')),
      centreLabel: txt($('unit')), plays: shown($('plays')) ? txt($('plays')) : null,
      caddie: shown(caddie) ? {
        club: caddie.dataset.club || null,
        aim: txt(caddie.querySelector('.teeAim90')),
        notes: [...(caddie.querySelector('.teeRisk88')?.children || [])].map(e => e.textContent.trim()).join(' · ') || null
      } : null,
      next: txt($('track'))
    };
  });
}

// The saved records for this golfer: the round book, exactly as stored on the phone.
async function savedRounds(page) {
  return page.evaluate(() => {
    const key = Object.keys(localStorage).find(k => k.endsWith('.roscommon.shot-tracking.rounds.v2'));
    return key ? JSON.parse(localStorage.getItem(key)) : null;
  });
}

// On the green after tracking: choose the putts and their lengths, then save the hole.
async function holeOut(page, {putts, first, second, third}) {
  await tap(page, String(putts));
  if (first) await tap(page, first);
  // The second putt's lengths come after the first putt's; some words appear in both.
  if (second) await tap(page, second, {last: true});
  // Since 45.12.41 a third putt has its own row of lengths (D-026); it comes last.
  if (third) await tap(page, third, {last: true});
  await tap(page, /^\s*Save (hole|\d+ ·)/, {settle: 1200});
}

// Score-only play: tap the score, then save and move on.
async function scoreHole(page, score) {
  await tap(page, new RegExp('^\\s*' + score + '\\s*(Eagle|Birdie|Par|Bogey|Double|Dbl|Triple)'));
  await tap(page, new RegExp('^\\s*Save ' + score), {settle: 1200});
}

// End the round from the card, keeping the holes played.
async function finishRound(page) {
  await tap(page, 'Card', {settle: 1200});
  await tap(page, 'Save or exit');
  await tap(page, /^\s*Finish round/, {settle: 1200});
  await tap(page, /^\s*Save (partial )?round/, {settle: 2000});
}

// Words on screen, for checks such as the finished-round summary.
async function screenText(page, selector = 'body') {
  return (await page.locator(selector).first().innerText()).replace(/\s*\n+\s*/g, ' | ').trim();
}

async function track(page) {
  const button = page.locator('#track');
  await button.evaluate(el => el.click());
  await page.waitForTimeout(800);
}

module.exports = {tap, signIn, startRound, readings, savedRounds, track, holeOut, scoreHole, finishRound, screenText, standAt};

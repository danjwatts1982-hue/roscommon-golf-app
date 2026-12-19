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

async function signIn(page, base, {name = 'Golden', comfort, card = 'Men’s card', tee = 'White'}) {
  await page.goto(base + '#player');
  await page.waitForTimeout(1200);
  // Yards everywhere (D-031: one setting carries through).
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  await page.getByRole('button', {name: 'Yards'}).click();
  await page.getByRole('button', {name: 'Golfer profile'}).click();
  await page.waitForTimeout(500);
  await page.fill('input[placeholder="e.g. Dan"]', name);
  await tap(page, 'Continue', {settle: 1200});
  await tap(page, comfort);
  await tap(page, new RegExp(escape(card)));
  await tap(page, new RegExp('^\\s*' + tee[0] + '\\s*' + tee + '\\s*$'));
  await tap(page, 'Continue', {settle: 800});
}

async function startRound(page, {type = 'Casual round', gps = true} = {}) {
  if (gps) {
    await standAt(page, 1, 'tee');
    await tap(page, 'Use my location', {settle: 800});
  } else await tap(page, 'Keep score without GPS', {settle: 800});
  await tap(page, type);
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
async function holeOut(page, {putts, first, second}) {
  await tap(page, String(putts));
  if (first) await tap(page, first);
  // The second putt's lengths come after the first putt's; some words appear in both.
  if (second) await tap(page, second, {last: true});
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

// Golden round 5: editing shots after the round is finished (D-021).
// Two tracked holes, the round is finished, then from Rounds the golfer changes the
// club for the drive on the 1st and adds a putt. The saved round must show the edits.
const shotList = page => page.locator('button:visible').allInnerTexts()
  .then(all => all.map(t => t.replace(/\s+/g, ' ').trim()).filter(t => /^\d+ ?\S.* \d+ yd$/.test(t) && !/·/.test(t)));

module.exports = {
  id: '5-edit-after-finish',
  title: 'Edit shots after finishing a round',
  async play({app, phone, base, check, note}) {
    const page = phone.page;
    await app.signIn(page, base, {comfort: /^Track my shots too/});
    await app.startRound(page, {type: 'Casual round'});

    await check('h1 tee');
    await app.track(page);
    await phone.advance(4); await app.standAt(page, 1, 'fairway');
    await check('h1 fairway');
    await app.track(page);
    await phone.advance(3); await app.standAt(page, 1, {from: 'green', to: 'front', t: .3}, {settle: 1000});
    await app.track(page);
    await app.holeOut(page, {putts: 2, first: '20 ft', second: 'Tap-in'});

    await phone.advance(3); await app.standAt(page, 2, 'tee', {settle: 1500});
    await check('h2 tee');
    await app.track(page);
    await phone.advance(4); await app.standAt(page, 2, 'fairway', {settle: 1000});
    await check('h2 fairway');
    await app.track(page);
    await phone.advance(3); await app.standAt(page, 2, {from: 'green', to: 'front', t: .5}, {settle: 1000});
    await app.track(page);
    await app.holeOut(page, {putts: 2, first: '12 ft', second: 'Tap-in'});

    await phone.advance(2);
    await app.finishRound(page);

    // Later: open the saved round and fix the 1st.
    await phone.advance(60);
    await app.tap(page, 'Rounds', {settle: 1500});
    await app.tap(page, /^\s*Sat 20 Jun/, {settle: 1500});
    await app.tap(page, 'Edit', {settle: 2000});
    await app.tap(page, 'Card', {settle: 1200});
    await page.getByRole('button', {name: /^1st hole, score/}).click();
    await page.waitForTimeout(1200);
    await app.tap(page, /^\s*Edit shots \(\d+\)/, {settle: 1500});
    note('h1 shots before edit', await shotList(page));
    await app.tap(page, /^\s*1\s*Driver/, {settle: 800});
    await app.tap(page, 'Change club', {settle: 1000});
    await app.tap(page, '3W', {settle: 1000});
    await page.getByRole('button', {name: 'More putts'}).click();
    await page.waitForTimeout(800);
    note('h1 shots after edit', await shotList(page));
    await page.getByRole('button', {name: 'Done with shots'}).click();
    await page.waitForTimeout(1500);
  }
};

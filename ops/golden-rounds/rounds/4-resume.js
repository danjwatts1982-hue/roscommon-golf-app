// Golden round 4: resuming mid-round. Hole 1 is played, the drive on hole 2 is tracked,
// then the browser tab is closed. The app is opened again from the welcome page and the
// round must carry on from the same shot on the 2nd.
module.exports = {
  id: '4-resume',
  title: 'Resume a round mid-hole after closing the browser',
  async play({app, phone, base, check, note}) {
    let page = phone.page;
    await app.signIn(page, base, {comfort: /^Caddie as well/});
    await app.startRound(page, {type: 'Casual round'});

    await app.track(page);
    await phone.advance(4); await app.standAt(page, 1, 'fairway');
    await app.track(page);
    await phone.advance(3); await app.standAt(page, 1, {from: 'green', to: 'front', t: .3}, {settle: 1000});
    await app.track(page);
    await app.holeOut(page, {putts: 2, first: '20 ft', second: 'Tap-in'});

    await phone.advance(3); await app.standAt(page, 2, 'tee', {settle: 1500});
    await check('h2 tee before closing');
    await app.track(page);
    await phone.advance(4); await app.standAt(page, 2, 'fairway', {settle: 1000});
    await check('h2 fairway before closing');

    // The phone kills the browser. Ten minutes later the golfer opens the app again.
    await phone.advance(10);
    await phone.reopen(base + '#welcome');
    page = phone.page;
    note('welcome offers', (await page.locator('button:visible').allInnerTexts())
      .map(t => t.replace(/\s+/g, ' ').trim()).filter(t => /resume/i.test(t)));
    await app.tap(page, /^\s*Resume on the 2nd/, {settle: 2500});
    await app.standAt(page, 2, 'fairway', {settle: 1200});
    await check('h2 fairway after resuming');
    await app.track(page);
    await phone.advance(3); await app.standAt(page, 2, {from: 'green', to: 'front', t: .5}, {settle: 1000});
    await check('h2 on green after resuming');
    await app.track(page);
    await app.holeOut(page, {putts: 2, first: '12 ft', second: '3 ft'});

    await phone.advance(2);
    await app.finishRound(page);
  }
};

// Golden round 1: a casual round with shot tracking, Caddie and plays-like on.
// Three holes played tee to green on fixed GPS positions, then the round is finished.
module.exports = {
  id: '1-casual-tracking',
  title: 'Casual round with tracking (Caddie on)',
  async play({app, phone, base, check}) {
    let page = phone.page;
    await app.signIn(page, base);
    await app.startRound(page, {type: 'Casual', comfort: 'Caddie as well'});

    // Hole 1, par 4: drive, wedge to the green, two putts.
    await check('h1 tee');
    await app.track(page);
    await phone.advance(4); await app.standAt(page, 1, 'fairway');
    await check('h1 fairway');
    await app.track(page);
    await phone.advance(3); await app.standAt(page, 1, {from: 'green', to: 'front', t: .3}, {settle: 1000});
    await check('h1 on green');
    await app.track(page);
    await app.holeOut(page, {putts: 2, first: '20 ft', second: 'Tap-in'});

    // Hole 2, par 4: drive, approach, two putts.
    await phone.advance(3); await app.standAt(page, 2, 'tee', {settle: 1500});
    await check('h2 tee');
    await app.track(page);
    await phone.advance(4); await app.standAt(page, 2, 'fairway', {settle: 1000});
    await check('h2 fairway');
    await app.track(page);
    await phone.advance(3); await app.standAt(page, 2, {from: 'green', to: 'front', t: .5}, {settle: 1000});
    await check('h2 on green');
    await app.track(page);
    await app.holeOut(page, {putts: 2, first: '12 ft', second: 'Tap-in'});

    // Hole 3: drive, a shot from halfway, one from short of the green, then three putts.
    await phone.advance(3); await app.standAt(page, 3, 'tee', {settle: 1500});
    await check('h3 tee');
    await app.track(page);
    await phone.advance(4); await app.standAt(page, 3, 'fairway', {settle: 1000});
    await check('h3 fairway');
    await app.track(page);
    await phone.advance(3); await app.standAt(page, 3, {from: 'front', to: 'fairway', t: .15}, {settle: 1000});
    await check('h3 short of green');
    await app.track(page);
    await phone.advance(2); await app.standAt(page, 3, {from: 'green', to: 'front', t: .4}, {settle: 1000});
    await app.track(page);
    await app.holeOut(page, {putts: 3, first: '30+ ft', second: '6 ft', third: 'Tap-in'});

    await phone.advance(2);
    await app.finishRound(page);
  }
};

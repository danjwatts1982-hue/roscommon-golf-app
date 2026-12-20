// Golden round 3: a competition round. Tracking only: no Caddie, no plays-like (D-024).
// The golfer has chosen "Caddie as well" in their profile; competition must still hide it.
module.exports = {
  id: '3-competition',
  title: 'Competition round (Caddie and plays-like locked)',
  async play({app, phone, base, check}) {
    const page = phone.page;
    await app.signIn(page, base);
    // Caddie chosen first in a casual set-up; Competition must take it away.
    await app.startRound(page, {before: ['Casual', 'Caddie as well'], type: 'Competition', comfort: 'Track shots'});

    await check('h1 tee');
    await app.track(page);
    await phone.advance(4); await app.standAt(page, 1, 'fairway');
    await check('h1 fairway');
    await app.track(page);
    await phone.advance(3); await app.standAt(page, 1, {from: 'green', to: 'front', t: .3}, {settle: 1000});
    await check('h1 on green');
    await app.track(page);
    await app.holeOut(page, {putts: 2, first: '12 ft', second: 'Tap-in'});

    await phone.advance(3); await app.standAt(page, 2, 'tee', {settle: 1500});
    await check('h2 tee');
    await app.track(page);
    await phone.advance(4); await app.standAt(page, 2, 'fairway', {settle: 1000});
    await check('h2 fairway');
    await app.track(page);
    await phone.advance(3); await app.standAt(page, 2, {from: 'green', to: 'front', t: .5}, {settle: 1000});
    await check('h2 on green');
    await app.track(page);
    await app.holeOut(page, {putts: 1, first: '6 ft'});

    await phone.advance(2);
    await app.finishRound(page);
  }
};

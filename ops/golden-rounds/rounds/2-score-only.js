// Golden round 2: a casual round, score only (no shot tracking, no Caddie).
// Distances on fixed GPS positions, a score tapped on each green, then finished.
module.exports = {
  id: '2-score-only',
  title: 'Score-only casual round',
  async play({app, phone, base, check}) {
    const page = phone.page;
    await app.signIn(page, base, {comfort: /^Distances and score/});
    await app.startRound(page, {type: 'Casual round'});

    await check('h1 tee');
    await phone.advance(4); await app.standAt(page, 1, 'fairway');
    await check('h1 fairway');
    await phone.advance(4); await app.standAt(page, 1, 'green');
    await check('h1 green centre');
    await app.scoreHole(page, 5);

    await phone.advance(3); await app.standAt(page, 2, 'tee', {settle: 1500});
    await check('h2 tee');
    await phone.advance(4); await app.standAt(page, 2, {from: 'tee', to: 'fairway', t: .5});
    await check('h2 halfway to fairway');
    await phone.advance(6); await app.standAt(page, 2, 'front');
    await check('h2 front edge');
    await app.scoreHole(page, 4);

    await phone.advance(3); await app.standAt(page, 3, 'tee', {settle: 1500});
    await check('h3 tee');
    await phone.advance(4); await app.standAt(page, 3, 'fairway');
    await check('h3 fairway');
    await phone.advance(4); await app.standAt(page, 3, 'back');
    await check('h3 back edge');
    await app.scoreHole(page, 6);

    await phone.advance(2);
    await app.finishRound(page);
  }
};

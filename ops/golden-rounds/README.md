# Golden rounds

Five scripted rounds that play the app the way a golfer does, on fixed GPS positions, and check that nothing important has changed. They are replayed on every build and on every pull request before Daniel sees it (charter, Gate 2; decision D-098).

## Run them

From the repository root, in one command:

```
node ops/golden-rounds/run.js
```

Every round prints `PASS` or `FAIL` with what differed, and the command exits with 0 only if all five pass. The whole set takes about three minutes.

Where Playwright and Chromium are already installed (as in the agents' cloud sessions) nothing else is needed. First time on a new machine, install the headless browser once:

```
cd ops/golden-rounds && npm install && npx playwright install chromium
```

Other ways to run:

| Command | What it does |
| --- | --- |
| `node ops/golden-rounds/run.js 4-resume` | Only the rounds whose name starts with this |
| `node ops/golden-rounds/run.js --repeat 2` | Plays each round twice and checks the two runs agree (proves the rounds are repeatable) |
| `node ops/golden-rounds/run.js --update` | Records today's answers as the new expected ones. Only with Daniel's yes: this changes what "right" means |

When a round fails, its full result is written to `ops/golden-rounds/last-run/<round>.json` (not committed) so it can be compared with `expected/<round>.json`.

## The five rounds

| Round | What the golfer does | What it protects |
| --- | --- | --- |
| `1-casual-tracking` | Signs in from the welcome page, sets up Casual, "Caddie as well", yards. Holes 1 to 3 tracked tee to green, putts and every putt length entered, round finished | Front, centre, back and plays-like yardages; the Caddie's club, aim and notes on each tee; the next club offered; scores, putts and the saved round |
| `2-score-only` | Casual, "Score only". Holes 1 to 3, yardages read at the tee, fairway and green edges, a score tapped on each hole, round finished | Yardages without tracking; no Caddie or plays-like shown; score-only totals and the saved round |
| `3-competition` | "Caddie as well" picked in a casual set-up first, then switched to Competition, "Track shots". Holes 1 and 2 tracked | Caddie and plays-like stay locked (D-024); yardages; scores and the saved round |
| `4-resume` | Casual, "Caddie as well". Hole 1 played, drive tracked on the 2nd, then the browser tab is closed. Ten minutes later the app is opened from the welcome page and the round resumed | "Resume on the 2nd" is offered; the round carries on from the same shot with the same numbers; the finished round |
| `5-edit-after-finish` | Casual, "Track shots" (no Caddie). Two holes, round finished, then from Rounds the drive on the 1st is changed to 3-wood and a putt is added | The edit screen's shot list before and after, and the saved round after editing (D-021) |

The expected answers were recorded on Release 45.12.41 (`main` at #8).

Each expected result (`expected/<round>.json`) holds:

- `checkpoints`: what the hole screen showed at each scripted spot: hole, front, centre, back, plays-like, the Caddie's pick (club, aim, notes) and the words on the Track button.
- `scorecard`: a short readable card: score, putts, putt lengths and each shot's club and lie, per hole, and the total.
- `saved`: the round book exactly as stored on the phone (positions rounded to six decimal places).
- `pageErrors`: any JavaScript error the page threw. A new error fails the round.

## How they stay repeatable

`harness.js` removes everything that could change from one run to the next:

- **Clock** fixed at Saturday 20 June 2026, 09:00 Irish time, moved on by set minutes between shots.
- **GPS** replaced by scripted fixes (±4 m) at exact points on each hole: the white tee, the mapped fairway point, the green's front, centre and back, or a fraction of the way between two of those.
- **Weather** always overcast, 12 °C, wind 10 mph from 240° (WSW). Every other outside request (map tiles, satellite) is blocked.
- **Random numbers and IDs** come from a fixed seed, so saved round IDs are the same every run.
- **Phone**: a 390 × 844 touch screen in Irish English, yards, men's card, white tees, no service worker.

## When a round fails

1. Read the lines under `FAIL`. Each says where the difference is, for example `checkpoints › h2 tee › caddie › club: expected "Driver", got "3W"`.
2. If the change was not intended, it is a regression: the pull request should not be approved.
3. If the change was intended (a new Caddie rule Daniel approved, say), the expected answers are re-recorded with `--update` in that pull request, and the pull request says which numbers moved and why.
4. If a redesign only moved a button, the fix is in `app.js` (the shared golfer steps). The expected answers should not change.

## What is and is not covered

The rounds read numbers and words, not pixels: the maps, satellite, 3D views, flyovers and Explore all 18 holes are not touched or checked (charter, "Never touch"). Only holes 1 to 3 are played, on the white tees with the app's typical starting bag.

## Files

| File | Purpose |
| --- | --- |
| `run.js` | Plays the rounds and compares, records or repeats |
| `harness.js` | Local web server, headless phone, fixed clock, GPS, weather and random numbers |
| `app.js` | The golfer's steps (sign in from the welcome page, set up and start a round, track, putt, score, finish) and what is read off the screen |
| `rounds/*.js` | The five scripted rounds |
| `expected/*.json` | The recorded answers each run is compared with |

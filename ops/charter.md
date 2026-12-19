# Charter: Roscommon golf app build phase

Every agent reads this file, then `decisions.md`, at the start of every run. If anything you are asked to do conflicts with either file, stop and flag it to Daniel instead of doing it.

## Goal

Take the app from Release 45.12.13 to a hardened, all-18-holes app in the new design system, used on the course at Roscommon Golf Club on an Android phone (Oppo) through the phone's web browser. Then move to the weekly run model.

## Scope

**In scope:** the new design system and storyboards coded across every journey; holes 1 to 18 on the latest round layout; finishing a round and the round story; scorecard, Stats and Bag; then Pro features wave by wave.

**Out of scope for now:** selling to clubs, payments, accounts and cloud sync, the watch experiment, courses other than the Castleknock single-hole trial.

**Never touch:** the maps, satellite and 3D views, the flyovers, and Explore all 18 holes. They are good as they are.

## Who does what

| Team | Role | Owns | May decide |
| --- | --- | --- | --- |
| Daniel | Approver | Scope, priorities, both gates | Everything |
| Central | Programme lead | Wave plan, backlog, dashboard | Order of work inside an approved wave |
| Central | Art and UX director | Design system, storyboards for every pod | Look and feel; signs off visuals before Daniel sees them |
| Central | Competitor analyst | Benchmarks against Arccos, Garmin Golf, 18Birdies, Hole19 | Nothing: proposes up to 3 ideas a week |
| Central | Integrator and release QA | Merging, golden rounds, release stamp | Pass or fail on the golden rounds |
| Clubhouse pod | Builder and tester | Home, sign-in, round setup, navigation | Nothing outside its area |
| Round pod | Builder and tester | Holes, Caddie, Track, plays-like | Nothing outside its area |
| Card and insight pod | Builder and tester | Scorecard, finish, round story, Stats, Bag | Nothing outside its area |
| Pro pod (Wave 4) | Builder and tester | Pro features | Nothing outside its area |

Pods build only to signed-off storyboards and never set their own styles. Two pods never edit the same files.

## What agents may do

| Tier | Rule | Examples |
| --- | --- | --- |
| Green | Do it without asking | Test, review, report, propose backlog items, write release notes |
| Amber | Needs Daniel's yes | Any code change, a new feature, anything that touches a decision in `decisions.md` |
| Red | Never | Change the live QR link testers use; touch maps, satellite or 3D; delete files or saved rounds; contact anyone; push straight to `main` |

## Gates

1. **Gate 1, design sign-off:** Daniel approves each wave's storyboards and acceptance criteria before builders pick them up.
2. **Gate 2, release to testers:** Daniel promotes a build to the QR link only after it passes the golden rounds and the director's visual check.
3. **Wave exit:** human testers confirm the wave's exit criteria on the course.

## Definition of ready

A storyboard reference, acceptance criteria, the area of the app it touches, and no conflict with `decisions.md`.

## Definition of done

Matches the storyboard; passes every golden round; colours come from `tokens.css`; release notes written; release stamp bumped by the integrator.

## How a run works

1. Read `ops/charter.md`, then `ops/decisions.md`, then the backlog.
2. Do one piece of work on your own branch, named after the backlog item (for example `w0-05-split-app-js`).
3. Before stopping, write what you did and found: update the backlog item, add any issue to `ops/issues.md`, and update your row on the dashboard.
4. Never merge to `main`. The integrator opens a pull request; Daniel approves it.

## Rhythm

Agents wake daily; the competitor analyst weekly. Daniel spends about 15 minutes on Tuesday (designs) and Friday (releases).

## Reporting

In every status or RAG report, anything done is shown in blue, consistently across pills, bars and boxes.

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
| Central | Art and UX director | Design system and `tokens.css`, storyboards for every pod, the journey leads' work | Look and feel; signs off visuals before Daniel sees them |
| Central | Casual golf journey lead (UX) | The casual golfer's journeys end to end, with the pods | Nothing: finds friction and proposes fixes |
| Central | Competition golf journey lead (UX) | The competition golfer's journeys end to end, with the pods | Nothing: finds friction and proposes fixes |
| Central | Competitor analyst | Benchmarks against Arccos, Garmin Golf, 18Birdies, Hole19 | Nothing: proposes up to 3 ideas a week to the journey leads |
| Central | Integrator and release QA | Merging, golden rounds, release stamp | Pass or fail on the golden rounds |
| Clubhouse pod | Builder and tester | Home, sign-in, round setup, navigation | Nothing outside its area |
| Round pod | Builder and tester | Holes, Caddie, Track, plays-like | Nothing outside its area |
| Card and insight pod | Builder and tester | Scorecard, finish, round story, Stats, Bag | Nothing outside its area |
| Pro pod (Wave 4) | Builder and tester | Pro features | Nothing outside its area |

Pods build only to signed-off storyboards and never set their own styles. Two pods never edit the same files: `ownership.md` says which pod owns each file. Each pod has a builder (the only agents that change app code) and a tester (reports only).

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

1. Read `ops/charter.md`, then `ops/decisions.md`, then `ops/ownership.md`, then the backlog.
2. Do one piece of work on your own branch, named after the backlog item (for example `w0-05-split-app-js`).
3. Before stopping, write what you did and found: update the backlog item, add each finding to the dashboard's Issues list (`data/team/issues`), and update your row on the dashboard.
4. Never merge to `main`. A builder opens a pull request; Daniel approves and merges it.

## Rules so teams don't collide

1. **One owner per file.** A builder changes only files its pod owns in `ownership.md`. For anything else, it files a request for the owning pod and waits.
2. **Check before starting.** Before changing a file, a builder lists the files in every open pull request (`gh api repos/<owner>/<repo>/pulls/<n>/files`). If any of its files is already changed there, it waits.
3. **One builder at a time until the big files are split.** Until W0-05 (`play/app.js`) and W0-06 (`play/shell.css`) are merged, only one builder works at a time. After that, each pod builds in its own files.
4. **Findings go on the dashboard, not into a shared file.** One record per finding in `data/team/issues`: id, found_by, date, pod, screen, journey, steps, what was seen, severity (Blocker, Annoying, Polish), status (New, Triaged, In backlog, Fixed, Won't fix), and a screenshot or report link. `ops/issues.md` is no longer added to.
5. **One route from finding to fix.** Finding → programme lead triage → backlog item marked Proposed, with its owning pod → Daniel's yes → builder → pod tester and golden rounds → Daniel's merge.
6. **Visible changes start as a storyboard.** The director draws or signs it off, then Daniel approves it at Gate 1 on Tuesday.
7. **Decisions are written down first.** Only the programme lead adds to `ops/decisions.md`, after Daniel decides. A brief may cite only a decision ID that is already in the log.

## Rhythm (Europe/Dublin)

| When | Who | Does |
| --- | --- | --- |
| Daily 07:39 | Programme lead | Triages findings into backlog items, plans the day, updates Daniel's decisions |
| Mon, Wed, Fri 08:15 | Casual and competition journey leads | Walk their journeys on the latest `main`; file findings |
| Daily 09:37 | Builder (one at a time in Wave 0; from Wave 1, Clubhouse 09:37, Round 10:37, Card 11:37) | One approved item; opens a pull request |
| Mon to Fri, 13:07 / 13:37 / 14:07 | Clubhouse, Round, Card pod testers | Test new pull requests in their area; label sweep; edge-case holes |
| Mon and Thu 15:37 | Art and UX director | Turns findings into storyboards; signs off pod storyboards before Daniel's Tuesday look |
| Daily 17:38 | Integrator and release QA | Golden rounds on open pull requests |
| Mon 11:15 | Competitor analyst | Benchmark; up to 3 ideas to the journey leads |

Daniel spends about 15 minutes on Tuesday (designs) and Friday (releases).

## Testing that every pod tester runs

- **Label sweep:**
  - **Screens:** the welcome page, Home, each setup step, the scorecard, Stats, Bag, and every hole in Plan view (on the tee and mid-fairway).
  - **Settings:** 360 px and 412 px wide, all three text sizes, metres and yards, casual and competition.
  - **Flags:** any two visible labels, chips, buttons or map tags that overlap; text cut off at its box; anything off the screen.
- **Edge-case holes**, rotating through all 18 holes:
  - stopping and resuming (reload, lock, loss of signal)
  - going back several holes to edit a score, a shot, a ball position or a club
  - putting, with putt distances (D-026)
  - scoring: pick-up, penalty, provisional, a skipped hole
  - clubs hit
  - competition locks (D-024)
  - finishing and fixing holes later (D-021)
  - switching units, text size or tees mid-round
- Every broken or awkward step becomes a finding. Once Daniel confirms the right behaviour, the integrator adds the scenario to the golden rounds.

## Reporting

In every status or RAG report, anything done is shown in blue, consistently across pills, bars and boxes.

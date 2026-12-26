# Decision log

Every decision Daniel has made on the app, newest area last. Agents read this at the start of every run. **Locked** means do not change it without Daniel's yes (Amber). **Open** means not yet decided: do not assume an answer.

To change a decision: propose it in the backlog, Daniel decides, and the programme lead updates this file with the date. Never edit an entry to soften or reverse it without that.

## Product and platform

| ID | Date | Decision | Status |
| --- | --- | --- | --- |
| D-001 | Nov 2026 | The app is for Roscommon Golf Club first, built so other members could use it later | Locked |
| D-002 | Nov 2026 | Runs in the phone's web browser on Android (Oppo), not as a native app; used on the course, not at home | Locked |
| D-003 | Nov 2026 | Phased build | Locked |
| D-004 | Nov 2026 | Free version plus a Pro version. Pro: toggleable plays-like (weather, wind, elevation), a caddie that recommends club and target, distance arcs on approaches and par 3s | Locked |
| D-005 | Nov 2026 | Working assumption: the club has no Local Rule on phones or distance devices | Locked |
| D-006 | Nov 2026 | Course and slope ratings for every tee come from Daniel's handicap app | Locked |
| D-007 | 11 Dec 2026 | Tees: men play Green, White or Blue, never Red. Ladies play Red, and are also offered Green (it has a women's rating) | Locked |
| D-008 | 7 Dec 2026 | Get Roscommon solid and fully operational first; other courses come later. Anything sold to clubs must be bulletproof | Locked |
| D-009 | 7 Dec 2026 | Flyovers and Explore all 18 holes are solid and not to change | Locked |
| D-010 | 16 Dec 2026 | The maps and 3D are good and must not be touched | Locked |

## Rounds and scoring

| ID | Date | Decision | Status |
| --- | --- | --- | --- |
| D-020 | Nov 2026 | Rounds start on the 1st only until a proper 10th-tee start is built | Locked |
| D-021 | Nov 2026 | At the finish the golfer can carry on, save the round and come back to fix holes later | Locked |
| D-022 | 30 Nov 2026 | Round type (casual, counts or practice) is asked at every start | Locked |
| D-023 | 30 Nov 2026 | Golfer enters their WHS index; the app works out the playing handicap for the tee selected | Locked |
| D-024 | Dec 2026 | Casual round: score only, or score and tracking, with plays-like and Caddie. Competition round: tracking only, no Caddie or plays-like | Locked |
| D-025 | 30 Nov 2026 | The next hole moves on by itself via GPS when at the course | Locked |
| D-026 | 16 Dec 2026 | Putt distances (putt 1, putt 2 and so on) are needed for strokes gained putting | Locked |
| D-027 | 22 Dec 2026 | Choose first, then one gold Save: tapping a score only selects it, and nothing is written to the card until Save. Built in 45.12.53 | Locked |
| D-028 | 22 Dec 2026 | Adding putts must be easy and take a distance for each putt, not only the first. Adds to D-026. Built in 45.12.59 | Locked |
| D-029 | 21 Dec 2026 | Stableford points leading on the competition finish screen | Open: mock only, not approved to build |

## Navigation and structure

| ID | Date | Decision | Status |
| --- | --- | --- | --- |
| D-030 | Dec 2026 | The QR welcome page (hole 1, Explore all 18 holes, flyovers) leads to the 18-hole page; signing in takes you into the latest Shot Tracker | Locked |
| D-031 | Dec 2026 | One metres or yards setting carries through the whole app and can be switched | Locked |
| D-032 | Dec 2026 | The welcome site's 18-hole page stays the place for hole previews | Locked |
| D-033 | Dec 2026 | Signed-in home: past rounds (editable), Stats, Bag, and resume or start a round | Locked |
| D-034 | Dec 2026 | In-round bottom bar has four buttons: Home, Shots, Track, Card. Card and Round are one. Stats and Bag live on the signed-in home, not the in-round bar. Pro is not on the bottom bar | Locked |
| D-035 | 30 Nov 2026 | Home landing: a setup card (tees, start hole, round type, handicap) with no 3D practice rows | Locked |
| D-036 | 16 Dec 2026 | Top bar: one compact floating bar with hole and par on the left, then Front, Centre, Back and Plays each with a word under it, and a lock shown in competition | Locked |
| D-037 | 16 Dec 2026 | Home upgrade in two steps: the as-built Home in the new look first, then the newer Home views as the target. A middle-path Home is drawn as a third option | Open: which target Home |
| D-038 | 16 Dec 2026 | The clubhouse "your game" strip stays as an option alongside the current signed-in page | Locked |
| D-039 | 22 Dec 2026 | A saved round reads on one page, where tapping a hole replays it. The Bag shows one line for each club. Built in 45.12.58 | Locked |

## Round screen, Caddie and Track

| ID | Date | Decision | Status |
| --- | --- | --- | --- |
| D-040 | 30 Nov 2026 | 3D stays available as a view in casual rounds; the Ground view on the green stays one tap away | Locked |
| D-041 | 30 Nov 2026 | Plays-like is on by default for every hole in casual rounds until the golfer switches it off | Locked |
| D-042 | 2 Dec 2026 | Plays-like shows the weather, wind direction and elevation and how each affects the distance | Locked |
| D-043 | 3 Dec 2026 | Landing targets: one strip (map lines show distance only, club in the strip), plus an opt-in "Banter" switch for out-of-reach targets | Locked |
| D-044 | 4 Dec 2026 | Caddie shows one club only, for the plays-like distance. Plays-like in a quiet colour, not gold. A short line when wind or elevation changes the club | Locked |
| D-045 | 4 Dec 2026 | Track follows the golfer's own target; no club for a target in water; weak GPS keeps the last good fix; front and back measured along the line inside 30 m; no "Track shot 1" from a fix in the lake or on the green | Locked |
| D-046 | 4 Dec 2026 | Compact Caddie row: Caddie aim, club, Hide line, Why? | Locked |
| D-047 | 5 Dec 2026 | Front end for holes: one layout across Plan, 3D and Ground; controls in a thumb rail; map auto-zooms to the shot | Locked |
| D-048 | 5 Dec 2026 | One strip, a view-menu button, and a picture-style "Why?" | Locked |
| D-049 | 5 Dec 2026 | Holes open larger by default (reset after more headroom) | Locked |
| D-050 | 5 Dec 2026 | No finish label or carry tick on the map for now | Locked |
| D-051 | 16 Dec 2026 | Confidence (data) bars show in the Caddie view on the tee, with the traffic-light system as in the current build | Locked |
| D-052 | Nov 2026 | Use 263 yd driver carry for now; a club with only two launch-monitor shots may still be suggested | Locked |
| D-053 | Nov 2026 | Caddie thinks like a Tour caddie using DECADE-style course management; target lines that cut corners are fine | Locked |
| D-054 | 21 Dec 2026 | The Caddie applies DECADE golf strategy when it chooses the club. Adds to D-053. Built in 45.12.52 | Locked |
| D-055 | 21 Dec 2026 | The Caddie scores its choices as an 18 handicap, not 12. Built in 45.12.52 | Locked |
| D-056 | 21 Dec 2026 | The Caddie view and Smart aim work as one cohesive, slick view. Built as one Caddie panel in 45.12.52, which replaces the row in D-046 | Locked |
| D-057 | 22 Dec 2026 | Second shot: the Caddie weighs a chip-out against going for the green. Built in 45.12.54 | Locked |
| D-058 | 22 Dec 2026 | A golfer's own course shots count for more than TrackMan once a club has about 10 of them. Adds to D-052. Built in 45.12.54 | Locked |
| D-059 | 22 Dec 2026 | After a tee shot, one row for the shot just hit, with GPS marking the ball. Built in 45.12.58 | Locked |

## Stats, Bag and insight

| ID | Date | Decision | Status |
| --- | --- | --- | --- |
| D-060 | Nov 2026 | Pro stats include strokes gained against a PGA Tour pro, a scratch golfer or a chosen handicap | Locked |
| D-061 | 16 Dec 2026 | "Compare to" offers LPGA (if tour averages can be got) or PGA, then Scratch and 18 | Locked |
| D-062 | 16 Dec 2026 | "Improve" is one thing to work on, and a strip about the golfer's game sits on the clubhouse page | Locked |
| D-063 | Nov 2026 | The preloaded TrackMan bag is Daniel's own, there on purpose so testers have something to test with | Locked |
| D-064 | 5 Dec 2026 | The "Jamie" test rounds in Stats are there on purpose, for demo | Locked |
| D-065 | 5 Dec 2026 | A weather-adjusted ("normalised shot") report is to be mocked alongside the strokes-gained report | Open: mock only, not approved to build |
| D-066 | 22 Dec 2026 | One Gain Zone page that finds the shots to save and shows them on the map, in place of three pages that disagreed. Built in 45.12.55 | Locked |
| D-067 | 22 Dec 2026 | Shots gained is cleaner and more professional, with ideas taken from the PGA Tour, and its numbers corrected (18 handicap, one verdict a shot, water penalties, first putts). Built in 45.12.55 | Locked |
| D-068 | 22 Dec 2026 | Improve is one job at a time, with one road of score targets: break 100, 90, 80, 75 and 72. Path to scratch and Weekly report are closed. Carries out D-062. Built in 45.12.60 | Locked |
| D-069 | 22 Dec 2026 | Play and Prove: put a Gain Zone finding into the Caddie, then show whether it saved shots | Open: offered with D-066 and D-067, not approved to build |

## Design

| ID | Date | Decision | Status |
| --- | --- | --- | --- |
| D-070 | Dec 2026 | One gold for the whole app: #e4c780 | Locked |
| D-071 | Dec 2026 | Look more professional and consistent throughout without breaking functionality | Locked |
| D-072 | 16 Dec 2026 | Less neon; a splash of colour in the right place for a premium look | Locked |
| D-073 | 16 Dec 2026 | The map is the most important real estate; keep chrome tight | Locked |
| D-074 | 16 Dec 2026 | Text should read like a premium, award-winning Apple or Android app, not typical AI design | Locked |
| D-075 | 10 Dec 2026 | Designs keep in mind the different ages of the golfers using it | Locked |
| D-076 | 16 Dec 2026 | Home icons centred, more distinctive, and within app guidelines; 3D and Slope icons should better show what they mean and transfer to a watch | Locked |
| D-077 | 16 Dec 2026 | Where storyboards and the build disagree, draw new storyboards of the build's own journeys in the new look, so they are working journeys and easy to code | Locked |
| D-078 | 21 Dec 2026 | One style for selected buttons across the app: green fill with a gold edge. Chosen on its own for now; the other premium-look ideas drawn that day are not approved to build. Built in 45.12.51 | Locked |
| D-079 | 22 Dec 2026 | Every journey should take less effort, with unnecessary clutter removed | Locked |

## Ways of working

| ID | Date | Decision | Status |
| --- | --- | --- | --- |
| D-090 | 19 Dec 2026 | Code lives in this private GitHub repository; Release 45.12.13 is the baseline | Locked |
| D-091 | 19 Dec 2026 | Build phase first, then the weekly run model | Locked |
| D-092 | 19 Dec 2026 | Team: 4 central roles (programme lead, Art and UX director, competitor analyst, integrator and release QA) and 3 feature pods (Clubhouse, Round, Card and insight), each a builder and a tester; Pro pod joins in Wave 4 | Locked |
| D-093 | 19 Dec 2026 | Routine build work runs on a lower model to keep Daniel's usage for other tasks | Locked |
| D-094 | 19 Dec 2026 | Done is shown in blue in every status report | Locked |
| D-095 | 19 Dec 2026 | Castleknock 3rd hole (par 3) single-hole MVP test joins in Wave 4 | Locked |
| D-096 | 5 Dec 2026 | Captain's Prize leaderboard is an idea only | Open |
| D-097 | 19 Dec 2026 | Duplicate files (blender-orbit.js, ground-engine.js, hole-ranges.js, sw.js): the Round pod checks which copy is live and reports; nothing is retired without Daniel's yes | Locked |
| D-098 | 19 Dec 2026 | Five golden rounds, replayed on every build: casual with tracking, score only, competition, resume mid-round, edit shots after finishing | Locked |
| D-099 | 19 Dec 2026 | Hardening exit bar: 3 full 18-hole rounds by 2 human testers, one of them in bright sun | Locked |
| D-100 | 22 Dec 2026 | Release 45.12.60 is the latest version on `main`. Updates the baseline in D-090 | Locked |
| D-101 | 23 Dec 2026 | Release 45.12.81 is the latest version on `main`. Updates D-100 | Locked |
| D-102 | 26 Dec 2026 | Release 45.13.17 is the latest version on `main`, replacing 45.12.90 (merged 24 Dec 2026). Updates D-101 | Locked |

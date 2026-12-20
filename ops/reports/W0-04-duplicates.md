# W0-04: the four files that exist twice

Round pod builder, 20 Dec 2026. Baseline: Release 45.12.41 (`main` at 126f424). This replaces the 45.12.13 report from the closed pull request #2.

This is a report only. No app file was changed or deleted (decision D-097). Daniel decides what happens to each pair.

## Summary

| File | Copy | Loaded by | How the copies differ | Recommendation |
| --- | --- | --- | --- | --- |
| `blender-orbit.js` | `model/` | Welcome page: 3D flyover (`welcome.js` → `flyover.js`) | The `play/guide/` copy is a newer fork: extra scenery detail, different lighting and haze, a different Ground eye position, aim markers that know about water and targets | **Keep both as they are.** Both are 3D and flyover code, which must not be touched (D-009, D-010) |
| | `play/guide/` | Shot Tracker: 3D and Ground views in a round (`app.js` → `guide/hole-one.js`) | | |
| `ground-engine.js` | `ground-models/` | Welcome page: visitor Ground view (`guest-ground.js`, `guest-sponsor.js`) | The `play/first/` copy adds hiding of the baked-in flag, a ground-under-tap test and a different turf shader. The Shot Tracker cannot run on the visitor copy | **Keep both as they are.** Ground is part of the 3D views (D-010) |
| | `play/first/` | The hole screen's own Ground mode (`play/first/hole-ui.js`, loaded on demand) | | |
| `hole-ranges.js` | `survey/` | Welcome page: hole previews (`guest-terrain.js`) | Different par 5 lines, different global name, different screen-reader wording | **Keep both for now.** Lines are a design question (W1-07, parked) |
| | `play/guide/terrain/` | Shot Tracker (`app.js`, `guide/play-terrain.js`) and the standalone terrain page | | |
| `sw.js` | root | Offline copy of the welcome site (scope `/`) | Not copies: two different service workers, registered together on purpose by `offline-register.js` | **Keep both; never rename, move or merge them** |
| | `play/` | Offline copy of the Shot Tracker (scope `/play/`) | | |

None of the pairs is a stray copy that can safely be deleted. Each copy is in use, on a different page, and the copies have grown apart on purpose. Merging any of them would change how something looks or works, which Wave 0 does not allow.

**What changed since the 45.12.13 report:** the three code pairs (`blender-orbit.js`, `ground-engine.js`, `hole-ranges.js`) are byte for byte unchanged between 45.12.13 and 45.12.41, so those findings stand. The two service workers did change, and the welcome offline bug (I-001) is **fixed in 45.12.41**: both workers now install and the offline check says "ready" with all 18 maps. W0-09 is no longer needed.

## How I checked

1. Searched the whole repository for every `import`, `<script src>`, service-worker list and dynamic `import()` that names each file.
2. Compared each pair line by line (`git diff --no-index`), and compared each file with 45.12.13 (`git diff e10752b..126f424`).
3. Served the repository locally and drove headless Chromium at 412 × 915 with service workers blocked, so only what the page itself asks for was counted. I recorded which of the eight files each step requested:

| Page and step | Files requested |
| --- | --- |
| `index.html` (welcome), opening | none of the eight |
| Welcome → Explore all 18 holes → hole 4 | `survey/hole-ranges.js` |
| … → Ground | `ground-models/ground-engine.js` |
| … → 3D flyover | `model/blender-orbit.js` |
| … → Compare landings | `play/green-study.js` → `play/first/hole-ui.js` (no engine until its Ground mode opens) |
| `phone.html`, opening | none of the eight |
| `play/round.html?test=jamie#home` (Shot Tracker home) | `play/guide/terrain/hole-ranges.js` |
| Jamie sample round, hole 1 | `play/guide/terrain/hole-ranges.js` |
| … → Ground view from the round | `play/guide/hole-one.js` → `play/guide/blender-orbit.js` |
| `play/guide/terrain/index.html` | `play/guide/terrain/hole-ranges.js` |

4. With service workers allowed, opened `index.html` and waited 45 seconds: both workers registered and active (scopes `/` and `/play/`), both caches filled (`roscommon-welcome-ux-r451241r3-unified@%2F` and `roscommon-release-45-12-41r3-home@%2F`), and `roscommonOffline()` returned `{"state":"ready","maps":18}`.

No page errors were thrown in any step. I did not test on the live host or an Oppo phone.

## File by file

### 1. `blender-orbit.js`

- `model/blender-orbit.js` (1,560 lines) is imported by `flyover.js`, which `welcome.js` loads when someone opens a 3D flyover. The root `sw.js` caches it.
- `play/guide/blender-orbit.js` (1,703 lines) is imported by `play/guide/hole-one.js`, which `play/app.js` loads for the 3D and Ground views in a round. `play/sw.js` caches it.
- Both set the same global, `window.BlenderOrbit`. Safe today because no page loads both; if one ever did, whichever loads second would silently replace the first.
- What the Shot Tracker copy has that the flyover copy does not (192 lines added, 49 removed): detailed scenery for hole 12 through `scenery12.js`; softer light, a lighter sky and closer haze; a Ground camera 2.55 m up and slightly behind instead of 1.65 m eye height; aim markers that say "In water" and tell a landing target from a Caddie aim; a step towards the pin to find ground when the spot is off the model; pilot holes 1 to 9 instead of 1 to 3; hole data read from `window.CourseMap`.
- Latent risk (unchanged): line 1227 of the Shot Tracker copy calls `window.CourseRanges.compactLabel`, but the Shot Tracker's `hole-ranges.js` publishes `window.RoscommonSurvey.CourseRanges` and never sets `window.CourseRanges`. It never runs today because `hole-one.js` passes `ranges: []` (line 526). If anyone passes distance lines to the in-round 3D view, it will throw. Worth remembering if W1-07 (distance lines) is picked up.
- **Recommendation:** keep both unchanged. Pointing the flyover at the newer copy would change how flyovers look, and they are locked (D-009).

### 2. `ground-engine.js`

- `ground-models/ground-engine.js` (586 lines) is imported by `guest-ground.js` and `guest-sponsor.js` for the visitor Ground view. The root `sw.js` caches it.
- `play/first/ground-engine.js` (660 lines) is loaded on demand by `play/first/hole-ui.js` (`loadGround`, line 3353) when the hole screen's Ground mode opens. `play/sw.js` caches it.
- What the Shot Tracker copy adds (85 lines added, 11 removed): `suppressBakedFlag`, which hides the fixed flag in each hole's mesh so the movable pin can be drawn (`hole-ui.js` line 3364 throws "Unexpected Ground flag mesh" without it, so the Shot Tracker cannot use the visitor copy); `groundUnderRay`, which finds the real ground under a tap; a turf texture atlas and stricter turf detection.
- The welcome page can load both copies: its Compare landings sheet opens `play/first/hole-ui.js`, which can load `play/first/ground-engine.js`. They are ES modules at different addresses, so they do not clash.
- Small offline gap (new, logged as I-002, not confirmed on a phone): the root `sw.js` caches `play/first/hole-ui.js` for the welcome site but not `play/first/ground-engine.js`. A visitor with no signal who opens Compare landings and then its Ground mode may get a Ground view that fails to load. I did not reproduce this; it is from reading the cache lists.
- **Recommendation:** keep both copies unchanged. Ground is one of the 3D views (D-010).

### 3. `hole-ranges.js`

These are the 100, 150 and 200 m distance lines across mapped fairways.

- `survey/hole-ranges.js` (120 lines) is imported by `guest-terrain.js` for the welcome hole previews. The root `sw.js` caches it.
- `play/guide/terrain/hole-ranges.js` (116 lines) is imported by `play/app.js` and `play/guide/play-terrain.js` and loaded by `play/guide/terrain/index.html`. Both service workers cache it.

| | Welcome page (`survey/`) | Shot Tracker (`play/guide/terrain/`) |
| --- | --- | --- |
| Global name | `window.CourseRanges` | `window.RoscommonSurvey.CourseRanges` |
| Par 3 | No lines | No lines |
| Par 4 | 100 and 150 m | 100 and 150 m |
| Par 5 | 100, 150 **and** 200 m | 200 m **only** |
| Yard figures | Worked out: 110, 165, 220 | Written in: 110, 165, 220 |
| Hole 1 label | Placed on the fairway | Not set |
| Screen-reader wording | Metres only or yards only, to match the golfer's unit | Always "100 metres (about 110 yards)" |
| `markersForPar` | Not offered | Offered; `app.js` uses it |

- Today's Shot Tracker hole screen (`play/first/hole-ui.js`) draws none of these lines; the file is loaded but its lines are drawn only by the older map code. So a visitor sees fairway lines on the welcome preview but none in a round. This is the same question as W1-07, which is parked.
- **Recommendation:** keep both and change nothing on screen in Wave 0. Any future merge must keep both global names.

### 4. `sw.js`

- Not duplicates. `offline-register.js` (loaded by `index.html`, `phone.html`, `play/index.html` and `play/round.html`) registers both on purpose: `sw.js` for scope `/` and `play/sw.js` for scope `/play/`.
- They keep separate caches and install markers so each can update without deleting the other's maps. `play/sw.js` also checks the 18 map pairs.
- 45.12.41 now validates `phone.html` properly (`validAsset`, root `sw.js` line 204), which fixes I-001.
- **Recommendation:** keep both and never rename, move or merge them. Testers' phones have them installed at these addresses; renaming one would leave the old worker in place.

## Questions for Daniel

1. **Labels only (W0-10):** still happy for a one-line comment at the top of each duplicated file saying which page loads it, and nothing else?
2. **I-002:** do you want the welcome site's offline list to include `play/first/ground-engine.js`? It is a one-line change to the root `sw.js`, but it changes what phones keep offline, so it should be its own item tested on the Oppo.
3. **W0-09:** can it be closed, since 45.12.41 already fixes I-001?

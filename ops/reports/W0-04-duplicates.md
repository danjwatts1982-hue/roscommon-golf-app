# W0-04: the four files that exist twice

Round pod builder, 19 Dec 2026. Baseline: Release 45.12.13 (`main` at e10752b).

This is a report only. No app file was changed or deleted. Daniel decides what happens to each pair.

## Summary

| File | Copy | Loaded by | How the copies differ | Recommendation |
| --- | --- | --- | --- | --- |
| `blender-orbit.js` | `model/` | Welcome page: 3D flyover (`welcome.js` → `flyover.js`) | The `play/guide/` copy is a newer fork: extra scenery detail, different lighting and haze, a lower "Ground" eye position, aim markers that know about water and targets | **Keep both as they are.** Both are 3D and flyover code, which must not be touched (D-009, D-010) |
| | `play/guide/` | Shot Tracker: 3D view in a round (`app.js` → `guide/hole-one.js`) | | |
| `ground-engine.js` | `ground-models/` | Welcome page: visitor Ground view (`guest-ground.js`, `guest-sponsor.js`) | The `play/first/` copy adds removal of the baked-in flag, a ground-under-ray test and a different turf shader. The Shot Tracker cannot run on the visitor copy | **Keep both as they are.** Ground is part of the 3D views (D-010) |
| | `play/first/` | Shot Tracker: Ground view (`first/hole-ui.js`, loaded on demand) | | |
| `hole-ranges.js` | `survey/` | Welcome page: hole preview plan and 3D (`guest-terrain.js`, `survey/geometry.js`, `guest-plan.js`) | Different behaviour on par 5s, different global name, different wording. Details below | **Keep both for now.** Daniel to say whether the welcome page and the Shot Tracker should show the same distance lines (question 1) |
| | `play/guide/terrain/` | Shot Tracker (`app.js`, `guide/play-terrain.js`) and the standalone terrain page. Loaded, but today's hole screen draws none of its lines | | |
| `sw.js` | root | Offline cache for the welcome site (scope `/`) | Not copies: two different service workers, registered together on purpose by `offline-register.js` | **Keep both and never rename or merge them.** But see the bug below: the welcome worker never finishes installing |
| | `play/` | Offline cache for the Shot Tracker (scope `/play/`) | | |

None of the pairs is a stray copy that can safely be deleted. Each copy is in use, on a different page, and the copies have grown apart on purpose. Merging any of them would change how something looks or works, which Wave 0 does not allow.

## How I checked

1. Searched the whole repository for every `import`, `<script src>`, service-worker list and dynamic `import()` that names each file.
2. Compared each pair line by line (`git diff --no-index`).
3. Loaded `index.html`, `phone.html`, `play/round.html#home`, a Jamie sample round on hole 1 and `play/guide/terrain/index.html` in headless Chromium at phone size, and recorded which of the eight files each page requested and which service workers ended up registered.

Only one copy of each pair can load in a given page under normal use. The welcome page can open the Shot Tracker's green study (`guest-viewer.js` → `play/green-study.js` → `play/first/hole-ui.js`), so in that case it can load both `ground-engine.js` copies. They are ES modules at different addresses, so they do not clash.

## File by file

### 1. `blender-orbit.js`

- `model/blender-orbit.js` (1,560 lines) is imported by `flyover.js`, which `welcome.js` loads when someone opens a 3D flyover from the welcome page. The root `sw.js` caches it.
- `play/guide/blender-orbit.js` (1,703 lines) is imported by `play/guide/hole-one.js`, which `play/app.js` loads for the 3D view in a round. `play/sw.js` caches it.
- Both copies set the same global, `window.BlenderOrbit`. That is safe today because no page loads both. If a future change ever loads both on one page, whichever loads second silently replaces the first.
- What the Shot Tracker copy has that the flyover copy does not (192 lines added, 49 removed):
  - "Detailed scenery" for hole 12 through `scenery12.js`, including pond reflections and turf grain on holes other than 12.
  - Softer, wrapped sunlight with sky and bounce light, a lighter sky and much closer haze (it starts at 95 m instead of 210 m).
  - The Ground camera stands 2.55 m up and slightly behind and to the side, instead of 1.65 m eye height on the spot.
  - Aim markers that say "In water" and tell a landing target from a Caddie aim.
  - If the chosen spot is not on the model, it steps up to 22 m towards the pin to find ground, or falls back to the tee.
  - The "pilot" holes are 1 to 9 instead of 1 to 3.
  - It gets hole data from `window.CourseMap` instead of having it passed in.
- Latent risk: line 1227 of the Shot Tracker copy calls `window.CourseRanges.compactLabel`, but the Shot Tracker's own `hole-ranges.js` publishes `window.RoscommonSurvey.CourseRanges` and never sets `window.CourseRanges`. Today this never runs because `hole-one.js` always passes `ranges: []`. If anyone passes distance lines to the 3D view in a round, it will throw.
- **Recommendation:** keep both copies unchanged. Making the flyover use the newer copy would change how the flyovers look, and the flyovers are locked (D-009). If Daniel wants it tidier later, the only safe step is a comment at the top of each file saying which page owns it.

### 2. `ground-engine.js`

- `ground-models/ground-engine.js` (586 lines) is imported by `guest-ground.js` and `guest-sponsor.js` for the visitor Ground view on the welcome page. The root `sw.js` caches it.
- `play/first/ground-engine.js` (660 lines) is loaded on demand by `play/first/hole-ui.js` (`loadGround`) when the Ground view opens in a round. `play/sw.js` caches it.
- What the Shot Tracker copy has that the visitor copy does not (85 lines added, 11 removed):
  - `suppressBakedFlag`: hides the fixed flag in each hole's Blender mesh so the movable pin can be drawn instead, with a table of mesh offsets for all 18 holes and a colour check. `hole-ui.js` throws "Unexpected Ground flag mesh" if this function is missing, so the Shot Tracker cannot use the visitor copy.
  - `groundUnderRay`: finds the real ground under a tap, skipping roofs, tree crowns and the flag.
  - A turf texture atlas (`turfMap`) and stricter turf detection, with finer grain.
  - Turf finishing comes from its own renderer instead of `scenery12.js`.
- **Recommendation:** keep both copies unchanged. Ground is one of the 3D views (D-010), and switching the welcome page to the Shot Tracker copy would change how its turf looks.

### 3. `hole-ranges.js`

These are the 100, 150 and 200 m distance lines across mapped fairways, shown on the Plan map and in the 3D overlays.

- `survey/hole-ranges.js` (120 lines) is imported by `guest-terrain.js` and read by `survey/geometry.js` and `guest-plan.js`, for the hole previews on the welcome page. The root `sw.js` caches it.
- `play/guide/terrain/hole-ranges.js` (116 lines) is imported by `play/app.js` and `play/guide/play-terrain.js` and loaded by `play/guide/terrain/index.html`. Both service workers cache it. A Jamie sample round on hole 1 loaded this copy and not the other.
- How they differ:

| | Welcome page (`survey/`) | Shot Tracker (`play/guide/terrain/`) |
| --- | --- | --- |
| Global name | `window.CourseRanges` | `window.RoscommonSurvey.CourseRanges` |
| Par 3 | No lines | No lines |
| Par 4 | 100 and 150 m | 100 and 150 m |
| Par 5 | 100, 150 **and** 200 m | 200 m **only** |
| Yard figures | Worked out (rounded to 5): 110, 165, 220 | Written in: 110, 165, 220 (same numbers) |
| Hole 1 label | Placed on the fairway (`labelOnFairway`) | Not set |
| Screen-reader wording | Can say metres only or yards only, to match the golfer's unit | Always "100 metres (about 110 yards)" |
| `markersForPar` | Not offered | Offered; `app.js` uses it for the rings on the map |

- **Correction (added after taking screenshots):** the first version of this report said that on par 5s the Shot Tracker shows only the 200 m line. That is wrong for what is on screen today. The Shot Tracker's hole screen (`play/first/hole-ui.js`, used on all 18 holes) draws no 100, 150 or 200 m lines on any hole I checked (holes 1, 4 and 5, in Plan and 3D, casual and competition). The Shot Tracker copy of `hole-ranges.js` is still loaded, but its lines and rings are drawn only by the older map in `app.js` and by `play-terrain.js`, which the hole screen has replaced. The welcome page draws 100 and 150 m on par 4s and 100, 150 and 200 m on par 5s.
- So a visitor previewing a hole on the welcome page sees fairway distance lines, but the same golfer sees none in the Shot Tracker. Whether the Shot Tracker should show them is a design question.
- **Recommendation:** keep both for now and change nothing on screen in Wave 0. Adding the lines to the Shot Tracker would change the hole screen, so it would be a Wave 1 item with a storyboard. Any merge must keep both global names so the pages that read them do not break.

### 4. `sw.js`

- These are not duplicates. `offline-register.js` (loaded by `index.html`, `phone.html` and `play/round.html`) registers both workers on purpose: `sw.js` with scope `/` for the welcome site and `play/sw.js` with scope `/play/` for the Shot Tracker. Pages under `play/` are served by `play/sw.js`; everything else by `sw.js`.
- They keep separate caches (`roscommon-welcome-…` and `roscommon-release-45-12-13-home…`) and separate install markers, so each can update without deleting the other's maps. `play/sw.js` also checks each of the 18 map pairs against a SHA-256 digest and falls back to the welcome cache.
- **Recommendation:** keep both and never rename, move or merge them. Testers' phones have them installed at these exact addresses. Renaming one would leave the old worker in place and could leave testers with a broken offline cache.

#### Bug found: the welcome site's offline cache never installs

The root `sw.js` lists `phone.html` as a required file (line 26). Its own check (`validAsset`) rejects every HTML page except `index.html`, because it treats an HTML response as an error page. So the install fails every time, the welcome worker is thrown away, and only the Shot Tracker worker stays registered.

What I saw in headless Chromium on the unchanged code: after 30 seconds only the `/play/` worker was registered, only the Shot Tracker cache existed, and the app's own offline check (`roscommonOffline()`) said `"unverified"`. On the "Ready to play" setup screen, every golfer sees "Offline copy unconfirmed" with a Retry button that never clears it. With the browser's normal cache cleared and no signal, the welcome page doesn't open.

I then tried the same thing on a scratch copy outside the repository with only that one `phone.html` line removed. Both workers registered, both caches were filled, and the offline check said `"ready"` with all 18 maps.

What this probably means on the course: the Shot Tracker still works offline, because it has its own worker. The welcome pages (hole previews, flyovers, Explore all 18 holes) are probably not available without signal, and the offline status probably never shows "ready". I have only tested this in headless Chromium on a local server, not on the live host or an Oppo phone.

I have not fixed it: W0-04 is report-only and any code change needs Daniel's yes. The fix looks like one line, but it changes what testers' phones keep offline, so it should be its own item, tested on the phone. I have logged it in `ops/issues.md` as I-001.

## Questions for Daniel

1. **Distance lines:** should the Shot Tracker's hole map also show the fairway distance lines that the welcome page's hole preview shows? Or leave both as they are?

Storyboards comparing today with each option, using phone screenshots, are on the "W0-04 decision storyboards" page shared with Daniel.
2. **Welcome offline bug (I-001):** do you want a backlog item to fix the root `sw.js` so the welcome pages work offline, tested on the Oppo before it goes to the QR link?
3. **Labels only:** happy for a later item to add a one-line comment at the top of each duplicated file saying which page loads it, and nothing else?

## A note on the brief

This run's brief cites decision D-097 for "Daniel decides" on these files. There is no D-097 in `ops/decisions.md` yet. I followed the brief and the charter (any code change is Amber), so nothing was changed. The programme lead may want to add D-097 to the log.

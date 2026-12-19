# Who owns which files

Every agent reads this after `charter.md` and `decisions.md`. A builder changes only the files its pod owns. To change another pod's file, it adds a request for that pod on the dashboard and waits. Shared files change only through their listed owner.

First draft, 19 Dec 2026, made from file names and imports. Files marked **(confirm)** were placed by name only. The programme lead confirms them as pods first touch them, and moves any file only with the director's or Daniel's agreement.

## Locked: nobody changes these without Daniel's yes (D-009, D-010)

- **Maps, satellite, 3D and Ground:**
  - `model/`, `ground-models/`, `survey/`, `play/guide/`, `play/maps/`
  - `plan-source/`, `plans/`, `scenery12.js`, `hole-plans.js`
  - `play/map.js` (map drawing), `play/map-palette.js`, `play/map-pinch.js`, `play/satellite-provider.js`, `play/survey-ground.js`
- **Flyovers:** `flyover.js`, `first-hole-art.js`, `first-hole-motion.js`, `play/first-hole-art.js`, `play/first-hole-motion.js`
- **Explore all 18 holes and the welcome hole previews:**
  - `guest-viewer.js`, `guest-viewer.css`, `guest-terrain.js`, `guest-plan.js`, `guest-ground.js`, `guest-measure.js`, `guest-sponsor.js`
  - `course-guide.js`, `glance-guide.css`, `sponsor-board.js`, `sponsor-board.css`, `sponsor-visibility.js`, `map-credits.js`, `map-credits.css`

The Round pod may read these, and may change how its own hole screen uses them, but not the files themselves.

## Clubhouse pod: welcome site, sign-in, Home, round setup, navigation

- **Welcome site:** `index.html`, `phone.html`, `welcome.js`, `style.css`, `polish-base.css`, `polish-welcome.css`, `course-weather.js`, `weather-icons.js`, `target-action.js` (confirm)
- **Offline:** `offline-register.js`; root `sw.js`, except its file list (see Integrator)
- **Pages:** `play/index.html`, `play/round.html`, `play/privacy.html`, `play/walk-test-retired.html`
- **Home:** `play/home.js`, `play/home-setup.js`, `play/home-atmosphere.js`, `play/home-polish.css`
- **First run and setup:** `play/first-run.js`, `play/comfort.js`, `play/round-setup.js`, `play/tee-cards.js`, `play/course-profile.js` (confirm)
- **Settings and looks:** `play/make-it-yours.js`, `play/looks.js`, `play/ui.js`, `play/sheets.js`, `play/strip.js`
- **Player data:** `play/player-store.js`, `play/player-backup.js`, `play/device-storage.js`, `play/phone-feedback.js`, `play/preview-location.js`, `play/golf-location.js`, `play/manifest.webmanifest`, `play/icons/`
- **From W0-05 and W0-06:** the shell module split out of `play/app.js`, and the shell part of `play/shell.css`

Storage keys and saved-round handling: no pod deletes or renames a key. Any change to them is Amber and needs Daniel's yes.

## Round pod: hole screen, Caddie, Track, plays-like, putting

- **Hole screen:** `play/first/` (`hole-ui.js`, `hole-ui.css`, `contour.svg`), `play/glance-hud.js`, `play/view-sheet.js`, `play/trial-view.js`, `play/course-pages.js`, `play/course.js`
- **Caddie:** `play/caddie.js`, `play/caddie-card.js`, `play/decade-tee.js`, `play/teeplan.js`, `play/tee-plan-sheet.js`, `play/planner-hazard.js`, `play/calm-distances.js`, `play/playing-gaps.js`
- **Track and shots:** `play/target-strip.js`, `play/shot-estimate.js`, `play/shot-tracer.js`, `play/ground-legs.js`, `play/tree-clearance.js`, `play/tee-editor.js`, `play/round.js`
- **Plays-like:** `play/play-like.js`, `play/wind.js`
- **Greens and putting:** `play/green-editor.js`, `play/green-slope.js`, `play/green-study.js`, `play/green-polish.css`
- **From W0-05 and W0-06:** the round module split out of `play/app.js`, and the round part of `play/shell.css`

## Card and insight pod: scorecard, finish, round story, Stats, Bag

- **Scorecard and finish:** `play/round-card.js`, `play/fix-sheet.js`, `play/rounds-book.js`, `play/earlier-rounds.js`, `play/lookback.js`, `play/roundviews.js`, `play/hole-replay.js`, `play/review-polish.css`
- **Round story:** `play/round-story.js`, `play/story-facts.js`, `play/share-card.js`, `play/honours.js`
- **Stats:** `play/score-trend.js`, `play/gain-zone.js`, `play/improve.js`, `play/facts.js`, `play/whs.js`, `play/elite*.js`, `play/elite.html`, `play/elite.css`, `play/iron-compare.js`, `play/iron-pattern-data.js`, `play/iron-pattern-view.js`
- **Bag:** `play/bag.js`, `play/bagview.js`, `play/clubs-later.js`
- **Sample data:** `play/release-sample.js`, `play/data/` (confirm)
- **From W0-05 and W0-06:** the card module split out of `play/app.js`, and the card part of `play/shell.css`

## Art and UX director

- `tokens.css`: colours, type, spacing and radius tokens. Pods use tokens and never add their own colours. The one gold is #e4c780 (D-070).
- `fonts/`, `play/fonts/`

## Integrator and release QA

- The file lists inside root `sw.js` and `play/sw.js`. A pod that adds or renames a file asks the integrator to update them.
- The release stamp (`?v=` tags and build IDs), and `ops/tools/` once W0-08 lands.
- `ops/golden-rounds/`

## Shared until Wave 0 splits them

- `play/app.js` (12,447 lines) and `play/shell.css` (13,191 lines). Until W0-05 and W0-06 are merged, only one builder at a time may change them, as the builder task already does.

## Not in this list

`round-study/`, `covers/` and `roscommon-golf-club-crest.webp` change only with Daniel's yes.

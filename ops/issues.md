# Issues

Problems found by agents. Fixing any of these is Amber: it needs Daniel's yes.

| ID | Found | By | Area | Issue | Evidence | Status |
| --- | --- | --- | --- | --- | --- | --- |
| I-001 | 19 Dec 2026 | Round pod builder (W0-04) | Offline (root `sw.js`) | The welcome site's service worker never finishes installing. `phone.html` is in its required list, but its own check rejects any HTML page other than `index.html`. So the welcome pages are probably not available offline, and the offline check never shows "ready" | Headless Chromium: unchanged code leaves only the `/play/` worker and the check says "unverified". A scratch copy without that line installs both and says "ready", 18 maps. See `ops/reports/W0-04-duplicates.md` | Open: for Daniel |
| I-002 | 19 Dec 2026 | Round pod builder (W0-04) | 3D in a round (`play/guide/blender-orbit.js`) | Line 1227 reads `window.CourseRanges`, which the Shot Tracker never sets. It does not run today only because `hole-one.js` passes no distance lines | Code reading. See `ops/reports/W0-04-duplicates.md` | Open: no action now (3D is locked) |

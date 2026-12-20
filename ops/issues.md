# Issues

| ID | Found | Area | Issue | Status |
| --- | --- | --- | --- | --- |
| I-001 | 19 Dec 2026 (W0-04 on 45.12.13) | Offline, welcome site | Root `sw.js` rejected `phone.html`, so the welcome site's offline copy never installed | Fixed in 45.12.41: both workers install and the offline check says ready with 18 maps (checked 20 Dec 2026, headless Chromium) |
| I-002 | 20 Dec 2026 (W0-04 on 45.12.41) | Offline, welcome site | Root `sw.js` caches `play/first/hole-ui.js` (Compare landings) but not `play/first/ground-engine.js`, which that screen loads for its Ground mode. Offline, that Ground view may fail to load. From reading the cache lists; not reproduced | Open: needs Daniel's yes for a fix item |

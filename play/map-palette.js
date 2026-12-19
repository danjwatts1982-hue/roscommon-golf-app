// Release 1 "Glance": the colours the map is drawn with, chosen once per draw from what is under the labels.
//
//   PHOTO  over the satellite photo, the 3D terrain and the ground view. These are the values map.js carried as
//          literals up to 39.9.88, kept verbatim, so those views look as they did.
//   DAY    over the Plan: the daylight "yardage book page". Paper ground, soft greens, ink outlines, labels on
//          small paper plates with ink text. Blue is a tracked shot, gold is the target and the suggested line,
//          amber and rust carry warnings and penalties, always with a word, a sign or a letter. No red.
//
// The --m-* values are a copy of the tokens in tokens.css (a canvas cannot read them cheaply on every draw).
// If one changes there, change it here as well:
//   --m-rough #dfe6cd  --m-trees #b4c69d  --m-fair #a5cd7f  --m-tee #8dbb68  --m-green #62a552
//   --m-sand  #f2dba8  --m-water #7fb9de  --m-stroke #0f2d2340
// and --paper #fbf9f1, --raised #fffdf6, --ink #0f2d23, --night #0d1815, --muted #3f5448, --line #d3d8c9,
// --blue #0f3d82, --blue-soft #dbe7fb, --gold #e8bf4d, --gold-edge #6f5311, --gold-ink #1f1804,
// --rust #943509, --rust-soft #f8e4d8, --amber-ink #5a2e00, --amber-soft #f6e9c8, --tee-red #a80f3a.

export const MAP_FONT = '"Hanken Grotesk", system-ui, sans-serif';

const INK = '#0f2d23', NIGHT = '#0d1815', RAISED = '#fffdf6', MUTED = '#3f5448';
const BLUE = '#0f3d82', BLUE_SOFT = '#dbe7fb';
const GOLD = '#e8bf4d', GOLD_EDGE = '#6f5311', GOLD_INK = '#1f1804';
const VIOLET = '#5a3fc0', VIOLET_EDGE = '#3a2485', VIOLET_INK = '#ffffff';
const D_VIOLET = '#a995ff', D_VIOLET_INK = '#150d36';
const RUST = '#943509', RUST_SOFT = '#f8e4d8', AMBER_INK = '#5a2e00', AMBER_SOFT = '#f6e9c8';

// The plan base in daylight. Only DAY has one: over the photo and the terrain the base is a picture.
const DAY_BASE = Object.freeze({
  rough: '#dfe6cd',
  trees: '#b4c69d', treeEdge: '#0f2d2326',
  gorse: '#c3d0a8', gorseEdge: '#0f2d2333',
  fairway: '#a5cd7f', tee: '#8dbb68', stroke: '#0f2d2340',
  green: '#62a552', greenEdge: INK,
  sand: '#f2dba8', sandEdge: '#8a6a2a',
  water: '#7fb9de', waterEdge: '#2c6c94',
  road: '#c6c4b6', roadEdge: '#8d8f82',
  yard: '#d9d5c7', building: '#bdb8a8', builtEdge: '#0f2d2366',
  path: '#efe9d6', pathEdge: '#0f2d2333',
  boundary: '#0f2d2399',
  crossing: '#d2cdbd', bank: '#8a8573'
});

export const PHOTO = Object.freeze({
  name: 'photo',
  base: null,
  ground: '#476148',
  // Label plates: paintLabel(), fitLabel(), drawTargetDistance(), drawReachTag().
  plate: {font: '600 14px ' + MAP_FONT, h: 26, r: 7, lw: 1, dashLw: 1.5, pad: 18, dotPad: 29, textX: 9, dotTextX: 19},
  leaderUnder: '#1e302bbf', leaderUnderW: 2.6, leaderW: 1.1,
  labels: {
    white: {fill: '#fff9e6', ink: '#19392c', edge: '#494e3e', lead: '#fff9e6'},
    gold: {fill: D_VIOLET, ink: D_VIOLET_INK, edge: '#3a2485', lead: D_VIOLET},
    tee: {fill: '#183c30', ink: '#fffae9', edge: '#f6f3d5', lead: '#f6f3d5'},
    // Where a club stops short of the mark. Dashed, as for anything estimated.
    reach: {fill: '#183c30', ink: '#fffae9', edge: '#f6f3d5', dash: [4, 3], lead: '#f6f3d5'},
    water: {fill: '#153a38', ink: '#fffced', edge: '#9fcdc8', dot: '#a3e2e6', lead: '#a3e2e6'},
    // The carry describes the far bank. A wet target describes the selected endpoint.
    carry: {fill: '#153a38', ink: '#fffced', edge: '#9fcdc8', lead: '#153a38'},
    wetTarget: {fill: '#8e2926', ink: '#fffced', edge: '#fffced', lead: '#8e2926'},
    sand: {fill: '#3b3926', ink: '#fffbe8', edge: '#dbcba1', dot: '#f4d28b', lead: '#f4d28b'}
  },
  anchorEdge: '#213a32', carryDot: '#fffced',
  wetDisc: '#482320ba',
  // The two-line callout beside a target: drawCallout().
  callout: {fill: '#fff9e6', edge: '#494e3e', lead: '#fff9e6', num: '#182f26', sub: '#3f5247', pill: '#12281b',
    playsInk: '#e3cb86', clubInk: '#ffffff', arrow: '#fff', rule: '#c9cdb8', close: '#182f26'},
  clubPill: '#173c30', clubPillInk: '#fffdf1',
  // Lines: strokeLine() and everything that passes it no colour.
  line: '#fffdf1', lineUnder: '#10261fcc', lineFaint: '#fffdf1cc',
  // Under a line whose colour is a key to a legend outside the map (the three carries on the green sheet).
  keyedUnder: '#10261fcc',
  // Tracked shots: trackLine(), the numbered discs, the drop discs.
  track: {under: '#18322aca', over: '#fffdf1', selUnder: '#18322aca', selOver: '#f8d87e'},
  shotDot: '#fffdf1', shotDotEdge: '#254836',
  marker: {fill: '#264c3c', edge: '#f5e3af', ink: '#fff5d7',
    selFill: '#f4d581', selEdge: '#2b402d', selInk: '#203727', selRing: '#ffe6a6',
    penFill: '#a12d24', penEdge: '#ffd5c8'},
  drop: {fill: '#c94a38', edge: '#fff5eb', ink: '#fffdf8', lineUnder: 'rgba(20, 32, 26, 0.72)', line: '#f28b66'},
  moveFill: 'rgba(255,221,128,.14)', moveEdge: '#ffe5a0',
  puttStart: '#f8de95', puttStartEdge: '#32523e',
  cueUnder: '#17382c', cue: '#ffe798',
  // Where the golfer stands.
  ball: {fill: '#1c443bd4', edge: '#fff5cf', edgeW: 1.8, core: '#fffdf1', coreR: 5.2, overlap: '#fffdf1',
    hollowFill: '#12281b66', hollowEdge: '#fff5cf', weakFill: 'rgba(233,160,60,.3)', weakEdge: '#eaa23f'},
  // The golfer's own target.
  target: {fill: '#12281b55', edge: '#fffdf1', dot: '#fffdf1', tick: '#fffdf1',
    reachFill: '#0d181566', reachUnder: '#19392c', reach: '#fffdf1'},
  // The suggested line, the Aim ring, the oval that holds 8 in 10, the tee plan.
  aimGold: D_VIOLET, aimCream: '#e3dcff', aimWhite: '#ffffff', aimDash: '#b9a8ff',
  aimUnder: '#10261fcc', aimRingUnder: '#10261fd9', aimLineUnder: '#172d23',
  oval: {fill: 'rgba(255,253,241,.14)', under: '#10261fcc', line: '#fffdf1'},
  planOval: {fill: 'rgba(255,253,241,.2)', line: '#fffdf1'},
  planMark: {fill: '#12281bd9', edge: '#fffdf1', dot: '#fffdf1'},
  legRingUnder: '#10261fcc', legRing: '#fffdf1',
  // The caddie's next legs (drawCaddie): the line, its width and the ring at each leg's end.
  legLine: '#fffdf1', legLineW: 1.5, legRingW: 1.8,
  pattern: {caddieFill: 'rgba(255,251,227,.12)', ownFill: 'rgba(125,218,227,.22)', caddieUnder: 'rgba(17,38,28,.76)',
    ownUnder: '#16494e', caddieLine: '#f5f2df', ownLine: '#bcf5f4'},
  wetFill: 'rgba(194,77,52,.36)', wetEdge: '#8f3428',
  // Safe and avoid near the green, out of bounds.
  avoidHatch: '#eaa23fd9', avoidEdge: '#eaa23f',
  safeFill: 'rgba(255,255,255,.15)', safeUnder: '#10261fcc', safe: '#ffffff',
  hatch: 'rgba(255,255,255,.55)',
  // The flag.
  flag: {cupFill: '#214232ae', cupEdge: '#f7eed2', poleUnder: '#193a2f', poleUnderW: 3.8, pole: '#fffbea', poleW: 1.8,
    cloth: '#fffef9', clothSet: '#f5d183', clothEdge: '#5b4825', clothEdgeW: .9, hole: '#fff8df'},
  // The green close up and the putting green.
  greenCentre: '#fffdf1', pinHalo: 'rgba(255,253,241,.16)', pinHaloEdge: '#fffdf1',
  greenArc: '#fffdf1', greenArcDotEdge: '#19392c',
  puttLine: '#fff9dd', grabFill: '#244b3555', grabEdge: '#f8eac1', puttBall: '#fffefa', puttBallEdge: '#254333',
  // Small things.
  landmarkTree: '#a4bb83', landmark: '#f4f1dc', landmarkEdge: '#53624a',
  feature: '#f3d582', featureEdge: '#193c2c',
  editFill: 'rgba(255,249,216,.12)', editEdge: '#fff9e6', proposed: '#f1cc7d', proposedInk: '#19392c',
  edge: '#fffdf1cc', edgeChevron: '#fffdf1'
});

export const DAY = Object.freeze({
  name: 'day',
  base: DAY_BASE,
  ground: DAY_BASE.rough,
  plate: {font: '700 15px ' + MAP_FONT, h: 30, r: 8, lw: 1.5, dashLw: 1.5, pad: 20, dotPad: 32, textX: 10, dotTextX: 22},
  leaderUnder: '#fffdf6d9', leaderUnderW: 3.6, leaderW: 1.5,
  labels: {
    white: {fill: RAISED, ink: INK, edge: NIGHT, lead: INK},
    gold: {fill: VIOLET, ink: VIOLET_INK, edge: VIOLET_EDGE, lead: VIOLET},
    tee: {fill: RAISED, ink: INK, edge: NIGHT, lead: INK},
    reach: {fill: RAISED, ink: INK, edge: NIGHT, dash: [4, 3], lead: INK},
    water: {fill: RAISED, ink: INK, edge: NIGHT, dot: '#2c6c94', lead: INK},
    carry: {fill: RAISED, ink: INK, edge: NIGHT, lead: INK},
    // Amber, with the words "In water": a warning, never red.
    wetTarget: {fill: AMBER_SOFT, ink: AMBER_INK, edge: AMBER_INK, lead: AMBER_INK},
    sand: {fill: RAISED, ink: INK, edge: NIGHT, dot: '#8a6a2a', lead: INK}
  },
  anchorEdge: RAISED, carryDot: '#2c6c94',
  wetDisc: '#f6e9c8e6',
  callout: {fill: RAISED, edge: NIGHT, lead: INK, num: INK, sub: MUTED, pill: INK,
    playsInk: RAISED, clubInk: RAISED, arrow: RAISED, rule: '#d3d8c9', close: INK},
  clubPill: INK, clubPillInk: RAISED,
  line: INK, lineUnder: '#fffdf6b3', lineFaint: '#0f2d2399',
  keyedUnder: INK,
  track: {under: RAISED, over: BLUE, selUnder: NIGHT, selOver: BLUE},
  shotDot: RAISED, shotDotEdge: BLUE,
  marker: {fill: BLUE, edge: '#ffffff', ink: '#ffffff',
    selFill: RAISED, selEdge: BLUE, selInk: BLUE, selRing: BLUE,
    penFill: RUST, penEdge: '#ffffff'},
  drop: {fill: RUST_SOFT, edge: RUST, ink: RUST, lineUnder: '#fffdf6cc', line: RUST},
  moveFill: '#dbe7fb80', moveEdge: BLUE,
  puttStart: RAISED, puttStartEdge: BLUE,
  cueUnder: RAISED, cue: INK,
  ball: {fill: '#ffffff', edge: INK, edgeW: 1.5, core: BLUE, coreR: 7.5, overlap: INK,
    hollowFill: '#fffdf6b3', hollowEdge: INK, weakFill: '#f6e9c8b3', weakEdge: AMBER_INK},
  target: {fill: '#e8bf4d66', edge: GOLD_EDGE, dot: GOLD_EDGE, tick: GOLD_EDGE,
    reachFill: '#fffdf6b3', reachUnder: RAISED, reach: INK},
  aimGold: VIOLET, aimCream: VIOLET, aimWhite: VIOLET, aimDash: VIOLET,
  aimUnder: VIOLET_EDGE, aimRingUnder: VIOLET_EDGE, aimLineUnder: VIOLET_EDGE,
  oval: {fill: '#5a3fc038', under: '#5a3fc000', line: VIOLET},
  planOval: {fill: '#5a3fc038', line: VIOLET},
  planMark: {fill: RAISED, edge: INK, dot: INK},
  // Release 3 (J13-8): on the light plan the caddie's legs are ink, a little heavier than on the photo, over a paper edge.
  legRingUnder: RAISED, legRing: INK, legLine: INK, legLineW: 2.4, legRingW: 2.6,
  pattern: {caddieFill: '#5a3fc030', ownFill: '#0f3d8224', caddieUnder: VIOLET, ownUnder: RAISED,
    caddieLine: VIOLET_EDGE, ownLine: BLUE},
  wetFill: '#5a2e0040', wetEdge: AMBER_INK,
  avoidHatch: '#5a2e00b3', avoidEdge: AMBER_INK,
  safeFill: '#fffdf666', safeUnder: '#fffdf6cc', safe: INK,
  hatch: 'rgba(15,45,35,.38)',
  flag: {cupFill: RAISED, cupEdge: INK, poleUnder: RAISED, poleUnderW: 4.6, pole: INK, poleW: 2.5,
    cloth: '#a80f3a', clothSet: '#a80f3a', clothEdge: INK, clothEdgeW: 1.2, hole: INK},
  greenCentre: INK, pinHalo: '#fffdf640', pinHaloEdge: INK,
  greenArc: INK, greenArcDotEdge: RAISED,
  puttLine: INK, grabFill: '#fffdf666', grabEdge: INK, puttBall: '#ffffff', puttBallEdge: INK,
  landmarkTree: '#7f9a68', landmark: RAISED, landmarkEdge: INK,
  feature: GOLD, featureEdge: GOLD_EDGE,
  editFill: '#fffdf666', editEdge: INK, proposed: GOLD, proposedInk: GOLD_EDGE,
  edge: '#0f2d23cc', edgeChevron: INK
});

// What decides the palette: the surface actually painted under the labels, not only the tab that was asked for.
// The Plan and the shot recap are always the daylight plan. The photo is the photo once its tiles are drawn; until
// then, and with no signal, the Plan is what shows (the "photo, falling back to plan" of a competition round), so
// it wears the plan's colours. Set DAY_WHILE_PHOTO_MISSING to false to keep the old dark plan under a photo that
// has not arrived.
export const DAY_WHILE_PHOTO_MISSING = true;

// ---- Release 3 "Belong" (item 3, D2): the Sun and Dusk plans. Chosen by hand in Make it yours, for the phone. ----
//   SUN   the daylight plan for the brightest days (J8-3): white ground, near-black ink, stronger outlines and plate
//         edges. Every mark keeps its daylight meaning and colour.
//   DUSK  the kit's dark set (spec/kit.css .yb.dusk, J8-4): a dark plan with light plates, light lines, the tracked
//         shots in the light blue the dark bars already use, gold for the target and the suggested line. The painted
//         plates of holes 1, 2 and 9 return under it (map.js).
// Satellite, 3D and the ground view keep PHOTO in every look. Only the hole screen and its sheets take a look:
// clubhouse pages stay Daylight in release 3 (currentLook()).
const SUN_INK = '#0b0f0d';
const SUN_BASE = Object.freeze({
  ...DAY_BASE,
  rough: '#eef0ea', trees: '#c9cec4', treeEdge: '#0b0f0d40',
  gorse: '#d3dcc0', gorseEdge: '#0b0f0d59',
  fairway: '#b9d99a', stroke: SUN_INK,
  green: '#5fa64e', greenEdge: SUN_INK,
  sandEdge: '#6b4f12', waterEdge: '#1d5a80',
  builtEdge: '#0b0f0d99', pathEdge: '#0b0f0d59', boundary: '#0b0f0dcc',
  // Outlines are drawn this much heavier than in daylight ("3 px edges" on the page; a little less on the plan).
  lineScale: 1.8
});
const sunLabel = l => ({...l, ink: l.ink === INK ? SUN_INK : l.ink, edge: l.edge === NIGHT ? SUN_INK : l.edge, lead: l.lead === INK ? SUN_INK : l.lead});
export const SUN = Object.freeze({
  ...DAY,
  name: 'sun',
  base: SUN_BASE,
  ground: SUN_BASE.rough,
  plate: {...DAY.plate, lw: 2.5, dashLw: 2.5},
  leaderUnder: '#ffffffd9', leaderUnderW: 4.4, leaderW: 2.2,
  labels: Object.fromEntries(Object.entries(DAY.labels).map(([k, l]) => [k, sunLabel(l)])),
  callout: {...DAY.callout, edge: SUN_INK, lead: SUN_INK, num: SUN_INK, pill: SUN_INK},
  clubPill: SUN_INK,
  line: SUN_INK, lineUnder: '#ffffffcc', lineFaint: '#0b0f0db3', keyedUnder: SUN_INK,
  track: {under: '#ffffff', over: BLUE, selUnder: SUN_INK, selOver: BLUE},
  ball: {...DAY.ball, edge: SUN_INK, edgeW: 2.2, overlap: SUN_INK, hollowEdge: SUN_INK},
  planMark: {fill: '#ffffff', edge: SUN_INK, dot: SUN_INK},
  legRingUnder: '#ffffff', legRing: SUN_INK, legLine: SUN_INK, legLineW: 2.8, legRingW: 3,
  aimRingUnder: SUN_INK, aimLineUnder: SUN_INK,
  flag: {...DAY.flag, cupEdge: SUN_INK, pole: SUN_INK, clothEdge: SUN_INK, hole: SUN_INK},
  greenCentre: SUN_INK, pinHaloEdge: SUN_INK, greenArc: SUN_INK, puttLine: SUN_INK, grabEdge: SUN_INK, puttBallEdge: SUN_INK,
  landmarkEdge: SUN_INK, editEdge: SUN_INK, safe: SUN_INK, hatch: 'rgba(11,15,13,.5)',
  edge: '#0b0f0de6', edgeChevron: SUN_INK
});

// Dusk: the kit's dark values (--m-rough #17362c, --m-trees #10281f, --m-fair #4f8a4b, --m-tee #5e9a58, --m-green #8cc873,
// --m-sand #e3cd98, --m-water #3f7fa6, --m-stroke #00000055; light lines #fffdf6; blue on dark #a9c8ff).
const D_LIGHT = '#fffdf6', D_DARK = '#0d1815', D_BLUE = '#a9c8ff', D_BLUE_INK = '#0a1f44';
const D_AMBER = '#f3cd85', D_AMBER_SOFT = '#3d2f12', D_RUST = '#ffb38a', D_RUST_SOFT = '#3f2216';
const DUSK_BASE = Object.freeze({
  rough: '#17362c',
  trees: '#10281f', treeEdge: '#00000040',
  gorse: '#1f3d2f', gorseEdge: '#00000059',
  fairway: '#4f8a4b', tee: '#5e9a58', stroke: '#00000055',
  green: '#8cc873', greenEdge: D_LIGHT,
  sand: '#e3cd98', sandEdge: '#a88b4f',
  water: '#3f7fa6', waterEdge: '#a3d0ea',
  road: '#3a3f3a', roadEdge: '#59605a',
  yard: '#2a332e', building: '#3c4540', builtEdge: '#ffffff33',
  path: '#2c4337', pathEdge: '#ffffff26',
  boundary: '#fffdf699',
  crossing: '#3a4a41', bank: '#8a8573'
});
const duskLabel = l => ({...l, lead: D_LIGHT});
export const DUSK = Object.freeze({
  ...DAY,
  name: 'dusk',
  base: DUSK_BASE,
  ground: DUSK_BASE.rough,
  // Plates stay light with ink words (as drawn on J8-4); their leaders turn light so they show on the dark ground.
  leaderUnder: '#0d1815cc', leaderUnderW: 3.6, leaderW: 1.5,
  labels: Object.fromEntries(Object.entries(DAY.labels).map(([k, l]) => [k, duskLabel(l)])),
  anchorEdge: D_DARK, carryDot: '#a3d0ea',
  wetDisc: '#3d2f12e6',
  callout: {...DAY.callout, lead: D_LIGHT},
  line: D_LIGHT, lineUnder: '#0d1815b3', lineFaint: '#fffdf699',
  keyedUnder: D_DARK,
  track: {under: D_DARK, over: D_BLUE, selUnder: D_LIGHT, selOver: D_BLUE},
  shotDot: D_DARK, shotDotEdge: D_BLUE,
  marker: {fill: D_BLUE, edge: D_DARK, ink: D_BLUE_INK,
    selFill: D_DARK, selEdge: D_BLUE, selInk: D_BLUE, selRing: D_BLUE,
    penFill: D_RUST, penEdge: D_DARK},
  drop: {fill: D_RUST_SOFT, edge: D_RUST, ink: D_RUST, lineUnder: '#0d1815cc', line: D_RUST},
  moveFill: '#a9c8ff33', moveEdge: D_BLUE,
  puttStart: D_DARK, puttStartEdge: D_BLUE,
  cueUnder: D_DARK, cue: D_LIGHT,
  ball: {fill: D_DARK, edge: D_LIGHT, edgeW: 1.8, core: D_BLUE, coreR: 7.5, overlap: D_LIGHT,
    hollowFill: '#0d1815b3', hollowEdge: D_LIGHT, weakFill: '#3d2f12b3', weakEdge: D_AMBER},
  target: {fill: '#a995ff45', edge: D_VIOLET, dot: D_VIOLET, tick: D_VIOLET, reachFill: '#0d1815b3', reachUnder: D_DARK, reach: D_LIGHT},
  aimGold: D_VIOLET, aimCream: D_VIOLET, aimWhite: D_VIOLET, aimDash: D_VIOLET,
  aimUnder: D_DARK, aimRingUnder: D_DARK, aimLineUnder: D_DARK,
  oval: {fill: '#a995ff33', under: '#a995ff00', line: D_VIOLET},
  planOval: {fill: '#a995ff33', line: D_VIOLET},
  planMark: {fill: D_DARK, edge: D_LIGHT, dot: D_LIGHT},
  legRingUnder: D_DARK, legRing: D_LIGHT, legLine: D_LIGHT, legLineW: 2.2, legRingW: 2.4,
  pattern: {caddieFill: '#a995ff33', ownFill: '#a9c8ff2e', caddieUnder: D_DARK, ownUnder: D_DARK, caddieLine: D_VIOLET, ownLine: D_BLUE},
  wetFill: '#f3cd8540', wetEdge: D_AMBER,
  avoidHatch: '#f3cd85b3', avoidEdge: D_AMBER,
  safeFill: '#fffdf61a', safeUnder: '#0d1815cc', safe: D_LIGHT,
  hatch: 'rgba(255,253,246,.4)',
  flag: {cupFill: D_DARK, cupEdge: D_LIGHT, poleUnder: D_DARK, poleUnderW: 4.6, pole: D_LIGHT, poleW: 2.5,
    cloth: '#a80f3a', clothSet: '#a80f3a', clothEdge: D_LIGHT, clothEdgeW: 1.2, hole: D_LIGHT},
  greenCentre: D_LIGHT, pinHalo: '#0d181540', pinHaloEdge: D_LIGHT,
  greenArc: D_LIGHT, greenArcDotEdge: D_DARK,
  puttLine: D_LIGHT, grabFill: '#0d181566', grabEdge: D_LIGHT, puttBall: '#ffffff', puttBallEdge: D_DARK,
  landmarkTree: '#2f5a43', landmark: '#172822', landmarkEdge: D_LIGHT,
  feature: GOLD, featureEdge: '#fff3c9',
  editFill: '#0d181566', editEdge: D_LIGHT, proposed: GOLD, proposedInk: '#fff3c9',
  edge: '#fffdf6cc', edgeChevron: D_LIGHT
});
// A light plan (Daylight or Sun): the overlays that have a light and a dark branch take the light one.
export const isLightPlan = palette => palette === DAY || palette === SUN;
const planFor = look => look === 'dusk' ? DUSK : look === 'sun' ? SUN : DAY;
// The look the map should wear now: the phone's look on the hole screen and its sheets (body[data-route=play]);
// Daylight everywhere else (clubhouse pages, the public guide).
export function currentLook(doc = globalThis.document) {
  const look = doc?.documentElement?.dataset?.look;
  if (look === 'sun' || look === 'daylight') return look;
  return 'dusk';
}
export function paletteFor(mode, {terrain = false, photo = false, look = 'daylight'} = {}) {
  if (terrain || mode === '3d') return PHOTO;
  if (mode === 'map' || mode === 'recap') return planFor(look);
  if (mode === 'satellite') return photo || !DAY_WHILE_PHOTO_MISSING ? PHOTO : planFor(look);
  // The 3D tab while its terrain loads: the flat plan stands in for a moment, drawn as the 3D tab always drew it.
  return PHOTO;
}
// The same answer as a word for the stylesheet: "plan" is the daylight plan, "plan-sun" and "plan-dusk" the two
// looks (glance-map.css styles all three with [data-surface^="plan"] and the tokens of the look), "photo" the photo.
export const surfaceName = palette => palette === DAY ? 'plan' : palette === SUN ? 'plan-sun' : palette === DUSK ? 'plan-dusk' : 'photo';

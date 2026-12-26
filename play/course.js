import {deviceStorage} from './device-storage.js?v=ux-r451317r1';
// One place for the hole list, hole names and the golfer's own tee marks.
// The course file is never changed. Tee marks are kept on this device and laid over it on load.
import course, {about} from './maps/hole-2-shared-course.js?v=ux-r451317r1';
import {TEE_COLORS, teeName} from './tee-cards.js?v=ux-r451317r1';

export const COURSE = course;
export const ABOUT = about;
export const HOLE_NUMBERS = Object.keys(course).map(Number).sort((a, b) => a - b);
export const FRONT_NINE = Object.freeze(HOLE_NUMBERS.slice(0, 9));
export const BACK_NINE = Object.freeze(HOLE_NUMBERS.slice(9));
export const PILOT_HOLES = Object.freeze([...HOLE_NUMBERS]);
export const isFrontNine = number => FRONT_NINE.includes(number);
export const PLAY_VIEW_HOLES = Object.freeze([...HOLE_NUMBERS]);
export const hasPlayViews = number => PLAY_VIEW_HOLES.includes(number);
export const hasClubPatterns = number => hasPlayViews(number);
export const isPar3Trial = number => hasPlayViews(number) && course[number]?.par === 3;
export const isPilotHole = number => PILOT_HOLES.includes(number);

// The shared pond beside the second tee is scenery on the normal drive.
const secondHoleYardageHazards = {...course[2].rings, water: []};
export function yardageHazards(hole) {
  return hole.number === 2 ? secondHoleYardageHazards : hole.rings;
}

export const FIRST_HOLE = HOLE_NUMBERS[0];
export const LAST_HOLE = HOLE_NUMBERS[HOLE_NUMBERS.length - 1];
export const MARKS_KEY = 'roscommon.course.marks.v1';

const METRES_PER_YARD = 0.9144;
const WORDS = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth',
  'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth'];

export function ordinal(n) {
  const v = Number(n), tens = v % 100;
  if (tens >= 11 && tens <= 13) return v + 'th';
  return v + (['th', 'st', 'nd', 'rd'][v % 10] || 'th');
}
export const holeWord = n => WORDS[Number(n)] || ordinal(n);
export const parOf = n => course[n]?.par ?? null;
export const nextHole = n => HOLE_NUMBERS[HOLE_NUMBERS.indexOf(Number(n)) + 1] ?? null;
export const isHole = n => HOLE_NUMBERS.includes(Number(n));

// 45.12.93: the picture of a short hole ends 19 to 26 m behind the middle of the green. A ball over the back is still on the
// hole and measured the same way, so positions run a fifth of the picture's height further there.
export const PAST_GREEN = .2;
export const onHoleMap = p => !!p && Number.isFinite(p.x) && Number.isFinite(p.y) && p.x >= 0 && p.x <= 1 && p.y >= -PAST_GREEN && p.y <= 1;
const validPoint = onHoleMap;
function yardsOn(hole, a, b) {
  return Math.hypot((a.x - b.x) * hole.widthM, (a.y - b.y) * hole.heightM) / METRES_PER_YARD;
}
export function metresBetween(n, a, b) {
  const hole = course[n];
  return !hole || !validPoint(a) || !validPoint(b) ? null : Math.hypot((a.x - b.x) * hole.widthM, (a.y - b.y) * hole.heightM);
}

// The earlier course guide stores these approximate red tee pad centres in
// [along, right] metres in the same hole frame as the current GPS coordinates.
// Daily tee markers can move independently of the mapped pad centre.
const mappedRed = {
  2: [73.4, -9.5, 'Club member’s marked aerial view by the two footbridges.'],
  4: [85.35, -21.63, 'Club flyover at about four seconds.'],
  5: [55, -15, 'Club flyover at two to three seconds, left of the end of the path.'],
  18: [77.98, -46.82, 'Club member’s marked aerial view beside the converging paths.']
};
const shipped = {};
for (const n of HOLE_NUMBERS) {
  const hole = course[n];
  if (!hole.tees) hole.tees = {white: {x: hole.tee.x, y: hole.tee.y, tag: 'surveyed'}};
  const tees = {...hole.tees};
  if (mappedRed[n]) {
    const [along, right, note] = mappedRed[n];
    tees.red = {x: .5 + (right - hole.source.mid) / hole.widthM,
      y: (hole.source.top - along) / hole.heightM, tag: 'surveyed', note};
  }
  shipped[n] = tees;
  // Practice mode walks a demo ball between named spots. Holes 1 and 9 ship with them; build the rest.
  if (!hole.spots) {
    const fairway = (hole.steps || []).find(step => /fairway/i.test(step.label || ''));
    hole.spots = {tee: {x: hole.tee.x, y: hole.tee.y}, ...(fairway ? {fairway: {x: fairway.x, y: fairway.y}} : {}), green: {x: hole.green.x, y: hole.green.y}};
  }
}

const storage = () => deviceStorage();
function readMarks() {
  try {
    const data = JSON.parse(storage()?.getItem(MARKS_KEY) || 'null');
    if (data?.v !== 1 || !data.tees || typeof data.tees !== 'object') return {v: 1, tees: {}};
    return data;
  } catch { return {v: 1, tees: {}}; }
}
let marks = readMarks();

let selectedTee = 'white';
export const activeTee = () => selectedTee;
export function setActiveTee(tee) {
  if (!TEE_COLORS.includes(tee)) return false;
  selectedTee = tee;
  applyMarks();
  return true;
}
export function teeMark(n, tee = selectedTee) {
  const mark = marks.tees?.[n]?.[tee];
  return validPoint(mark) ? {...mark} : null;
}
function knownTee(n, tee) {
  const mark = teeMark(n, tee);
  return mark ? {...mark, tag: 'marked'} : shipped[n]?.[tee];
}
export function teeReference(n, tee = selectedTee) {
  if (!course[n] || !TEE_COLORS.includes(tee)) return null;
  const own = knownTee(n, tee);
  const origin = own || knownTee(n, 'white');
  return {point: {x: origin.x, y: origin.y}, tag: own ? origin.tag : 'estimated',
    referenceTee: own ? tee : 'white', note: origin.note || null};
}
export const teeTag = (n, tee = selectedTee) => teeReference(n, tee)?.tag || 'estimated';
export const teeTrusted = (n, tee = selectedTee) => !!teeReference(n, tee);
export const teeAssumed = (n, tee = selectedTee) => teeTag(n, tee) === 'estimated';
export const shippedTee = (n, tee = selectedTee) => {
  const point = shipped[n]?.[tee];
  return point ? {x: point.x, y: point.y} : null;
};

function applyMarks() {
  for (const n of HOLE_NUMBERS) {
    const hole = course[n];
    for (const tee of TEE_COLORS) {
      const point = knownTee(n, tee);
      if (point) hole.tees[tee] = {...point}; else delete hole.tees[tee];
    }
    const {point, referenceTee} = teeReference(n);
    hole.tee = point;
    hole.yards = Math.round(yardsOn(hole, point, hole.green));
    hole.cardYards = hole.card.yards[selectedTee];
    hole.spots.tee = {...point};
    if (hole.steps?.[0]) Object.assign(hole.steps[0], point, {label: teeName(referenceTee) + ' tee'});
  }
}
applyMarks();
export function reloadMarks() { marks = readMarks(); applyMarks(); }

// Start each mutation with the latest stored colours/holes, including marks
// saved by another tab. Publish it to the map only after the write succeeds.
function storeMark(n, tee, replacement) {
  if (!isHole(n) || !TEE_COLORS.includes(tee)) return null;
  const next = readMarks();
  const row = {...next.tees[n]};
  const previous = validPoint(row[tee]) ? {...row[tee]} : null;
  if (replacement) row[tee] = {...replacement};
  else delete row[tee];
  if (Object.keys(row).length) next.tees[n] = row; else delete next.tees[n];
  try {
    const store = storage();
    if (!store) return null;
    store.setItem(MARKS_KEY, JSON.stringify(next));
  } catch { return null; }
  marks = next;
  applyMarks();
  return {mark: replacement, previous};
}
export function markTee(n, point, details = {}, tee = selectedTee) {
  if (!validPoint(point)) return null;
  return storeMark(n, tee, {x: point.x, y: point.y, lat: details.lat ?? null, lon: details.lon ?? null,
    accuracyM: Number.isFinite(details.accuracyM) ? Math.round(details.accuracyM * 10) / 10 : null,
    time: details.time || new Date().toISOString()});
}
export function removeTeeMark(n, tee = selectedTee) {
  return !!storeMark(n, tee, null)?.previous;
}
export function restoreTeeMark(n, previous, tee = selectedTee) {
  if (!previous) return removeTeeMark(n, tee);
  return validPoint(previous) && !!storeMark(n, tee, previous);
}
export const marksText = () => JSON.stringify(marks, null, 1);
export const unmarkedTees = (tee = selectedTee) => HOLE_NUMBERS.filter(n => teeTag(n, tee) === 'estimated');

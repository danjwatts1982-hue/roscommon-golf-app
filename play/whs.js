// R&A Course Handicap Calculator, Roscommon Golf Club, Roscommon Town, Ireland.
// Full 18-hole ratings checked on 30 November 2026. The card identifies the rated player group.
const source = 'The R&A · Roscommon Golf Club';
const sourceUrl = 'https://www.randa.org/course-handicap-calculator';
const rating = (courseRating, slopeRating, par) => Object.freeze({courseRating,slopeRating,par,source,sourceUrl});
const ratings = new Map([
  ['blue/men', rating(72.6,129,72)], ['white/men', rating(71.4,127,72)],
  ['green/men', rating(70.5,124,72)], ['green/women', rating(76.8,136,73)],
  ['red/men', rating(67.3,115,72)], ['red/women', rating(73.1,127,73)]
]);
export const teeRating = (tee,card) => ratings.get(tee + '/' + card) ?? null;
export const validIndex = n => Number.isFinite(n) && Math.abs(n) <= 54 && Number.isInteger(n * 10);
export const validAllowance = n => [85,90,95,100].includes(n);
export const formatIndex = n => validIndex(n) ? (n < 0 ? '+' : '') + Math.abs(n).toFixed(1) : '';

export function parseIndex(text) {
  const raw = String(text ?? '').trim().replace(',', '.');
  if (!/^\+?\d{1,2}(?:\.\d)?$/.test(raw)) return null;
  const magnitude = Number(raw);
  if (!validIndex(magnitude)) return null;
  return magnitude && raw.startsWith('+') ? -magnitude : magnitude;
}

// WHS Rules 6.1a and 6.2a. Carry full precision through the allowance.
// Working in integer tenths keeps a true half (including a plus handicap) on the correct side of rounding.
export function calculateHandicap(index, rating, allowance) {
  if (!validIndex(index) || !validAllowance(allowance) || !rating) return null;
  const {courseRating,slopeRating,par} = rating;
  if (!Number.isFinite(courseRating) || !Number.isInteger(courseRating * 10) || courseRating <= 0 ||
      !Number.isInteger(slopeRating) || slopeRating < 55 || slopeRating > 155 ||
      !Number.isInteger(par) || par <= 0) return null;
  const numerator = Math.round(index * 10) * slopeRating + (Math.round(courseRating * 10) - par * 10) * 113;
  return {unrounded:numerator / 1130, course:Math.floor((numerator + 565) / 1130),
    playing:Math.floor((numerator * allowance + 56500) / 113000)};
}

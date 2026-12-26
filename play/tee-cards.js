// Roscommon Golf Club's 18-hole printed card, page 2. The four sets of lengths
// are stored in the course data in their original metres and per-hole rounded yards.
import course from './maps/hole-2-shared-course.js?v=ux-r451317r1';

export const CARD_SOURCE = 'https://www.roscommongolfclub.ie/wp-content/uploads/2022/11/Ros-golf-club-Cover-1.pdf#page=2';
export const TEE_COLORS = Object.freeze(['blue', 'white', 'green', 'red']);
export const teeName = tee => TEE_COLORS.includes(tee) ? tee[0].toUpperCase() + tee.slice(1) : '';

function card(id, label, pars, indexes) {
  return Object.freeze({id, label, verified: true, pars: Object.freeze(pars), indexes: Object.freeze(indexes)});
}
const cards = Object.freeze({
  men: card('men', "Men’s card", [4,4,4,5,4,3,5,4,3,4,5,3,4,4,5,3,4,4], [10,6,14,16,2,12,18,4,8,3,17,11,5,7,13,15,9,1]),
  women: card('women', "Women’s card", [4,4,4,5,4,3,5,5,3,4,5,3,4,4,5,3,4,4], [2,10,16,12,4,18,6,14,8,3,15,13,1,9,11,17,7,5])
});
const unknown = Object.freeze({id: null, label: 'Unverified card', verified: false,
  pars: Object.freeze(Array(18).fill(null)), indexes: Object.freeze(Array(18).fill(null))});

// These are the profiles paired with those tees on the printed card.
export const defaultCardForTee = tee => TEE_COLORS.includes(tee) ? (tee === 'red' ? 'women' : 'men') : null;

// 42.0.7 (the owner's rule): the tees each card offers when a golfer picks where to play from. Men play Green, White and
// Blue; women play Red and Green (both carry official women's ratings, whs.js). Longest first, as TEE_COLORS.
// Display only: saved rounds, the visitor guide and the course pages keep all four tees' lengths.
export const CARD_TEES = Object.freeze({men: Object.freeze(['blue', 'white', 'green']), women: Object.freeze(['green', 'red'])});
export const teesForCard = card => CARD_TEES[card === 'women' ? 'women' : 'men'];
export const defaultTeeForCard = card => card === 'women' ? 'red' : 'white';
export const teeOnCard = (tee, card) => teesForCard(card).includes(tee);
// The tees a picker shows: the card's own, plus a stored choice that is not on that card. Such a choice is never changed
// silently: it stays selected and shown (in its place in the longest-first order) until the golfer picks another.
export function teeChoices(card, current) {
  const own = teesForCard(card);
  return TEE_COLORS.filter(t => own.includes(t) || t === current);
}
// The plain line a picker shows under a kept choice that is not on the card, or '' when there is nothing to say.
export function teeOffCardNote(tee, card) {
  if (!TEE_COLORS.includes(tee) || teeOnCard(tee, card)) return '';
  return teeName(tee) + ' isn’t on the ' + (card === 'women' ? 'women’s' : 'men’s') + ' card. It stays chosen until you pick another.';
}
export function resolveRoundCard(tee, preferredCard, override) {
  if (Object.hasOwn(cards, override)) return override;
  if (Object.hasOwn(cards, preferredCard)) return preferredCard;
  return defaultCardForTee(tee || 'white');
}
export const scoringCard = (id = 'men') => Object.hasOwn(cards, id) ? cards[id] : unknown;

export function holeInfo(number, tee = 'white', profile = defaultCardForTee(tee)) {
  const hole = course[number];
  const score = profile && typeof profile === 'object' ? profile : scoringCard(profile);
  return {metres: hole?.card?.metres?.[tee] ?? null, yards: hole?.card?.yards?.[tee] ?? null,
    par: score.pars?.[number - 1] ?? null, index: score.indexes?.[number - 1] ?? null};
}

export function teeTotal(tee, unit = 'yd') {
  if (!TEE_COLORS.includes(tee)) return null;
  const key = unit === 'm' ? 'metres' : 'yards';
  return Object.values(course).reduce((sum, hole) => sum + hole.card[key][tee], 0);
}

// Shared course defaults. A saved tee remains explicit, even on an unrated card.
export const courseDefaults = preferredCard => ({
  tee: defaultTeeForCard(preferredCard), unit: 'yd'
});

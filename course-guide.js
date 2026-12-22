import {roundCardHole} from './play/round-card.js?v=ux-r451260r1';
import {resolveRoundCard, scoringCard} from './play/tee-cards.js?v=ux-r451260r1';

// Tee distances and pars from Roscommon Golf Club’s printed course card.
export const holes = [
  {
    number: 1, name: "The First", parMen: 4, parWomen: 4,
    metres: {red: 299, green: 303, white: 307, blue: 307},
    yards: {red: 327, green: 331, white: 336, blue: 336}
  },
  {
    number: 2, name: "The Second", parMen: 4, parWomen: 4,
    metres: {red: 270, green: 343, white: 352, blue: 359},
    yards: {red: 295, green: 375, white: 385, blue: 393}
  },
  {
    number: 3, name: "The Third", parMen: 4, parWomen: 4,
    metres: {red: 234, green: 294, white: 300, blue: 310},
    yards: {red: 256, green: 322, white: 328, blue: 339}
  },
  {
    number: 4, name: "The Fourth", parMen: 5, parWomen: 5,
    metres: {red: 369, green: 450, white: 462, blue: 474},
    yards: {red: 404, green: 492, white: 505, blue: 518}
  },
  {
    number: 5, name: "The Fifth", parMen: 4, parWomen: 4,
    metres: {red: 308, green: 355, white: 363, blue: 373},
    yards: {red: 337, green: 388, white: 397, blue: 408}
  },
  {
    number: 6, name: "The Sixth", parMen: 3, parWomen: 3,
    metres: {red: 140, green: 128, white: 149, blue: 156},
    yards: {red: 153, green: 140, white: 163, blue: 171}
  },
  {
    number: 7, name: "The Seventh", parMen: 5, parWomen: 5,
    metres: {red: 400, green: 398, white: 403, blue: 408},
    yards: {red: 437, green: 435, white: 441, blue: 446}
  },
  {
    number: 8, name: "The Eighth", parMen: 4, parWomen: 5,
    metres: {red: 369, green: 374, white: 380, blue: 394},
    yards: {red: 404, green: 409, white: 416, blue: 431}
  },
  {
    number: 9, name: "The Ninth", parMen: 3, parWomen: 3,
    metres: {red: 153, green: 150, white: 163, blue: 170},
    yards: {red: 167, green: 164, white: 178, blue: 186}
  },
  {
    number: 10, name: "The Tenth", parMen: 4, parWomen: 4,
    metres: {red: 318, green: 362, white: 367, blue: 410},
    yards: {red: 348, green: 396, white: 401, blue: 448}
  },
  {
    number: 11, name: "The Eleventh", parMen: 5, parWomen: 5,
    metres: {red: 360, green: 442, white: 455, blue: 466},
    yards: {red: 394, green: 483, white: 498, blue: 510}
  },
  {
    number: 12, name: "The Twelfth", parMen: 3, parWomen: 3,
    metres: {red: 125, green: 116, white: 130, blue: 152},
    yards: {red: 137, green: 127, white: 142, blue: 166}
  },
  {
    number: 13, name: "The Thirteenth", parMen: 4, parWomen: 4,
    metres: {red: 315, green: 346, white: 361, blue: 399},
    yards: {red: 344, green: 378, white: 395, blue: 436}
  },
  {
    number: 14, name: "The Fourteenth", parMen: 4, parWomen: 4,
    metres: {red: 298, green: 345, white: 357, blue: 368},
    yards: {red: 326, green: 377, white: 390, blue: 402}
  },
  {
    number: 15, name: "The Fifteenth", parMen: 5, parWomen: 5,
    metres: {red: 366, green: 438, white: 456, blue: 477},
    yards: {red: 400, green: 479, white: 499, blue: 522}
  },
  {
    number: 16, name: "The Sixteenth", parMen: 3, parWomen: 3,
    metres: {red: 106, green: 112, white: 118, blue: 122},
    yards: {red: 116, green: 122, white: 129, blue: 133}
  },
  {
    number: 17, name: "The Seventeenth", parMen: 4, parWomen: 4,
    metres: {red: 313, green: 318, white: 325, blue: 335},
    yards: {red: 342, green: 348, white: 355, blue: 366}
  },
  {
    number: 18, name: "The Eighteenth", parMen: 4, parWomen: 4,
    metres: {red: 306, green: 351, white: 383, blue: 389},
    yards: {red: 335, green: 384, white: 419, blue: 425}
  }
];

export function guideScorecard(tee, preference, activeState) {
  if (!activeState) return scoringCard(resolveRoundCard(tee, preference));
  // Browsing another tee changes its distance while the round keeps its saved card.
  const card = scoringCard(resolveRoundCard(activeState.tee, activeState.card));
  if (!activeState.cardHoles) return card;
  const rows = holes.map(hole => roundCardHole(activeState, hole.number));
  return {...card, pars:rows.map(row => row.par), indexes:rows.map(row => row.index)};
}

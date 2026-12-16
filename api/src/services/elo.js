const K_FACTOR = 32;
const MIN_RATING = 100;

/**
 * Computes updated Elo ratings for two players.
 * score1: 1 (player 1 wins), 0.5 (draw), 0 (player 2 wins)
 */
export function calculateElo(rating1, rating2, score1) {
  const expected1 = 1 / (1 + 10 ** ((rating2 - rating1) / 400));
  const expected2 = 1 - expected1;
  const score2 = 1 - score1;

  const newRating1 = Math.max(MIN_RATING, Math.round(rating1 + K_FACTOR * (score1 - expected1)));
  const newRating2 = Math.max(MIN_RATING, Math.round(rating2 + K_FACTOR * (score2 - expected2)));

  return {
    rating1After: newRating1,
    rating2After: newRating2,
    delta1: newRating1 - rating1,
    delta2: newRating2 - rating2,
  };
}

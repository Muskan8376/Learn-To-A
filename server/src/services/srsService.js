/**
 * Spaced Repetition Service — SM-2 Algorithm
 *
 * Calculates the next review date and interval based on the user's
 * self-reported quality rating for a flashcard.
 *
 * Rating scale:
 *   1 = Hard    (complete blackout, reset)
 *   2 = Good    (recalled with effort)
 *   3 = Easy    (recalled instantly)
 */

const calculateNextReview = ({ srs_interval, srs_ease_factor, srs_repetitions, rating }) => {
  let interval = srs_interval;
  let easeFactor = srs_ease_factor;
  let repetitions = srs_repetitions;

  if (rating < 2) {
    // ── Hard: Reset the card ────────────────────
    repetitions = 0;
    interval = 1;
  } else {
    // ── Good / Easy: Advance the card ───────────
    if (repetitions === 0) {
      interval = 1;
    } else if (repetitions === 1) {
      interval = 6;
    } else {
      interval = Math.round(interval * easeFactor);
    }
    repetitions += 1;
  }

  // Adjust ease factor (never below 1.3)
  // SM-2 formula: EF' = EF + (0.1 - (3 - q) * (0.08 + (3 - q) * 0.02))
  // where q is the quality (mapped: 1->1, 2->3, 3->5 for SM-2's 0-5 scale)
  const q = rating === 1 ? 1 : rating === 2 ? 3 : 5;
  easeFactor = easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  if (easeFactor < 1.3) easeFactor = 1.3;

  // Calculate the next review date
  const nextReviewDate = new Date();
  nextReviewDate.setDate(nextReviewDate.getDate() + interval);

  return {
    srs_interval: interval,
    srs_ease_factor: parseFloat(easeFactor.toFixed(2)),
    srs_repetitions: repetitions,
    next_review_date: nextReviewDate,
  };
};

module.exports = { calculateNextReview };

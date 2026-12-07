export function calculatePoints(score: number, maxScore: number) {
  if (!Number.isSafeInteger(score) || !Number.isSafeInteger(maxScore) || score < 0 ||
      maxScore < 1 || score > maxScore || !Number.isSafeInteger(10 + 2 * score)) {
    throw new RangeError('Invalid activity score')
  }
  return 10 + 2 * score
}

import type { ActivityResult } from '../shared/contracts'

export function generateReport(studentId: string, records: readonly ActivityResult[]) {
  const attempts = records.length
  const totals = records.reduce((sum, result) => ({
    points: sum.points + result.pointsEarned,
    percentages: sum.percentages + result.score / result.maxScore * 100,
  }), { points: 0, percentages: 0 })
  return {
    studentId, attempts, averageScorePercentage: attempts ? totals.percentages / attempts : null,
    totalPoints: totals.points,
  }
}

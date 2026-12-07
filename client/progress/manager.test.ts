import { expect, it } from 'vitest'
import type { CoinSnapshot, LocalProgressRecord } from '../../shared/contracts'
import { projectCoins } from './manager'

it('reconciles a lost acknowledgement using receipts regardless of local sync status', () => {
  const pending: LocalProgressRecord = {
    result: { attemptId: 'a', studentId: 'ST001', activityId: 'number', score: 4, maxScore: 5, pointsEarned: 18, completionTime: '2026-12-07T01:00:00.000Z' },
    syncStatus: 'PENDING', retryCount: 1,
  }
  const snapshot: CoinSnapshot = {
    profiles: [{ studentId: 'ST001', displayName: 'Student 1', avatar: 'avatars/student-01.png', synchronizedPoints: 36 }],
    includedAttemptIds: ['a'], fetchedAt: '2026-12-07T01:00:00.000Z',
  }
  const synced = { ...pending, syncStatus: 'SYNCED' as const }
  expect(projectCoins([pending], snapshot, 'ST001')).toEqual({ total: 36, local: 0 })
  expect(projectCoins([synced], snapshot, 'ST001')).toEqual({ total: 36, local: 0 })
  expect(projectCoins([synced], undefined, 'ST001')).toEqual({ total: null, local: 18 })
  expect(projectCoins([synced], { ...snapshot, includedAttemptIds: [] }, 'ST001')).toEqual({ total: 54, local: 18 })
})

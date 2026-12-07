import type { CoinSnapshot, LocalProgressRecord } from '../../shared/contracts'

export function projectCoins(records: LocalProgressRecord[], snapshot: CoinSnapshot | undefined, studentId: string) {
  const server = snapshot?.profiles.find(profile => profile.studentId === studentId)
  const included = new Set(server ? snapshot?.includedAttemptIds : [])
  const local = records.reduce((total, { result }) =>
    result.studentId === studentId && !included.has(result.attemptId) ? total + result.pointsEarned : total, 0)
  return { total: server ? server.synchronizedPoints + local : null, local }
}

export interface StudentProfile {
  studentId: string
  displayName: string
  avatar: string
}

export interface ManagedStudentProfile extends StudentProfile {
  archivedAt: string | null
  createdAt: string
  updatedAt: string
  version: number
}

export interface ActivityResult {
  readonly attemptId: string
  readonly studentId: string
  readonly activityId: string
  readonly score: number
  readonly maxScore: number
  readonly pointsEarned: number
  readonly completionTime: string
}

export interface LocalProgressRecord {
  result: ActivityResult
  syncStatus: 'PENDING' | 'SYNCED'
  retryCount: number
  lastSyncError?: string
  nextRetryAt?: number
  retryBlocked?: boolean
}

export interface CoinSnapshot {
  profiles: Array<StudentProfile & { synchronizedPoints: number }>
  includedAttemptIds: string[]
  fetchedAt: string
}

export const attemptIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
export const identifierPattern = /^[a-z0-9][a-z0-9_-]{0,63}$/i

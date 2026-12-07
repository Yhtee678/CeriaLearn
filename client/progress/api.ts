import { identifierPattern, type CoinSnapshot, type StudentProfile } from '../../shared/contracts'

export class ApiError extends Error {
  constructor(readonly status: number, readonly retryAfter = 0) {
    super(status === 0 ? 'Network unavailable' : 'API response ' + status)
  }
}

export async function json(path: string, body?: unknown): Promise<unknown> {
  let response: Response
  try {
    response = await fetch('/api' + path, {
      ...(body === undefined ? {} : { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } }),
      signal: AbortSignal.timeout(5000),
      cache: 'no-store',
    })
  } catch {
    throw new ApiError(0)
  }
  if (!response.ok) {
    const retry = response.headers.get('retry-after')
    const seconds = retry === null ? 0 : Number(retry)
    const delay = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(retry!) - Date.now()
    throw new ApiError(response.status, Math.max(0, delay || 0))
  }
  try { return await response.json() } catch (error) { throw new ApiError(error instanceof SyntaxError ? 422 : 0) }
}

export function profile(input: unknown): StudentProfile {
  if (!input || typeof input !== 'object') throw new ApiError(422)
  const { studentId, displayName, avatar } = input as Record<string, unknown>
  if (typeof studentId !== 'string' || !identifierPattern.test(studentId) ||
      typeof displayName !== 'string' || !displayName.trim() || [...displayName].length > 40 || /\p{Cc}/u.test(displayName) ||
      typeof avatar !== 'string' || !/^avatars\/student-0[1-5]\.png$/.test(avatar)) throw new ApiError(422)
  return { studentId, displayName, avatar }
}

export function validateProfiles<T extends StudentProfile>(profiles: T[]) {
  if (new Set(profiles.map(value => value.studentId)).size !== profiles.length) throw new ApiError(422)
  return profiles
}

export function validateSnapshot(value: unknown, ids: string[]): CoinSnapshot {
  if (!value || typeof value !== 'object') throw new ApiError(422)
  const { profiles, includedAttemptIds, fetchedAt } = value as Record<string, unknown>
  if (!Array.isArray(profiles) || !Array.isArray(includedAttemptIds) ||
      typeof fetchedAt !== 'string' || !Number.isFinite(Date.parse(fetchedAt)) ||
      new Date(fetchedAt).toISOString() !== fetchedAt) throw new ApiError(422)
  const requested = new Set(ids)
  if (includedAttemptIds.some(id => !requested.has(id)) ||
      new Set(includedAttemptIds).size !== includedAttemptIds.length) throw new ApiError(422)
  const validated = validateProfiles(profiles.map(input => {
    const base = profile(input)
    const points = input.synchronizedPoints
    if (!Number.isSafeInteger(points) || points < 0) throw new ApiError(422)
    return { ...base, synchronizedPoints: points }
  }))
  return { profiles: validated, includedAttemptIds, fetchedAt }
}

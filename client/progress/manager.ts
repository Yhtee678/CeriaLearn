import { identifierPattern, type ActivityResult, type CoinSnapshot, type LocalProgressRecord, type StudentProfile } from '../../shared/contracts'
import { LocalStore } from './store'

async function coordinated<T>(operation: () => Promise<T>): Promise<T> {
  return navigator.locks ? navigator.locks.request('cerialearn-progress', operation) : operation()
}

class ApiError extends Error {
  constructor(readonly status: number, readonly retryAfter = 0) {
    super(status === 0 ? 'Network unavailable' : 'API response ' + status)
  }
}

async function json(path: string, body?: unknown): Promise<unknown> {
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

function profile(input: unknown): StudentProfile {
  if (!input || typeof input !== 'object') throw new ApiError(422)
  const { studentId, displayName, avatar } = input as Record<string, unknown>
  if (typeof studentId !== 'string' || !identifierPattern.test(studentId) ||
      typeof displayName !== 'string' || !displayName.trim() || [...displayName].length > 40 || /\p{Cc}/u.test(displayName) ||
      typeof avatar !== 'string' || !/^avatars\/student-0[1-5]\.png$/.test(avatar)) throw new ApiError(422)
  return { studentId, displayName, avatar }
}

function validateProfiles<T extends StudentProfile>(profiles: T[]) {
  if (new Set(profiles.map(value => value.studentId)).size !== profiles.length) throw new ApiError(422)
  return profiles
}

function validateSnapshot(value: unknown, ids: string[]): CoinSnapshot {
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

export function projectCoins(records: LocalProgressRecord[], snapshot: CoinSnapshot | undefined, studentId: string) {
  const server = snapshot?.profiles.find(profile => profile.studentId === studentId)
  const included = new Set(server ? snapshot?.includedAttemptIds : [])
  const local = records.reduce((total, { result }) =>
    result.studentId === studentId && !included.has(result.attemptId) ? total + result.pointsEarned : total, 0)
  return { total: server ? server.synchronizedPoints + local : null, local }
}

export class ProgressManager {
  private readonly store = new LocalStore()
  private readonly channel = typeof BroadcastChannel === 'undefined' ? undefined : new BroadcastChannel('cerialearn-progress')
  private listen = () => {}
  private timer?: ReturnType<typeof setTimeout>
  private running = false
  private queued = false
  private reconnect = false
  private started = false
  private snapshotRequest?: Promise<boolean>
  private stale = true
  private rosterStale = true

  start(listener: () => void) {
    if (this.started) return
    this.started = true
    this.listen = listener
    if (this.channel) this.channel.onmessage = this.onExternalChange
    window.addEventListener('online', this.onReconnect)
    window.addEventListener('offline', this.onOffline)
    window.addEventListener('focus', this.onExternalChange)
    this.kick()
  }

  stop() {
    this.started = false
    clearTimeout(this.timer)
    if (this.channel) this.channel.onmessage = null
    window.removeEventListener('online', this.onReconnect)
    window.removeEventListener('offline', this.onOffline)
    window.removeEventListener('focus', this.onExternalChange)
    this.listen = () => {}
  }

  private onExternalChange = () => this.listen()

  private onOffline = () => {
    this.stale = true
    this.rosterStale = true
    this.listen()
  }

  private onReconnect = () => {
    this.reconnect = true
    this.kick()
    void this.refreshRoster().catch(() => {}).finally(() => this.refreshSnapshot())
  }

  private notify() {
    this.listen()
    this.channel?.postMessage('changed')
  }

  async refreshRoster() {
    return coordinated(async () => {
      try {
        const body = await json('/students')
        if (!Array.isArray(body)) throw new ApiError(422)
        const profiles = validateProfiles(body.map(profile))
        await this.store.saveRoster(profiles, new Date().toISOString())
        this.rosterStale = false
        this.notify()
        return profiles
      } catch (error) {
        if (!(error instanceof ApiError) || (error.status !== 0 && error.status < 500)) throw error
        const cached = await this.store.getRoster()
        if (!cached) throw error
        this.rosterStale = true
        this.notify()
        return cached.profiles
      }
    })
  }

  async view() {
    const [cache, records] = await Promise.all([this.store.getRoster(), this.store.getRecords()])
    return { cache, records, rosterStale: this.rosterStale || !navigator.onLine, stale: this.stale || !navigator.onLine || !navigator.locks }
  }

  refreshSnapshot(): Promise<boolean> {
    if (this.snapshotRequest) return this.snapshotRequest
    this.snapshotRequest = this.fetchSnapshot().finally(() => { this.snapshotRequest = undefined })
    return this.snapshotRequest
  }

  private async fetchSnapshot() {
    try {
      if (!navigator.locks || !navigator.onLine) throw new Error('Snapshot unavailable')
      await coordinated(async () => {
        const records = await this.store.getRecords()
        const ids = records.map(({ result }) => result.attemptId)
        if (ids.length > 500) throw new Error('Snapshot would exceed receipt limit')
        const snapshot = validateSnapshot(await json('/students/coin-snapshot', { attemptIds: ids }), ids)
        await this.store.saveRoster(snapshot.profiles.map(({ studentId, displayName, avatar }) =>
          ({ studentId, displayName, avatar })), snapshot.fetchedAt, snapshot)
      })
      this.stale = false
      this.rosterStale = false
    } catch {
      this.stale = true
    }
    this.notify()
    return !this.stale
  }

  async recordResult(result: ActivityResult) {
    await coordinated(() => this.store.saveResult(result))
    this.notify()
    this.kick()
    void this.refreshSnapshot()
  }

  private kick() {
    if (!this.started) return
    if (this.running) {
      this.queued = true
      return
    }
    clearTimeout(this.timer)
    this.running = true
    void this.scan()
  }

  private async scan() {
    let nextAt = Infinity
    try {
      do {
        this.queued = false
        const reconnect = this.reconnect
        this.reconnect = false
        nextAt = Infinity
        if (!navigator.onLine) break
        const pending = await this.store.getPendingRecords()
        for (const record of pending) {
          if (!this.started || !navigator.onLine) break
          if (record.retryBlocked) continue
          const due = record.nextRetryAt ?? 0
          if (due > Date.now() && !reconnect) {
            nextAt = Math.min(nextAt, due)
            continue
          }
          nextAt = Math.min(nextAt, await this.sync(record.result.attemptId, reconnect))
        }
      } while (this.started && this.queued)
    } catch {
      nextAt = Date.now() + 2000
    } finally {
      this.running = false
      if (this.started && Number.isFinite(nextAt)) this.timer = setTimeout(() => this.kick(), Math.max(0, nextAt - Date.now()))
    }
  }

  private async sync(attemptId: string, reconnect: boolean) {
    let confirmed = false
    const nextAt = await coordinated(async () => {
      const record = await this.store.getRecord(attemptId)
      if (!this.started || record?.syncStatus !== 'PENDING' || record.retryBlocked) return Infinity
      if (!reconnect && (record.nextRetryAt ?? 0) > Date.now()) return record.nextRetryAt!
      const { result } = record
      let ack: unknown
      try {
        ack = await json('/progress', result)
        if (!ack || typeof ack !== 'object' || !('attemptId' in ack) || !('status' in ack) ||
            ack.attemptId !== result.attemptId || ack.status !== 'SYNCED') throw new ApiError(422)
      } catch (error) {
        const retryCount = record.retryCount + 1
        const retryBlocked = error instanceof ApiError && error.status >= 400 && error.status < 500 && error.status !== 429
        const delay = Math.max(1000 * Math.min(30, 2 ** retryCount), error instanceof ApiError ? error.retryAfter : 0)
        const nextRetryAt = retryBlocked ? undefined : Date.now() + delay
        await this.store.updatePending(result.attemptId, {
          retryCount, retryBlocked, nextRetryAt, lastSyncError: error instanceof Error ? error.message : 'Sync failed',
        })
        return nextRetryAt ?? Infinity
      }
      await this.store.updatePending(result.attemptId, {
        syncStatus: 'SYNCED', lastSyncError: undefined, nextRetryAt: undefined, retryBlocked: false,
      })
      confirmed = true
      return Infinity
    })
    this.notify()
    if (confirmed) void this.refreshSnapshot()
    return nextAt
  }
}

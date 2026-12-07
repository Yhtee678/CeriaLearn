import { type ActivityResult, type LocalProgressRecord } from '../../shared/contracts'
import { LocalStore } from './store'
import { ApiError, json, profile, validateProfiles, validateSnapshot } from './api'

// Allow a preceding five-second network request plus time for its local transaction.
const LOCK_ACQUISITION_TIMEOUT_MS = 6000

class ProgressLockTimeoutError extends Error {
  constructor() {
    super('Timed out waiting to coordinate progress')
    this.name = 'ProgressLockTimeoutError'
  }
}

async function coordinated<T>(operation: () => Promise<T>): Promise<T> {
  if (!navigator.locks) return operation()
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(new ProgressLockTimeoutError()), LOCK_ACQUISITION_TIMEOUT_MS)
  try {
    return await navigator.locks.request('cerialearn-progress', { signal: controller.signal }, () => {
      clearTimeout(timer)
      return operation()
    })
  } finally {
    clearTimeout(timer)
  }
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

import type { ActivityResult, CoinSnapshot, LocalProgressRecord, StudentProfile } from '../../shared/contracts'

export interface RosterCache {
  key: 'activeRoster'
  profiles: StudentProfile[]
  fetchedAt: string
  coinSnapshot?: CoinSnapshot
}

function request<T>(operation: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    operation.onsuccess = () => resolve(operation.result)
    operation.onerror = () => reject(operation.error)
  })
}

export class LocalStore {
  private readonly db = new Promise<IDBDatabase>((resolve, reject) => {
    const opening = indexedDB.open('cerialearn-local', 2)
    opening.onupgradeneeded = () => {
      const db = opening.result
      const records = db.objectStoreNames.contains('progressRecords')
        ? opening.transaction!.objectStore('progressRecords')
        : db.createObjectStore('progressRecords', { keyPath: 'result.attemptId' })
      if (!records.indexNames.contains('syncStatus')) records.createIndex('syncStatus', 'syncStatus')
      if (!db.objectStoreNames.contains('studentProfileCache')) {
        db.createObjectStore('studentProfileCache', { keyPath: 'key' })
      }
    }
    opening.onsuccess = () => {
      opening.result.onversionchange = () => opening.result.close()
      resolve(opening.result)
    }
    opening.onerror = () => reject(opening.error)
  })

  private async run<T>(
    name: 'progressRecords' | 'studentProfileCache',
    mode: IDBTransactionMode,
    callback: (store: IDBObjectStore) => Promise<T>,
  ): Promise<T> {
    const tx = (await this.db).transaction(name, mode)
    const finished = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error ?? new Error('Local transaction aborted'))
    })
    try {
      const [value] = await Promise.all([callback(tx.objectStore(name)), finished])
      return value
    } catch (error) {
      try { tx.abort() } catch { /* already finished */ }
      throw error
    }
  }

  saveResult(result: ActivityResult) {
    return this.run('progressRecords', 'readwrite', async store => {
      const old = await request<LocalProgressRecord | undefined>(store.get(result.attemptId))
      if (old) {
        const fields = Object.keys(result) as Array<keyof ActivityResult>
        if (fields.some(field => result[field] !== old.result[field])) throw new Error('Local attempt conflict')
        return
      }
      await request(store.add({ result, syncStatus: 'PENDING', retryCount: 0 } satisfies LocalProgressRecord))
    })
  }

  getRecords(): Promise<LocalProgressRecord[]> {
    return this.run('progressRecords', 'readonly', store => request(store.getAll()))
  }

  getPendingRecords(): Promise<LocalProgressRecord[]> {
    return this.run('progressRecords', 'readonly', store => request(store.index('syncStatus').getAll('PENDING')))
  }

  getRecord(attemptId: string): Promise<LocalProgressRecord | undefined> {
    return this.run('progressRecords', 'readonly', store => request(store.get(attemptId)))
  }

  updatePending(attemptId: string, update: Omit<Partial<LocalProgressRecord>, 'result'>) {
    return this.run('progressRecords', 'readwrite', async store => {
      const record: LocalProgressRecord | undefined = await request(store.get(attemptId))
      if (record?.syncStatus === 'PENDING') await request(store.put({ ...record, ...update }))
    })
  }

  getRoster(): Promise<RosterCache | undefined> {
    return this.run('studentProfileCache', 'readonly', store => request(store.get('activeRoster')))
  }

  saveRoster(profiles: StudentProfile[], fetchedAt: string, snapshot?: CoinSnapshot) {
    return this.run('studentProfileCache', 'readwrite', async store => {
      const previous: RosterCache | undefined = await request(store.get('activeRoster'))
      await request(store.put({
        key: 'activeRoster', profiles, fetchedAt, coinSnapshot: snapshot ?? previous?.coinSnapshot,
      } satisfies RosterCache))
    })
  }
}

import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { openDatabase, ProgressRepository } from './database'
import { createApp } from './app'

const result = {
  attemptId: randomUUID(), studentId: 'ST001', activityId: 'number',
  score: 3, maxScore: 5, pointsEarned: 16, completionTime: new Date().toISOString(),
}

describe('public progress and coin APIs', () => {
  it('reconciles a repeated submission and excludes archived profiles from receipts', async () => {
    const db = await openDatabase(':memory:')
    const server = createApp(db).listen(0, '127.0.0.1')
    try {
      await new Promise<void>((resolve, reject) => server.once('listening', resolve).once('error', reject))
      const address = server.address()
      if (!address || typeof address === 'string') throw new Error('Missing HTTP server address')
      const api = 'http://127.0.0.1:' + address.port + '/api'
      const post = (route: string, body: unknown) => fetch(api + route, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      })

      const roster = await (await fetch(api + '/students')).json()
      expect(roster).toHaveLength(5)
      expect(Object.keys(roster[0]).sort()).toEqual(['avatar', 'displayName', 'studentId'])

      const inserted = await post('/progress', result)
      expect(inserted.status).toBe(201)
      await inserted.body?.cancel()
      const repeated = await post('/progress', result)
      expect(repeated.status).toBe(200)
      expect(await repeated.json()).toEqual({ attemptId: result.attemptId, status: 'SYNCED' })
      expect((await post('/progress', { ...result, score: 4, pointsEarned: 18 })).status).toBe(409)
      expect((await post('/progress', { ...result, pointsEarned: 18 })).status).toBe(400)

      const snapshotResponse = await post('/students/coin-snapshot', { attemptIds: [result.attemptId] })
      expect(snapshotResponse.headers.get('cache-control')).toBe('no-store')
      const snapshot = await snapshotResponse.json()
      expect(snapshot.profiles[0].synchronizedPoints).toBe(16)
      expect(snapshot.includedAttemptIds).toEqual([result.attemptId])
      const ids = Array.from({ length: 500 }, () => randomUUID())
      expect((await post('/students/coin-snapshot', { attemptIds: ids })).status).toBe(200)
      expect((await post('/students/coin-snapshot', { attemptIds: [...ids, randomUUID()] })).status).toBe(400)
      expect((await post('/students/coin-snapshot', { attemptIds: [result.attemptId, result.attemptId.toUpperCase()] })).status).toBe(400)

      db.prepare('UPDATE students SET archived_at = ? WHERE student_id = ?').run(new Date().toISOString(), result.studentId)
      expect((await post('/progress', { ...result, attemptId: randomUUID() })).status).toBe(201)
      const archived = await (await post('/students/coin-snapshot', { attemptIds: [result.attemptId] })).json()
      expect(archived.profiles).toHaveLength(4)
      expect(archived.includedAttemptIds).toEqual([])
    } finally {
      await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()))
      db.close()
    }
  })

  it('preserves an immutable result and roster changes after reopening SQLite', async () => {
    const folder = mkdtempSync(join(tmpdir(), 'cerialearn-'))
    try {
      const path = join(folder, 'test.sqlite')
      const db = await openDatabase(path)
      expect(new ProgressRepository(db).submit(result)).toBe('inserted')
      db.prepare('UPDATE students SET display_name = ? WHERE student_id = ?').run('Updated fictional name', result.studentId)
      db.close()
      const restarted = await openDatabase(path)
      try {
        const repo = new ProgressRepository(restarted)
        expect(repo.listActive()[0].displayName).toBe('Updated fictional name')
        expect(repo.submit(result)).toBe('duplicate')
        expect(repo.coinSnapshot([result.attemptId]).profiles[0].synchronizedPoints).toBe(16)
      } finally {
        restarted.close()
      }
    } finally {
      rmSync(folder, { recursive: true, force: true })
    }
  })
})

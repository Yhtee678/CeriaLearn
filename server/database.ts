import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { backup, DatabaseSync } from 'node:sqlite'
import type { ActivityResult, CoinSnapshot, StudentProfile } from '../shared/contracts'

const profileColumns = 'student_id AS studentId, display_name AS displayName, avatar'
const resultColumns = 'attempt_id AS attemptId, student_id AS studentId, activity_id AS activityId, score, max_score AS maxScore, points_earned AS pointsEarned, completion_time AS completionTime'

export function transaction<T>(db: DatabaseSync, run: () => T, write = false): T {
  db.exec(write ? 'BEGIN IMMEDIATE' : 'BEGIN')
  try {
    const result = run()
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

export async function openDatabase(path: string) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
  const db = new DatabaseSync(path)
  try {
    db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL;')
    const { user_version: version } = db.prepare('PRAGMA user_version').get() as { user_version: number }
    if (version === 2) return db
    if (version > 2) throw new Error('Unsupported database version')
    const existing = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'students'").get()
    if (existing && path !== ':memory:') await backup(db, path + '.pre-v2.sqlite')
    transaction(db, () => {
      if (db.prepare('PRAGMA user_version').get()?.user_version === 2) return
      db.exec(`
        CREATE TABLE IF NOT EXISTS students (
          student_id TEXT PRIMARY KEY NOT NULL,
          display_name TEXT NOT NULL,
          avatar TEXT NOT NULL,
          archived_at TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1)
        ) STRICT;
        CREATE TABLE IF NOT EXISTS activity_results (
          attempt_id TEXT PRIMARY KEY NOT NULL,
          student_id TEXT NOT NULL REFERENCES students(student_id),
          activity_id TEXT NOT NULL,
          score INTEGER NOT NULL CHECK (score >= 0),
          max_score INTEGER NOT NULL CHECK (max_score > 0 AND score <= max_score),
          points_earned INTEGER NOT NULL CHECK (points_earned = 10 + 2 * score),
          completion_time TEXT NOT NULL
        ) STRICT;
        CREATE INDEX IF NOT EXISTS idx_results_student ON activity_results(student_id);
        CREATE TABLE IF NOT EXISTS teacher_sessions (
          token_hash TEXT PRIMARY KEY NOT NULL,
          created_at INTEGER NOT NULL,
          last_seen_at INTEGER NOT NULL,
          expires_at INTEGER NOT NULL
        ) STRICT;
        CREATE TABLE IF NOT EXISTS login_throttle (
          bucket_key TEXT PRIMARY KEY NOT NULL,
          window_start INTEGER NOT NULL,
          failure_count INTEGER NOT NULL CHECK (failure_count >= 0)
        ) STRICT;
      `)
      if (existing) {
        const columns = new Set(db.prepare('PRAGMA table_info(students)').all().map(row => row.name))
        if (!columns.has('archived_at')) db.exec('ALTER TABLE students ADD COLUMN archived_at TEXT')
        if (!columns.has('created_at')) db.exec("ALTER TABLE students ADD COLUMN created_at TEXT NOT NULL DEFAULT ''")
        if (!columns.has('updated_at')) db.exec("ALTER TABLE students ADD COLUMN updated_at TEXT NOT NULL DEFAULT ''")
        if (!columns.has('version')) db.exec('ALTER TABLE students ADD COLUMN version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1)')
      }
      const now = new Date().toISOString()
      db.prepare("UPDATE students SET created_at = ? WHERE created_at = ''").run(now)
      db.prepare("UPDATE students SET updated_at = ? WHERE updated_at = ''").run(now)
      const seed = db.prepare('INSERT INTO students (student_id, display_name, avatar, created_at, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(student_id) DO NOTHING')
      for (let i = 1; i <= 5; i++) {
        seed.run('ST00' + i, 'Student ' + i, 'avatars/student-0' + i + '.png', now, now)
      }
      db.exec('PRAGMA user_version = 2')
    }, true)
    return db
  } catch (error) {
    db.close()
    throw error
  }
}

export class ProgressRepository {
  constructor(private readonly db: DatabaseSync) {}

  listActive(): StudentProfile[] {
    return this.db.prepare('SELECT ' + profileColumns + ' FROM students WHERE archived_at IS NULL ORDER BY created_at, student_id').all() as unknown as StudentProfile[]
  }

  submit(result: ActivityResult) {
    return transaction(this.db, () => {
      if (!this.db.prepare('SELECT 1 FROM students WHERE student_id = ?').get(result.studentId)) return 'unknown-student'
      const inserted = this.db.prepare(`
        INSERT INTO activity_results (attempt_id, student_id, activity_id, score, max_score, points_earned, completion_time)
        VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(attempt_id) DO NOTHING
      `).run(result.attemptId, result.studentId, result.activityId, result.score, result.maxScore, result.pointsEarned, result.completionTime)
      if (inserted.changes === 1) return 'inserted'
      const previous = this.db.prepare('SELECT ' + resultColumns + ' FROM activity_results WHERE attempt_id = ?').get(result.attemptId)
      return Object.entries(result).every(([field, value]) => previous?.[field] === value) ? 'duplicate' : 'conflict'
    }, true)
  }

  coinSnapshot(attemptIds: string[]): CoinSnapshot {
    return transaction(this.db, () => {
      const profiles = this.db.prepare(`
        SELECT students.student_id AS studentId, display_name AS displayName, avatar,
               COALESCE(SUM(points_earned), 0) AS synchronizedPoints
        FROM students LEFT JOIN activity_results USING (student_id)
        WHERE archived_at IS NULL
        GROUP BY students.student_id ORDER BY created_at, students.student_id
      `).all() as unknown as CoinSnapshot['profiles']
      const includedAttemptIds = attemptIds.length === 0 ? [] : this.db.prepare(`
        SELECT attempt_id FROM activity_results JOIN students USING (student_id)
        WHERE archived_at IS NULL AND attempt_id IN (${attemptIds.map(() => '?').join(', ')})
        ORDER BY attempt_id
      `).all(...attemptIds).map(row => String(row.attempt_id))
      return { profiles, includedAttemptIds, fetchedAt: new Date().toISOString() }
    })
  }
}

import { buildContent } from './content'
import { dayOf } from './dates'
import { allRows, db, laterThan, same, type Row } from './db'
import { buildLogs } from './results'
import { changeSettings, settingsOf } from './settings'
import { countXp, levelOf } from './xp'

type BackupRow = Omit<Row, 'waiting'>

export interface Backup {
  format: 'rafidain-backup'
  version: 1
  exportedAt: string
  rows: BackupRow[]
  /** How it looked on that day, to read. An import never uses it: XP is counted from the logs again. */
  snapshot?: { totalXp: number; totalLevel: number; skills: Record<string, { xp: number; level: number }> }
}

export type BackupProblem = 'notJson' | 'notBackup' | 'tooNew' | 'damaged'
export type ImportMode = 'merge' | 'replace'

export function buildBackup(rows: Row[], now = new Date()): Backup {
  return {
    format: 'rafidain-backup',
    version: 1,
    exportedAt: now.toISOString(),
    rows: rows.map(({ waiting: _, ...row }) => row)
  }
}

export async function downloadBackup() {
  const rows = await allRows()
  const backup = { ...buildBackup(rows), snapshot: snapshotOf(rows) }
  const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 1)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `rafidain-backup-${backup.exportedAt.slice(0, 10)}.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

function snapshotOf(rows: Row[]): Backup['snapshot'] {
  const xp = countXp(buildLogs(rows), buildContent(rows), settingsOf(rows), dayOf(Date.now()))
  const skills = [...xp.skills].map(([code, n]) => [code, { xp: Math.round(n), level: levelOf(n, 'skill').level }])
  return { totalXp: xp.total, totalLevel: levelOf(xp.total, 'total').level, skills: Object.fromEntries(skills) }
}

export async function rememberExport() {
  await changeSettings((old) => ({ ...old, lastExportAt: new Date().toISOString() }))
}

export function readBackup(text: string): Backup | BackupProblem {
  let file: Partial<Backup>
  try {
    file = JSON.parse(text)
  } catch {
    return 'notJson'
  }
  if (file?.format !== 'rafidain-backup' || !Array.isArray(file.rows)) return 'notBackup'
  if (typeof file.version !== 'number' || file.version > 1) return 'tooNew'
  return file.rows.every(isRow) ? (file as Backup) : 'damaged'
}

function isRow(row: Partial<BackupRow> | null): boolean {
  return (
    !!row &&
    typeof row.id === 'string' &&
    typeof row.kind === 'string' &&
    !!row.data &&
    typeof row.data === 'object' &&
    typeof row.removed === 'boolean' &&
    typeof row.changedAt === 'string' &&
    !Number.isNaN(Date.parse(row.changedAt))
  )
}

export interface ImportPlan {
  write: BackupRow[]
  added: number
  changed: number
  removed: number
}

/**
 * Works out what an import would do, without doing it.
 * merge: the newest version of every row wins, and nothing is taken away.
 * replace: everything becomes as in the file. What is not in the file is taken out of the app, but kept.
 * The library is never replaced by an older one in either case. Only rows that are missing are filled in.
 */
export function planImport(current: Row[], backup: Backup, mode: ImportMode): ImportPlan {
  const plan: ImportPlan = { write: [], added: 0, changed: 0, removed: 0 }
  const missing = new Map(current.map((row) => [row.id, row]))
  for (const { id, kind, data, removed, changedAt } of backup.rows) {
    const old = missing.get(id)
    missing.delete(id)
    const row = { id, kind, data, removed, changedAt: new Date(changedAt).toISOString() }
    if (!old) {
      plan.write.push(isLibrary(id) || mode === 'merge' ? row : { ...row, changedAt: laterThan(undefined) })
      plan.added++
    } else if (isLibrary(id) || (old.removed === removed && same(old.data, data))) {
      continue
    } else if (mode === 'replace') {
      plan.write.push({ ...row, changedAt: laterThan(old) })
      plan.changed++
    } else if (row.changedAt > old.changedAt) {
      plan.write.push(row)
      plan.changed++
    }
  }
  if (mode === 'replace') {
    for (const { waiting: _, ...row } of missing.values()) {
      if (row.removed || isLibrary(row.id)) continue
      plan.write.push({ ...row, removed: true, changedAt: laterThan({ ...row, waiting: 0 }) })
      plan.removed++
    }
  }
  return plan
}

export async function importBackup(backup: Backup, mode: ImportMode): Promise<ImportPlan> {
  const tx = (await db()).transaction('rows', 'readwrite')
  const plan = planImport(await tx.store.getAll(), backup, mode)
  for (const row of plan.write) await tx.store.put({ ...row, waiting: 1 })
  await tx.done
  return plan
}

const isLibrary = (id: string) => id.startsWith('library/')

const MONTH_MS = 30 * 24 * 60 * 60 * 1000

/** Once a month, but only when there is something of the user's own to lose. */
export function exportIsDue(rows: Row[], now = Date.now()): boolean {
  const logs = rows.filter((r) => r.kind === 'session_log' || r.kind === 'activity_log')
  if (!logs.length) return false
  const last = settingsOf(rows).lastExportAt ?? logs.map((r) => r.changedAt).sort()[0]
  return now - Date.parse(last) >= MONTH_MS
}

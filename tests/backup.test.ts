import 'fake-indexeddb/auto'
import { readFileSync } from 'node:fs'
import { beforeEach, expect, test } from 'vitest'
import { buildBackup, exportIsDue, importBackup, readBackup, rememberExport, type Backup } from '../src/lib/backup'
import { allRows, db, saveRow, type Row } from '../src/lib/db'
import { importLibrary } from '../src/lib/library'
import type { ActivityLog } from '../src/lib/model'

const V1 = '2026-12-23T10:00:00.000Z'
const gym = (note: string) => ({ type: 'gym', date: '2026-12-23', note }) as unknown as ActivityLog
const get = async (id: string) => (await allRows()).find((r) => r.id === id)
const plain = async () => buildBackup(await allRows()).rows.sort((a, b) => a.id.localeCompare(b.id))

async function clear() {
  const d = await db()
  await d.clear('rows')
  await d.clear('meta')
}
beforeEach(clear)

async function exported(): Promise<Backup> {
  const backup = readBackup(JSON.stringify(buildBackup(await allRows())))
  if (typeof backup === 'string') throw new Error(backup)
  return backup
}

test('export, lose everything, import: all of it is back', async () => {
  await importLibrary(JSON.parse(readFileSync('data/library.json', 'utf8')), V1)
  await saveRow('log-1', 'activity_log', gym('a'))
  await saveRow('log-2', 'activity_log', gym('b'), true)
  await saveRow('change/exercise/M1', 'own_change', { fields: { name: 'Mine' } })
  const before = await plain()
  const file = await exported()
  await clear()
  const plan = await importBackup(file, 'merge')
  expect(plan).toMatchObject({ added: before.length, changed: 0, removed: 0 })
  expect(await plain()).toEqual(before)
})

test('merge keeps the newest of each and takes nothing away', async () => {
  await saveRow('log-1', 'activity_log', gym('old'))
  await saveRow('log-2', 'activity_log', gym('same'))
  const file = await exported()
  file.rows.find((r) => r.id === 'log-2')!.data = gym('newer in file')
  file.rows.find((r) => r.id === 'log-2')!.changedAt = new Date(Date.now() + 60_000).toISOString()
  await saveRow('log-1', 'activity_log', gym('newer here'))
  await saveRow('log-3', 'activity_log', gym('only here'))
  expect(await importBackup(file, 'merge')).toMatchObject({ added: 0, changed: 1, removed: 0 })
  expect((await get('log-1'))!.data).toEqual(gym('newer here'))
  expect((await get('log-2'))!.data).toEqual(gym('newer in file'))
  expect(await get('log-3')).toMatchObject({ removed: false })
})

test('replace makes the app like the file, wins over other devices, and still deletes nothing', async () => {
  await saveRow('log-1', 'activity_log', gym('first'))
  const file = await exported()
  await saveRow('log-1', 'activity_log', gym('changed later'))
  await saveRow('log-2', 'activity_log', gym('not in the file'))
  const later = (await get('log-1'))!.changedAt
  expect(await importBackup(file, 'replace')).toMatchObject({ added: 0, changed: 1, removed: 1 })
  expect((await get('log-1'))!.data).toEqual(gym('first'))
  expect((await get('log-1'))!.changedAt > later).toBe(true)
  expect(await get('log-2')).toMatchObject({ removed: true, waiting: 1, data: gym('not in the file') })
})

test('the settings survive a replace', async () => {
  await rememberExport()
  const file = await exported()
  await rememberExport()
  await importBackup(file, 'replace')
  expect(await get('settings')).toMatchObject({ removed: false, data: file.rows[0].data })
})

test('an old backup never brings back an old library', async () => {
  const lib = JSON.parse(readFileSync('data/library.json', 'utf8'))
  await importLibrary(lib, V1)
  const file = await exported()
  lib.exercises[0].name = 'New name'
  await importLibrary(lib, '2027-01-15T10:00:00.000Z')
  for (const mode of ['merge', 'replace'] as const) {
    expect(await importBackup(file, mode)).toMatchObject({ added: 0, changed: 0, removed: 0 })
    expect((await get(`library/exercise/${lib.exercises[0].code}`))!.data).toMatchObject({ name: 'New name' })
  }
})

test('bad files are refused before anything is changed', () => {
  const file = (rows: unknown[], extra = {}) => JSON.stringify({ format: 'rafidain-backup', version: 1, rows, ...extra })
  expect(readBackup('hello')).toBe('notJson')
  expect(readBackup('null')).toBe('notBackup')
  expect(readBackup(readFileSync('data/library.json', 'utf8'))).toBe('notBackup')
  expect(readBackup(file([], { version: 2 }))).toBe('tooNew')
  expect(readBackup(file([{ id: 'x' }]))).toBe('damaged')
  expect(readBackup(file([null]))).toBe('damaged')
})

test('the reminder comes once a month, and only when there are logs', () => {
  const day = 24 * 60 * 60 * 1000
  const now = Date.parse('2027-03-01T12:00:00Z')
  const ago = (days: number) => new Date(now - days * day).toISOString()
  const log = { id: 'l', kind: 'activity_log', data: {}, removed: false, waiting: 0, changedAt: ago(40) } as Row
  const settings = (days: number) => ({ ...log, id: 'settings', kind: 'settings', data: { lastExportAt: ago(days) } }) as Row
  expect(exportIsDue([settings(90)], now)).toBe(false)
  expect(exportIsDue([log], now)).toBe(true)
  expect(exportIsDue([log, settings(10)], now)).toBe(false)
  expect(exportIsDue([log, settings(31)], now)).toBe(true)
})

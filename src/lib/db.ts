import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Kind, Kinds } from './model'

/**
 * One saved object. The id says which layer it belongs to:
 *   library/exercise/M1       from library.json, written only by the library import
 *   change/exercise/M1        what the user has changed on it, never touched by the import
 *   own/exercise/...          made by the user
 *   settings, or a random id  settings and logs
 */
export interface Row<K extends string = string> {
  id: string
  kind: K
  data: K extends Kind ? Kinds[K] : unknown
  /** Taken out of the app, but kept: nothing is ever deleted. */
  removed: boolean
  /** When it was last changed, by the clock of the device that changed it. */
  changedAt: string
  /** 1 = still waiting to be sent. */
  waiting: 0 | 1
}

interface Schema extends DBSchema {
  rows: { key: string; value: Row; indexes: { waiting: number; kind: string } }
  meta: { key: string; value: unknown }
}

let opened: Promise<IDBPDatabase<Schema>> | undefined

export function db() {
  opened ??= openDB<Schema>('rafidain', 1, {
    upgrade(d) {
      const rows = d.createObjectStore('rows', { keyPath: 'id' })
      rows.createIndex('waiting', 'waiting')
      rows.createIndex('kind', 'kind')
      d.createObjectStore('meta')
    }
  })
  return opened
}

export async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await (await db()).get('meta', key)) as T | undefined
}

export async function setMeta(key: string, value: unknown) {
  await (await db()).put('meta', value, key)
}

export async function allRows(): Promise<Row[]> {
  return (await db()).getAll('rows')
}

/** Saves on the device first. Sync sends it when there is a network. */
export async function saveRow<K extends Kind>(id: string, kind: K, data: Kinds[K], removed = false) {
  const tx = (await db()).transaction('rows', 'readwrite')
  const old = await tx.store.get(id)
  await tx.store.put({ id, kind, data, removed, changedAt: laterThan(old), waiting: 1 })
  await tx.done
}

/** Now, or just after the row's last change if the clock of the device is behind. */
export function laterThan(row: Row | undefined): string {
  return new Date(Math.max(Date.now(), row ? Date.parse(row.changedAt) + 1 : 0)).toISOString()
}

/** Same content. The database does not keep the order of the fields, so the order is ignored. */
export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false
  const keys = Object.keys(a)
  return (
    keys.length === Object.keys(b).length &&
    keys.every((k) => k in b && same((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]))
  )
}

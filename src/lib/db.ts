import { openDB, type DBSchema, type IDBPDatabase } from 'idb'

/** One saved log. The id is made on the phone, so sending it twice can never make two logs. */
export interface LogRow {
  id: string
  data: LogData
  /** When it was last changed, by the clock of the device that changed it. */
  changedAt: string
  /** 1 = still waiting to be sent. */
  waiting: 0 | 1
}

export interface LogData {
  kind: 'message' | 'session'
  device: string
  sets?: SetLog[]
  startedAt?: string
}

export interface SetLog {
  number: number
  at: string
  online: boolean
}

export interface ActiveSession {
  id: string
  startedAt: string
  sets: SetLog[]
}

interface Schema extends DBSchema {
  logs: { key: string; value: LogRow; indexes: { waiting: number } }
  meta: { key: string; value: unknown }
}

let opened: Promise<IDBPDatabase<Schema>> | undefined

export function db() {
  opened ??= openDB<Schema>('rafidain-training', 1, {
    upgrade(d) {
      d.createObjectStore('logs', { keyPath: 'id' }).createIndex('waiting', 'waiting')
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

export async function allLogs(): Promise<LogRow[]> {
  const rows = await (await db()).getAll('logs')
  return rows.sort((a, b) => b.changedAt.localeCompare(a.changedAt))
}

export async function addLog(data: LogData, id: string = crypto.randomUUID()) {
  await (await db()).put('logs', { id, data, changedAt: new Date().toISOString(), waiting: 1 })
}

// A session in progress is written to the phone after every set.

const ACTIVE = 'activeSession'

export const getActiveSession = () => getMeta<ActiveSession>(ACTIVE)

export async function startSession(): Promise<ActiveSession> {
  const session = { id: crypto.randomUUID(), startedAt: new Date().toISOString(), sets: [] }
  await setMeta(ACTIVE, session)
  return session
}

export async function saveSet(session: ActiveSession, online: boolean): Promise<ActiveSession> {
  const set = { number: session.sets.length + 1, at: new Date().toISOString(), online }
  const next = { ...session, sets: [...session.sets, set] }
  await setMeta(ACTIVE, next)
  return next
}

/** Moves the session into the logs in one transaction: it is never in both places, and never in neither. */
export async function finishSession(session: ActiveSession, device: string) {
  const tx = (await db()).transaction(['logs', 'meta'], 'readwrite')
  await Promise.all([
    tx.objectStore('logs').put({
      id: session.id,
      data: { kind: 'session', device, startedAt: session.startedAt, sets: session.sets },
      changedAt: new Date().toISOString(),
      waiting: 1
    }),
    tx.objectStore('meta').delete(ACTIVE),
    tx.done
  ])
}

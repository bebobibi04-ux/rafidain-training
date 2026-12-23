import { db, getMeta, setMeta, type LogData, type LogRow } from './db'

export interface RemoteRow {
  id: string
  data: LogData
  changed_at: string
  synced_at: string
}

/** The parts of the server that sync needs. Kept small so that it can be tested without a network. */
export interface Remote {
  /** Saves rows by id. The server keeps its own row when that one is newer. */
  push(rows: Pick<RemoteRow, 'id' | 'data' | 'changed_at'>[]): Promise<void>
  /** Rows the server received at or after `since`, oldest first. */
  pull(since: string | null, from: number, limit: number): Promise<RemoteRow[]>
}

const CURSOR = 'pullCursor'
const PAGE = 500
// Two devices can save at the same moment, so the last minute is always read again.
const OVERLAP_MS = 60_000

export async function sync(remote: Remote) {
  await pushWaiting(remote)
  await pullNew(remote)
}

async function pushWaiting(remote: Remote) {
  const d = await db()
  const waiting = await d.getAllFromIndex('logs', 'waiting', 1)
  for (let i = 0; i < waiting.length; i += PAGE) {
    const batch = waiting.slice(i, i + PAGE)
    await remote.push(batch.map(({ id, data, changedAt }) => ({ id, data, changed_at: changedAt })))
    // Marked as sent only after the server said yes, and only if it was not changed meanwhile.
    const tx = d.transaction('logs', 'readwrite')
    for (const sent of batch) {
      const now = await tx.store.get(sent.id)
      if (now && now.changedAt === sent.changedAt) await tx.store.put({ ...now, waiting: 0 })
    }
    await tx.done
  }
}

async function pullNew(remote: Remote) {
  const d = await db()
  const cursor = await getMeta<string>(CURSOR)
  const since = cursor ? new Date(Date.parse(cursor) - OVERLAP_MS).toISOString() : null
  let newest = cursor
  for (let from = 0; ; from += PAGE) {
    const rows = await remote.pull(since, from, PAGE)
    const tx = d.transaction('logs', 'readwrite')
    for (const row of rows) {
      const local = await tx.store.get(row.id)
      if (!local || Date.parse(row.changed_at) > Date.parse(local.changedAt)) await tx.store.put(toLocal(row))
      newest = row.synced_at
    }
    await tx.done
    if (rows.length < PAGE) break
  }
  if (newest && newest !== cursor) await setMeta(CURSOR, newest)
}

function toLocal(row: RemoteRow): LogRow {
  return { id: row.id, data: row.data, changedAt: new Date(row.changed_at).toISOString(), waiting: 0 }
}

/** Marks every log as waiting again, to prove that sending twice does not make copies. */
export async function sendEverythingAgain() {
  const tx = (await db()).transaction('logs', 'readwrite')
  for (const row of await tx.store.getAll()) await tx.store.put({ ...row, waiting: 1 })
  await tx.done
}

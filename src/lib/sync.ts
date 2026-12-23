import { db, getMeta, setMeta, type Row } from './db'

export interface RemoteRow {
  id: string
  kind: string
  data: unknown
  removed: boolean
  changed_at: string
  synced_at: string
}

/** The parts of the server that sync needs. Kept small so that it can be tested without a network. */
export interface Remote {
  /** Saves rows by id. The server keeps its own row when that one is newer. */
  push(rows: Omit<RemoteRow, 'synced_at'>[]): Promise<void>
  /** Rows the server received at or after `since`, oldest first. */
  pull(since: string | null, from: number, limit: number): Promise<RemoteRow[]>
}

/** How far this device has read. Settled means that nothing older can still arrive. */
interface Cursor {
  at: string
  seenAt: number
  settled: boolean
}

const CURSOR = 'cursor'
const PAGE = 500
// Two devices can save at the same moment and arrive out of order, so the last minute is read again
// until a minute has passed.
const OVERLAP_MS = 60_000

export async function sync(remote: Remote) {
  await pullNew(remote)
  await pushWaiting(remote)
}

async function pushWaiting(remote: Remote) {
  const d = await db()
  const waiting = await d.getAllFromIndex('rows', 'waiting', 1)
  for (let i = 0; i < waiting.length; i += PAGE) {
    const batch = waiting.slice(i, i + PAGE)
    await remote.push(
      batch.map(({ id, kind, data, removed, changedAt }) => ({ id, kind, data, removed, changed_at: changedAt }))
    )
    // Marked as sent only after the server said yes, and only if it was not changed meanwhile.
    const tx = d.transaction('rows', 'readwrite')
    for (const sent of batch) {
      const now = await tx.store.get(sent.id)
      if (now && now.changedAt === sent.changedAt) await tx.store.put({ ...now, waiting: 0 })
    }
    await tx.done
  }
}

async function pullNew(remote: Remote) {
  const d = await db()
  const startedAt = Date.now()
  const cursor = await getMeta<Cursor>(CURSOR)
  const since = !cursor
    ? null
    : cursor.settled
      ? cursor.at
      : new Date(Date.parse(cursor.at) - OVERLAP_MS).toISOString()
  let newest = cursor?.at
  for (let from = 0; ; from += PAGE) {
    const rows = await remote.pull(since, from, PAGE)
    const tx = d.transaction('rows', 'readwrite')
    for (const row of rows) {
      const local = await tx.store.get(row.id)
      if (!local || Date.parse(row.changed_at) > Date.parse(local.changedAt)) await tx.store.put(toLocal(row))
      newest = row.synced_at
    }
    await tx.done
    if (rows.length < PAGE) break
  }
  if (newest && newest !== cursor?.at) {
    await setMeta(CURSOR, { at: newest, seenAt: startedAt, settled: false } satisfies Cursor)
  } else if (cursor && !cursor.settled && startedAt - cursor.seenAt >= OVERLAP_MS) {
    await setMeta(CURSOR, { ...cursor, settled: true } satisfies Cursor)
  }
}

function toLocal({ id, kind, data, removed, changed_at }: RemoteRow): Row {
  return { id, kind, data, removed, changedAt: new Date(changed_at).toISOString(), waiting: 0 }
}

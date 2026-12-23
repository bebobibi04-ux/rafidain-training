import 'fake-indexeddb/auto'
import { beforeEach, expect, test } from 'vitest'
import { addLog, allLogs, db, finishSession, getActiveSession, saveSet, startSession } from '../src/lib/db'
import { sendEverythingAgain, sync, type Remote, type RemoteRow } from '../src/lib/sync'

/** Behaves like the table in Supabase: one row per id, and an older change never wins. */
class FakeServer implements Remote {
  rows = new Map<string, RemoteRow>()
  offline = false
  loseAnswer = false
  private clock = Date.parse('2026-12-23T10:00:00Z')

  async push(rows: Pick<RemoteRow, 'id' | 'data' | 'changed_at'>[]) {
    if (this.offline) throw new Error('Failed to fetch')
    for (const row of rows) {
      const old = this.rows.get(row.id)
      if (old && row.changed_at <= old.changed_at) continue
      this.rows.set(row.id, { ...row, synced_at: new Date((this.clock += 1000)).toISOString() })
    }
    if (this.loseAnswer) throw new Error('Failed to fetch')
  }

  async pull(since: string | null, from: number, limit: number) {
    if (this.offline) throw new Error('Failed to fetch')
    return [...this.rows.values()]
      .filter((r) => !since || r.synced_at >= since)
      .sort((a, b) => a.synced_at.localeCompare(b.synced_at))
      .slice(from, from + limit)
  }

  async saveFromOtherDevice(id: string, device: string, changed_at: string) {
    await this.push([{ id, data: { kind: 'message', device }, changed_at }])
  }
}

let server: FakeServer

beforeEach(async () => {
  server = new FakeServer()
  const d = await db()
  await d.clear('logs')
  await d.clear('meta')
})

test('a session without a network arrives exactly once', async () => {
  let session = await startSession()
  session = await saveSet(session, true)
  server.offline = true
  session = await saveSet(session, false)
  // The app is closed and opened again: the session is read back from the phone.
  const reopened = await getActiveSession()
  expect(reopened).toEqual(session)
  await finishSession(reopened!, 'Phone')
  expect(await getActiveSession()).toBeUndefined()
  await expect(sync(server)).rejects.toThrow()
  expect((await allLogs())[0].waiting).toBe(1)

  server.offline = false
  await sync(server)
  await sync(server)
  expect([...server.rows.keys()]).toEqual([session.id])
  expect((await allLogs()).map((l) => l.waiting)).toEqual([0])
})

test('a lost answer or sending again never makes a copy', async () => {
  await addLog({ kind: 'message', device: 'Phone' })
  server.loseAnswer = true
  await expect(sync(server)).rejects.toThrow()
  expect((await allLogs())[0].waiting).toBe(1)
  server.loseAnswer = false
  await sync(server)
  await sendEverythingAgain()
  await sync(server)
  expect(server.rows.size).toBe(1)
  expect(await allLogs()).toHaveLength(1)
})

test('logs from the other device arrive, also when there are more than one page', async () => {
  for (let i = 0; i < 1100; i++) await server.saveFromOtherDevice(`id-${i}`, 'Windows computer', '2026-12-23T09:00:00.000Z')
  await sync(server)
  expect(await allLogs()).toHaveLength(1100)
  await server.saveFromOtherDevice('late', 'Windows computer', '2026-12-23T09:30:00.000Z')
  await sync(server)
  expect(await allLogs()).toHaveLength(1101)
})

test('the latest change wins', async () => {
  await addLog({ kind: 'message', device: 'Phone' }, 'same')
  const mine = (await allLogs())[0].changedAt
  await server.saveFromOtherDevice('same', 'Windows computer', new Date(Date.parse(mine) + 5000).toISOString())
  await sync(server)
  expect((await allLogs())[0].data.device).toBe('Windows computer')
  expect(server.rows.get('same')!.data.device).toBe('Windows computer')
})

test('a change made while sending is kept as waiting', async () => {
  await addLog({ kind: 'message', device: 'Phone' }, 'a')
  const push = server.push.bind(server)
  server.push = async (rows) => {
    await push(rows)
    await new Promise((r) => setTimeout(r, 5))
    await addLog({ kind: 'message', device: 'Changed' }, 'a')
  }
  await sync(server)
  expect((await allLogs())[0]).toMatchObject({ waiting: 1, data: { device: 'Changed' } })
})

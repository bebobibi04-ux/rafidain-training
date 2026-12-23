import 'fake-indexeddb/auto'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { allRows, db, saveRow } from '../src/lib/db'
import { sync } from '../src/lib/sync'
import { FakeServer } from './fakeServer'

let server: FakeServer

beforeEach(async () => {
  server = new FakeServer()
  const d = await db()
  await d.clear('rows')
  await d.clear('meta')
})
afterEach(() => vi.restoreAllMocks())

const save = (id = 'settings', lastExportAt = 'x') => saveRow(id, 'settings', { lastExportAt })

test('something saved without a network arrives exactly once', async () => {
  server.offline = true
  await save()
  await expect(sync(server)).rejects.toThrow()
  expect((await allRows())[0].waiting).toBe(1)
  server.offline = false
  await sync(server)
  await sync(server)
  expect(server.rows.size).toBe(1)
  expect((await allRows()).map((r) => r.waiting)).toEqual([0])
})

test('a lost answer never makes a copy', async () => {
  await save()
  server.loseAnswer = true
  await expect(sync(server)).rejects.toThrow()
  expect((await allRows())[0].waiting).toBe(1)
  server.loseAnswer = false
  await sync(server)
  expect(server.rows.size).toBe(1)
  expect(await allRows()).toHaveLength(1)
})

test('rows from the other device arrive, also when there are more than one page', async () => {
  for (let i = 0; i < 1100; i++) await server.saveFromOtherDevice(`id-${i}`, {}, '2026-12-23T09:00:00.000Z')
  await sync(server)
  expect(await allRows()).toHaveLength(1100)
  await server.saveFromOtherDevice('late', {}, '2026-12-23T09:30:00.000Z')
  await sync(server)
  expect(await allRows()).toHaveLength(1101)
})

test('the latest change wins, also when a row is taken out', async () => {
  await save('same')
  const mine = (await allRows())[0].changedAt
  await server.push([
    { id: 'same', kind: 'settings', data: { lastExportAt: 'other' }, removed: true, changed_at: new Date(Date.parse(mine) + 5000).toISOString() }
  ])
  await sync(server)
  expect((await allRows())[0]).toMatchObject({ removed: true, data: { lastExportAt: 'other' } })
  await save('same', 'back again')
  await sync(server)
  expect(server.rows.get('same')).toMatchObject({ removed: false, data: { lastExportAt: 'back again' } })
})

test('a change made while sending is kept as waiting', async () => {
  await save('a')
  const push = server.push.bind(server)
  server.push = async (rows) => {
    await push(rows)
    await save('a', 'changed')
  }
  await sync(server)
  expect((await allRows())[0]).toMatchObject({ waiting: 1, data: { lastExportAt: 'changed' } })
})

test('the same rows are not downloaded over and over', async () => {
  for (let i = 0; i < 200; i++) await server.saveFromOtherDevice(`id-${i}`, {}, '2026-12-23T09:00:00.000Z')
  const start = Date.now()
  const now = vi.spyOn(Date, 'now').mockReturnValue(start)
  await sync(server)
  now.mockReturnValue(start + 61_000)
  await sync(server)
  server.read = 0
  await sync(server)
  expect(server.read).toBe(1)
  await server.saveFromOtherDevice('new', {}, '2026-12-23T09:30:00.000Z')
  await sync(server)
  expect(await allRows()).toHaveLength(201)
})

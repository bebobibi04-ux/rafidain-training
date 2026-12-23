import 'fake-indexeddb/auto'
import { readFileSync } from 'node:fs'
import { beforeEach, expect, test } from 'vitest'
import { buildContent, changeId, visible } from '../src/lib/content'
import { allRows, db, saveRow } from '../src/lib/db'
import { importLibrary, type LibraryFile } from '../src/lib/library'
import type { SessionLog } from '../src/lib/model'
import { sync } from '../src/lib/sync'
import { FakeServer } from './fakeServer'

const shipped = (): LibraryFile => JSON.parse(readFileSync('data/library.json', 'utf8'))
const V1 = '2026-12-23T10:00:00.000Z'
const V2 = '2027-01-15T10:00:00.000Z'
const content = async () => buildContent(await allRows())
const waiting = async () => (await allRows()).filter((r) => r.waiting).length

beforeEach(async () => {
  const d = await db()
  await d.clear('rows')
  await d.clear('meta')
})

test('everything in library.json is imported, field by field', async () => {
  const file = shipped()
  await importLibrary(file, V1)
  const c = await content()
  expect([c.exercise.size, c.session.size, c.plan.size]).toEqual([
    file.exercises.length,
    file.sessionTemplates.length,
    file.planTemplates.length
  ])
  expect(c.skill.size).toBe(10)
  for (const e of file.exercises) expect(c.exercise.get(e.code)).toMatchObject(e)
  for (const s of file.sessionTemplates) expect(c.session.get(s.code)).toMatchObject(s)
  for (const p of file.planTemplates) expect(c.plan.get(p.code)).toMatchObject(p)
})

test('everything in library.json points at something that exists', () => {
  const file = shipped()
  const exercises = new Map(file.exercises.map((e) => [e.code, e]))
  const sessions = new Set(file.sessionTemplates.map((s) => s.code))
  const skills = new Set([...file.skillModel.main, ...file.skillModel.support])
  expect(exercises.size).toBe(file.exercises.length)
  expect(sessions.size).toBe(file.sessionTemplates.length)
  expect(new Set(file.planTemplates.map((p) => p.code)).size).toBe(file.planTemplates.length)
  for (const { code, skills: s } of file.exercises) {
    for (const skill of [s.primary, ...s.secondary]) if (skill) expect(skills, code).toContain(skill)
  }
  for (const s of file.sessionTemplates) {
    expect(s.blocks[0].exerciseCode, s.code).toBeNull()
    for (const b of s.blocks.slice(1)) {
      expect(exercises.has(b.exerciseCode!), `${s.code} ${b.exerciseCode}`).toBe(true)
      expect([s.surface, 'both'], `${s.code} ${b.exerciseCode} is done in another place`).toContain(exercises.get(b.exerciseCode!)!.surface)
      expect(Boolean(b.scoreKind && b.scoreKind !== 'none'), `${s.code} ${b.exerciseCode}: scoreKind goes with score`).toBe(b.score !== null)
      if (b.setPlan) expect(b.setPlan, `${s.code} ${b.exerciseCode}`).toHaveLength(b.dosage!.sets!)
    }
    for (const b of s.shortVersion?.blocks ?? []) expect(s.blocks[b.blockIndex].exerciseCode, s.code).toBe(b.exerciseCode)
  }
  const minutes = new Map(file.sessionTemplates.map((s) => [s.code, s.minutes]))
  for (const s of file.sessionTemplates) expect(s.blocks.reduce((sum, b) => sum + b.minutes, 0), s.code).toBe(s.minutes)
  for (const w of file.planTemplates.flatMap((p) => p.weeks)) expect(w.must.reduce((sum, code) => sum + minutes.get(code)!, 0)).toBe(w.mustMinutes)
  for (const p of file.planTemplates) {
    for (const code of p.weeks.flatMap((w) => [...w.must, ...w.bonus])) expect(sessions, p.code).toContain(code)
  }
})

test('a new library keeps logs, own changes and hidden sessions', async () => {
  await importLibrary(shipped(), V1)
  const log = { sessionCode: 'TEST', sets: [{ blockIndex: 1, exerciseCode: 'V1', result: 21 }] } as unknown as SessionLog
  await saveRow('log-1', 'session_log', log)
  await saveRow(changeId('exercise', 'M1'), 'own_change', { fields: { name: 'My name' } })
  await saveRow(changeId('session', 'BC1'), 'own_change', { hidden: { at: V1, why: 'Too long' } })

  const next = shipped()
  const m1 = next.exercises.find((e) => e.code === 'M1')!
  m1.name = 'New name'
  m1.situation = 'New situation'
  next.exercises = next.exercises.filter((e) => e.code !== 'V1')
  next.exercises.push({ ...m1, code: 'M99' })
  next.sessionTemplates.find((s) => s.code === 'BC1')!.focus = 'New focus'
  await importLibrary(next, V2)

  const c = await content()
  expect(c.exercise.get('M1')).toMatchObject({ name: 'My name', situation: 'New situation' })
  expect(c.exercise.has('M99')).toBe(true)
  expect(c.session.get('BC1')).toMatchObject({ focus: 'New focus', hidden: { why: 'Too long' } })
  expect(visible(c.session).some((s) => s.code === 'BC1')).toBe(false)
  // Gone from the library, but an old log can still find out what it was.
  expect(visible(c.exercise).some((e) => e.code === 'V1')).toBe(false)
  expect(c.exercise.get('V1')).toMatchObject({ removed: true, code: 'V1' })
  expect((await allRows()).find((r) => r.id === 'log-1')!.data).toEqual(log)
})

test('only what changed is written, and an old app never undoes a new library', async () => {
  const server = new FakeServer()
  await importLibrary(shipped(), V1)
  await sync(server)
  expect(await waiting()).toBe(0)

  await importLibrary(shipped(), V2)
  expect(await waiting()).toBe(0)

  const next = shipped()
  next.exercises[0].name = 'New name'
  await importLibrary(next, V2)
  expect(await waiting()).toBe(1)
  await importLibrary(shipped(), V1)
  expect((await content()).exercise.get(next.exercises[0].code)!.name).toBe('New name')
})

test('a library row that comes back from the database with its fields in another order is not a change', async () => {
  await importLibrary(shipped(), V1)
  const d = await db()
  const flip = (v: unknown): unknown =>
    Array.isArray(v) ? v.map(flip) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).reverse().map(([k, x]) => [k, flip(x)])) : v
  for (const row of await allRows()) await d.put('rows', { ...row, data: flip(row.data), waiting: 0 })
  await importLibrary(shipped(), V2)
  expect(await waiting()).toBe(0)
})

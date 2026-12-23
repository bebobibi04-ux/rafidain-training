import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { badgesOf } from '../src/lib/badges'
import { buildContent } from '../src/lib/content'
import { addDays } from '../src/lib/dates'
import type { Row } from '../src/lib/db'
import { libraryItems } from '../src/lib/library'
import type { ActivityLog, Foot, MeasureKind, SetResult } from '../src/lib/model'
import type { Activity, Log } from '../src/lib/results'
import { ratingTrend, trendsOf } from '../src/lib/trends'
import { countXp, levelOf, minutesSince } from '../src/lib/xp'

const content = buildContent(
  libraryItems(JSON.parse(readFileSync('data/library.json', 'utf8'))).map((r): Row => ({ ...r, removed: false, changedAt: '', waiting: 0 }))
)
const TODAY = '2026-12-30' // A Wednesday.

const set = (exerciseCode: string, measure: MeasureKind, foot: Foot | null, result: number | null, target: number | null = null, blockIndex = 1): SetResult => ({
  blockIndex, exerciseCode, setNumber: 1, foot, measure, reps: target, seconds: null, tookSeconds: 30, result, target, skipped: false
})
const log = (day: string, sets: SetResult[], more: Partial<Log> = {}) =>
  ({ id: day, removed: false, sessionCode: 'FT1', startedAt: new Date(`${day}T12:00:00`).toISOString(), plannedMinutes: 25, confirmedMinutes: 25, sets, ...more }) as Log
const xpOf = (logs: Log[], id = logs.at(-1)!.id) => countXp(logs, content, {}, TODAY).byLog.get(id)!

test('the example in the spec gives 88 XP', () => {
  const before = log('2026-12-01', [set('V1', 'max_in_row', 'right', 20)])
  const sets = [
    set('U1', 'none', null, null),
    set('M1', 'clean_of', 'left', 14, 20, 2),
    set('M1', 'clean_of', 'left', 15, 20, 2),
    set('M1', 'clean_of', 'right', 8, 10, 2),
    set('V1', 'max_in_row', 'right', 18, null, 3)
  ]
  const xp = xpOf([before, log('2026-12-08', sets)])
  expect(xp).toMatchObject({ time: 50, sets: 22, quality: 16, records: 0, weekGoal: 0, total: 88 })
  // The left sets give the same to the left foot, on the side.
  expect(xp.skills.get('left_foot')).toBeCloseTo(17.25)
  const shared = [...xp.skills].filter(([code]) => code !== 'left_foot').reduce((n, [, gained]) => n + gained, 0)
  expect(shared).toBeCloseTo(87.75)
})

test('what a set gives goes 70/30 to the skills, and the time follows', () => {
  const m1 = content.exercise.get('M1')!.skills
  const xp = xpOf([log('2026-12-08', [set('M1', 'clean_of', 'right', 10, 10)])])
  const rest = m1.secondary.length ? 0.7 : 1
  expect(xp.skills.get(m1.primary!)).toBeCloseTo(60 * rest)
  for (const code of m1.secondary) expect(xp.skills.get(code)).toBeCloseTo((60 * 0.3) / m1.secondary.length)
  expect(xp.minutes.get(m1.primary!)).toBeCloseTo(25 * rest)
  expect(minutesSince('2026-12-09', [log('2026-12-08', [])], countXp([], content, {}, TODAY)).size).toBe(0)
})

test('finishing only counts in the total, and so does an exercise the library no longer knows', () => {
  for (const code of ['S5', 'M5']) {
    const xp = xpOf([log('2026-12-08', [set(code, 'hits_of', 'right', 5, 10)])])
    expect(xp.total).toBe(50 + 5 + 3)
    expect(xp.skills.size).toBe(0)
  }
})

test('a session that is only tapped through gives almost nothing', () => {
  const sets = Array.from({ length: 12 }, () => set('M1', 'clean_of', 'left', 20, 20))
  expect(xpOf([log('2026-12-08', sets, { confirmedMinutes: 1 })]).total).toBeLessThan(15)
  const skipped = sets.map((s) => ({ ...s, skipped: true, result: null }))
  expect(xpOf([log('2026-12-08', skipped)]).total).toBe(0)
})

test('time counts up to one and a half times the plan, and 90 minutes without one', () => {
  const sets = [set('U1', 'none', null, null)]
  expect(xpOf([log('2026-12-08', sets, { confirmedMinutes: 200 })]).time).toBe(75)
  expect(xpOf([log('2026-12-08', sets, { confirmedMinutes: 200, plannedMinutes: null })]).time).toBe(180)
})

test('a record gives 25 for each exercise and foot, but never the first time', () => {
  const day = (d: string, left: number, right: number) =>
    log(d, [set('V1', 'max_in_row', 'left', left), set('V1', 'max_in_row', 'right', right)])
  const logs = [day('2026-12-01', 10, 20), day('2026-12-02', 11, 20), day('2026-12-03', 12, 21)]
  expect(['2026-12-01', '2026-12-02', '2026-12-03'].map((id) => xpOf(logs, id).records)).toEqual([0, 25, 50])
  // Taking the first log out changes what comes after it.
  expect(xpOf([{ ...logs[0], removed: true }, logs[1], logs[2]], '2026-12-02').records).toBe(0)
  expect(xpOf([{ ...logs[0], removed: true }, logs[1]], '2026-12-01')).toBeUndefined()
})

test('without a target a set is measured against the best so far, and for time less is better', () => {
  const quality = (measure: MeasureKind, ...results: number[]) =>
    results.map((_, i) => xpOf(results.slice(0, i + 1).map((v, n) => log(`2026-12-0${n + 1}`, [set('V1', measure, 'right', v)])), `2026-12-0${i + 1}`).quality)
  expect(quality('max_in_row', 20, 10, 30)).toEqual([5, 3, 5])
  expect(quality('time', 10, 20, 8)).toEqual([5, 3, 5])
  expect(quality('max_in_row', 0)).toEqual([0])
})

test('the goal of the week gives 50 once, to the session that reached it', () => {
  const logs = [0, 1, 2, 3, 4].map((d) => log(addDays('2026-12-21', d), [set('U1', 'none', null, null)]))
  const xp = countXp(logs, content, {}, TODAY)
  expect(logs.map((l) => xp.byLog.get(l.id)!.weekGoal)).toEqual([0, 0, 0, 50, 0])
  expect(xp.total).toBe(5 * 52 + 50)
})

test('levels cost what the spec says, and a new level is told in the right log', () => {
  expect([0, 149, 150, 349, 350].map((n) => levelOf(n, 'skill').level)).toEqual([1, 1, 2, 2, 3])
  expect([599, 600, 1399, 1400].map((n) => levelOf(n, 'total').level)).toEqual([1, 2, 2, 3])
  expect(levelOf(200, 'skill')).toEqual({ level: 2, into: 50, cost: 200 })
  const logs = Array.from({ length: 12 }, (_, i) => log(addDays('2026-12-01', i), [set('M1', 'clean_of', 'left', 10, 10)]))
  const xp = countXp(logs, content, {}, TODAY)
  const ups = logs.flatMap((l) => xp.byLog.get(l.id)!.levelUps).filter((u) => u.code === null)
  expect(ups.at(-1)!.level).toBe(levelOf(xp.total, 'total').level)
})

test('trends: one value a week for each foot, as a share when it is out of something', () => {
  const logs = [
    log('2026-12-01', [set('M1', 'clean_of', 'left', 5, 10), set('M1', 'clean_of', 'right', 16, 20)]),
    log('2026-12-03', [set('M1', 'clean_of', 'left', 9, 10)]),
    log('2026-12-22', [set('M1', 'clean_of', 'left', 20, 20), set('V1', 'time', 'right', 12)]),
    log('2026-12-23', [set('V1', 'time', 'right', 11), set('V1', 'time', null, 9)], { removed: false }),
    log('2026-12-24', [set('M1', 'clean_of', 'left', 0, 20)], { removed: true })
  ]
  expect(trendsOf('M1', logs)).toEqual([
    {
      measure: 'clean_of', seconds: null, feet: ['left', 'right'], percent: true,
      weeks: [{ monday: '2026-11-30', at: 0, values: [70, 80] }, { monday: '2026-12-21', at: 3, values: [100, null] }]
    }
  ])
  expect(trendsOf('V1', logs).map((x) => [x.feet, x.weeks[0].values])).toEqual([[['right'], [11]], [[null], [9]]])
})

test('marks from matches become an average for each week', () => {
  const match = (date: string, aerial?: number, removed = false) => ({ date, removed, ratings: aerial ? { aerial } : {} }) as Activity & ActivityLog
  expect(ratingTrend('aerial', [match('2026-12-23', 5), match('2026-12-22', 2), match('2026-12-08'), match('2026-12-09', 3), match('2026-12-01', 1, true)])).toEqual([
    { monday: '2026-12-07', at: 0, values: [3] },
    { monday: '2026-12-21', at: 2, values: [3.5] }
  ])
})

test('badges have the day they were earned', () => {
  const settings = { periods: [{ from: '2026-10-05', period: 'season' as const }] }
  const both = (left: number) => [set('M1', 'clean_of', 'left', left, 10), set('M1', 'clean_of', 'right', 10, 10)]
  const logs = [0, 7, 14, 21].flatMap((d, i) => [log(addDays('2026-11-30', d), both(8)), log(addDays('2026-12-02', d), both(i === 0 ? 7 : 8))])
  const badges = badgesOf(TODAY, logs, settings)
  expect(Object.fromEntries(badges)).toEqual({
    weekGoal: '2026-12-02', streak4: '2026-12-23', leftCaughtUp: '2026-12-14'
  })
  expect(badgesOf(TODAY, [], settings).size).toBe(0)
})

test('every skill in the library has its texts', () => {
  for (const skill of content.skill.values()) expect([skill.covers, skill.alone], skill.code).toEqual([expect.any(String), expect.any(String)])
})

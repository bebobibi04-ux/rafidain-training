import 'fake-indexeddb/auto'
import { readFileSync } from 'node:fs'
import { beforeEach, expect, test } from 'vitest'
import { buildContent, changeId, hide, show, visible } from '../src/lib/content'
import { allRows, db, saveRow, type Row } from '../src/lib/db'
import { libraryItems } from '../src/lib/library'
import type { MeasureKind, SessionLog, SetResult } from '../src/lib/model'
import { buildLogs, compare, lastResult, linesOf, scoresOf } from '../src/lib/results'
import { currentSet, planFeet, runExercise, runSession, step, toLog, type Action, type Run } from '../src/lib/run'
import { similar } from '../src/lib/suggest'

const rows = libraryItems(JSON.parse(readFileSync('data/library.json', 'utf8'))).map(
  (r): Row => ({ ...r, removed: false, changedAt: '2026-12-23T10:00:00.000Z', waiting: 0 })
)
const content = buildContent(rows)
const START = Date.parse('2026-12-27T10:00:00Z')
const session = (code: string, short = false) => runSession(content.session.get(code)!, content.exercise, short ? 'short' : 'whole', 'log-1', START)
const go = (run: Run, ...actions: Action[]) => actions.reduce(step, run)

/** Does one set: play, countdown, done after some seconds, and a result if it is asked for. */
function doSet(run: Run, at: number, seconds: number, result: number | null = null): Run {
  const done = go(run, { do: 'play', now: at }, { do: 'go', now: at + 3000 }, { do: 'done', now: at + 3000 + seconds * 1000 })
  return done.phase === 'result' ? step(done, { do: 'result', value: result, now: at + 3000 + seconds * 1000 + 4000 }) : done
}

test('every session and every exercise can be done from start to end', () => {
  const runs = [
    ...visible(content.session).flatMap((s) => (s.shortVersion ? [session(s.code), session(s.code, true)] : [session(s.code)])),
    ...visible(content.exercise).map((e) => runExercise(e, 'turf', 'x', START))
  ]
  for (let run of runs) {
    const name = `${run.sessionCode} ${run.sets[0].label}`
    let at = START
    let guard = 0
    while (run.phase !== 'finish' && guard++ < 100) {
      run = doSet(run, (at += 60_000), 30, 3)
      if (run.phase === 'rest') run = step(run, { do: 'skipRest', now: at + 50_000 })
    }
    expect(run.phase, name).toBe('finish')
    const log = toLog(run, content.exercise, false)
    expect(log.sets, name).toHaveLength(run.sets.filter((s) => s.exerciseCode).length)
    expect(log.sets.every((s) => !s.skipped), name).toBe(true)
    if (run.sessionCode && !run.shortVersion) expect(scoresOf(log).length, name).toBeGreaterThan(0)
  }
})

test('the warm-up comes first, then every set with its own foot, dose and place in the session', () => {
  const run = session('TEST')
  expect(run.sets[0]).toMatchObject({ exerciseCode: null, seconds: content.session.get('TEST')!.blocks[0].minutes * 60, counted: false })
  const v1 = run.sets.filter((s) => s.exerciseCode === 'V1')
  expect(v1.map((s) => [s.blockIndex, s.foot, s.measure])).toEqual([
    [1, 'left', 'count'],
    [1, 'right', 'count'],
    [2, 'left', 'max_in_row'],
    [2, 'left', 'max_in_row'],
    [2, 'left', 'max_in_row']
  ])
})

test('the short version has fewer blocks and sets, but the same places in the session', () => {
  const short = content.session.get('LF2')!.shortVersion!
  const run = session('LF2', true)
  expect(run.plannedMinutes).toBe(short.minutes)
  expect(run.sets[0].seconds).toBe(short.warmUpMinutes * 60)
  expect([...new Set(run.sets.slice(1).map((s) => s.blockIndex))]).toEqual(short.blocks.map((b) => b.blockIndex))
  expect(run.sets).toHaveLength(1 + short.blocks.reduce((sum, b) => sum + b.sets, 0))
})

test('the rest starts when the set is over, and there is none after the last set', () => {
  let run = step(runExercise(content.exercise.get('M1')!, 'turf', 'x', START), { do: 'play', now: START })
  run = go(run, { do: 'go', now: START + 3000 }, { do: 'done', now: START + 43_000 })
  expect(run).toMatchObject({ phase: 'result', draft: { tookSeconds: 40, target: 10 } })
  run = step(run, { do: 'result', value: 7, now: START + 50_000 })
  expect(run).toMatchObject({ phase: 'rest', since: START + 43_000 })
  while (run.phase !== 'finish') {
    run = step(run, { do: 'skipRest', now: START + 60_000 })
    const next = doSet(run, START + 60_000, 40, 8)
    expect(next.phase).toBe(run.results.length + 1 === run.sets.length ? 'finish' : 'rest')
    run = next
  }
})

test('a double tap does nothing, and a mistake can be undone', () => {
  let run = session('LF1')
  run = step(run, { do: 'skipSet', now: START })
  const done = doSet(run, START, 20)
  expect(go(done, { do: 'done', now: START }, { do: 'result', value: 1, now: START }, { do: 'go', now: START })).toEqual(done)
  const back = step(done, { do: 'undo', now: START + 1 })
  expect(back).toMatchObject({ phase: 'ready', results: run.results })

  // A result that was typed wrong is opened again with the same number.
  let v1 = runExercise(content.exercise.get('V1')!, 'wall', 'x', START)
  v1 = step(doSet(v1, START, 20, 12), { do: 'undo', now: START + 90_000 })
  expect(v1).toMatchObject({ phase: 'result', draft: { result: 12, tookSeconds: 20 }, results: [] })
  expect(step(v1, { do: 'result', value: 21, now: START + 91_000 }).results[0]).toMatchObject({ result: 21, tookSeconds: 20 })
  expect(step(session('LF1'), { do: 'undo', now: START }).results).toEqual([])
})

test('skipped sets are saved as skipped, also when the session ends early', () => {
  let run = step(session('LB1'), { do: 'skipSet', now: START })
  run = doSet(run, START, 30)
  const first = run.results.at(-1)!
  run = step(run, { do: 'skipExercise', now: START })
  expect(currentSet(run)!.blockIndex).toBeGreaterThan(first.blockIndex)
  run = step(run, { do: 'end', now: START + 20 * 60_000 })
  expect(run.finish.minutes).toBe(20)
  expect(step(run, { do: 'undo', now: START }).phase).toBe('ready')
  const log = toLog(run, content.exercise, true)
  expect(log.sets).toHaveLength(session('LB1').sets.length - 1)
  expect(log.sets.filter((s) => !s.skipped)).toEqual([first])
  expect(log).toMatchObject({ savedOffline: true, measuredMinutes: 20, headers: 0 })
})

test('headers and long balls are counted from the sets that were done', () => {
  let run = step(session('LB4'), { do: 'skipSet', now: START })
  const { reps, exerciseCode } = currentSet(run)!
  run = step(doSet(run, START, 30), { do: 'end', now: START })
  expect(toLog(run, content.exercise, false).longBalls).toBe(reps! * content.exercise.get(exerciseCode!)!.limits.longBallsPerRep)
  expect(reps).toBeGreaterThan(0)
})

test('an app that was left open over night does not count the night', () => {
  expect(step(session('LF1'), { do: 'end', now: START + 9 * 3_600_000 }).finish.minutes).toBe(content.session.get('LF1')!.minutes)
})

test('feet are worked out from the reps per foot', () => {
  const feet = (code: string) => planFeet(content.exercise.get(code)!, content.exercise.get(code)!.dosage.sets!).join(' ')
  expect(feet('M1')).toBe('left right left')
  expect(feet('M7')).toBe('left left')
  expect(feet('P12')).toBe('both both both')
  expect(feet('P4')).toBe('left right left right')
  expect(feet('P18')).toBe('')
})

// Results -----------------------------------------------------------------

const set = (fields: Partial<SetResult>): SetResult => ({
  blockIndex: 1, exerciseCode: 'M1', setNumber: 1, foot: 'left', measure: 'clean_of', reps: 10, seconds: null,
  tookSeconds: 40, result: null, target: 10, skipped: false, ...fields
})
const logRow = (day: number, sets: SetResult[], removed = false): Row => ({
  id: `log-${day}`, kind: 'session_log', removed, waiting: 0, changedAt: '',
  data: { startedAt: `2026-12-${String(day).padStart(2, '0')}T10:00:00.000Z`, sets } as SessionLog
})

test('results are compared with last time, and only a better one is a record', () => {
  const day = (n: number, left: number[], removed = false) => logRow(n, left.map((result) => set({ result })), removed)
  const logs = buildLogs([day(10, [5, 6]), day(12, [9, 9]), day(14, [7, 7]), day(13, [10, 10], true), day(16, [9, 10])])
  const [newest] = logs
  expect(compare(newest, logs)).toMatchObject([{ value: 19, target: 20, record: true, last: { value: 14 } }])
  expect(compare(logs.find((l) => l.id === 'log-14')!, logs)).toMatchObject([{ record: false, last: { value: 18 } }])
  expect(compare(logs.at(-1)!, logs)).toMatchObject([{ record: false, last: null }])
  expect(linesOf('M1', logs)).toMatchObject([{ foot: 'left', best: { value: 19 }, latest: [{}, {}, {}, {}] }])
})

test('the same exercise counted in two ways never mixes, and less time is better', () => {
  const v1 = (measure: MeasureKind, result: number, more: Partial<SetResult> = {}) => set({ exerciseCode: 'V1', measure, result, target: null, ...more })
  const logs = buildLogs([
    logRow(10, [v1('count', 30, { seconds: 30 }), v1('max_in_row', 12, { blockIndex: 2 }), v1('time', 9.5, { blockIndex: 3 })]),
    logRow(11, [v1('count', 20, { seconds: 45 }), v1('max_in_row', 15, { blockIndex: 2 }), v1('time', 9.1, { blockIndex: 3 }), v1('time', 9.9, { blockIndex: 3 })])
  ])
  expect(compare(logs[0], logs).map((s) => [s.measure, s.value, s.last?.value ?? null, s.record])).toEqual([
    ['count', 20, null, false],
    ['max_in_row', 15, 12, true],
    ['time', 9.1, 9.5, true]
  ])
})

test('the result box starts at the last result with the same foot', () => {
  const run = runExercise(content.exercise.get('M1')!, 'turf', 'x', START)
  const logs = buildLogs([logRow(10, [set({ result: 6 }), set({ result: 3, foot: 'right' })]), logRow(9, [set({ result: 9 })])])
  expect(lastResult(run.sets[0], [], logs)).toBe(6)
  expect(lastResult(run.sets[1], [], logs)).toBe(3)
  expect(lastResult(run.sets[0], [set({ result: 8 }), set({ skipped: true })], logs)).toBe(8)
  expect(lastResult(run.sets[0], [], [])).toBeNull()
})

// Hiding ------------------------------------------------------------------

beforeEach(async () => (await db()).clear('rows'))

test('a hidden session can be shown again, and other changes stay', async () => {
  await saveRow(changeId('session', 'BC1'), 'own_change', { fields: { name: 'Mine' } })
  await hide('session', 'BC1', 'Too long')
  const read = async () => buildContent([...rows, ...(await allRows())]).session.get('BC1')!
  expect(await read()).toMatchObject({ name: 'Mine', hidden: { why: 'Too long' } })
  await show('session', 'BC1')
  expect(await read()).toMatchObject({ name: 'Mine', hidden: null })
})

test('something similar is suggested for a hidden session, in the same place', () => {
  for (const s of visible(content.session)) {
    for (const other of similar(s, content)) expect([other.surface, other.code === s.code]).toEqual([s.surface, false])
  }
  expect(similar(content.session.get('LB1')!, content)[0].theme).toBe('Long balls')
})

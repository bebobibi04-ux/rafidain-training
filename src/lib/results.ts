// Results and records, counted from the logs every time. Nothing here is saved.
import type { Row } from './db'
import type { ActivityLog, Foot, MeasureKind, SessionLog, SetResult } from './model'
import { isOutOf, type RunSet } from './run'

export interface Log extends SessionLog {
  id: string
  /** Taken out of the history by the user. Kept, and can be put back. */
  removed: boolean
}

export interface Activity extends ActivityLog {
  id: string
  removed: boolean
}

/** Newest first. */
export function buildLogs(rows: Row[]): Log[] {
  return rows
    .filter((row) => row.kind === 'session_log')
    .map((row) => ({ ...(row.data as SessionLog), id: row.id, removed: row.removed }))
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
}

export function buildActivities(rows: Row[]): Activity[] {
  return rows
    .filter((row) => row.kind === 'activity_log')
    .map((row) => ({ ...(row.data as ActivityLog), id: row.id, removed: row.removed }))
    .sort((a, b) => b.date.localeCompare(a.date))
}

/** What one foot did in one block. */
export interface Score {
  blockIndex: number
  exerciseCode: string
  foot: Foot | null
  measure: MeasureKind
  /** Of all sets together when it is out of something, otherwise the best set. */
  value: number
  target: number | null
  /** The length of the set, for how many in a time. */
  seconds: number | null
}

export const lowerIsBetter = (measure: MeasureKind) => measure === 'time'

export function scoresOf(log: Pick<SessionLog, 'sets'>): Score[] {
  const withResult = log.sets.filter((s) => !s.skipped && s.result !== null)
  return [...Map.groupBy(withResult, (s) => `${s.blockIndex}/${s.foot}`).values()].map((sets) => {
    const [{ blockIndex, exerciseCode, foot, measure, seconds }] = sets
    const values = sets.map((s) => s.result!)
    const outOf = isOutOf(measure) && sets.every((s) => s.target !== null)
    return {
      blockIndex,
      exerciseCode,
      foot,
      measure,
      value: outOf ? sum(values) : lowerIsBetter(measure) ? Math.min(...values) : Math.max(...values),
      target: outOf ? sum(sets.map((s) => s.target!)) : null,
      seconds: measure === 'count' ? seconds : null
    }
  })
}

/** Only results that were made in the same way can be compared. */
export const wayOf = (s: Score) => [s.exerciseCode, s.foot, s.measure, s.target, s.seconds].join('/')

export const isBetter = (a: Score, b: Score) => (lowerIsBetter(a.measure) ? a.value < b.value : a.value > b.value)

export interface Compared extends Score {
  last: Score | null
  /** The best value before this log. */
  best: number | null
  /** Better than every time before. The first time is not a record, because there is nothing to beat. */
  record: boolean
}

/** Every log compared with the ones before it. Logs that were taken out are compared too, but nothing is compared with them. */
export function compareAll(logs: Log[]): Map<string, Compared[]> {
  const known = new Map<string, { last: Score; best: Score }>()
  const all = new Map<string, Compared[]>()
  for (const log of [...logs].sort((a, b) => a.startedAt.localeCompare(b.startedAt))) {
    const scores = scoresOf(log)
    all.set(
      log.id,
      scores.map((score) => {
        const before = known.get(wayOf(score))
        return { ...score, last: before?.last ?? null, best: before?.best.value ?? null, record: !!before && isBetter(score, before.best) }
      })
    )
    if (log.removed) continue
    for (const score of scores) {
      const best = known.get(wayOf(score))?.best
      known.set(wayOf(score), { last: score, best: best && !isBetter(score, best) ? best : score })
    }
  }
  return all
}

export const compare = (log: Log, logs: Log[]): Compared[] => compareAll(logs).get(log.id) ?? []

export interface Line {
  foot: Foot | null
  /** Newest first. */
  latest: { at: string; score: Score }[]
  best: Score
}

/** The results of one exercise, one line for each foot and way of counting. */
export function linesOf(exerciseCode: string, logs: Log[]): Line[] {
  const all = logs
    .filter((l) => !l.removed)
    .flatMap((log) => scoresOf(log).map((score) => ({ at: log.startedAt, score })))
    .filter(({ score }) => score.exerciseCode === exerciseCode)
  return [...Map.groupBy(all, ({ score }) => wayOf(score)).values()].map((list) => ({
    foot: list[0].score.foot,
    latest: list,
    best: list.map(({ score }) => score).reduce((best, s) => (isBetter(s, best) ? s : best))
  }))
}

/** What the result box starts at: the same kind of set the last time it was done, earlier today or in an old log. */
export function lastResult(set: RunSet, done: (SetResult | null)[], logs: Log[]): number | null {
  const alike = (s: SetResult | null) =>
    s !== null &&
    !s.skipped &&
    s.result !== null &&
    s.exerciseCode === set.exerciseCode &&
    s.foot === set.foot &&
    s.measure === set.measure &&
    s.reps === set.reps &&
    s.seconds === set.seconds
  const today = done.findLast(alike)
  if (today) return today.result
  for (const log of logs) {
    const old = log.removed ? undefined : log.sets.findLast(alike)
    if (old) return old.result
  }
  return null
}

const sum = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0)

// How results move from week to week.
import { dayOf, daysBetween, mondayOf, type Day } from './dates'
import type { ActivityLog, Foot, MeasureKind } from './model'
import { lowerIsBetter, scoresOf, type Activity, type Log } from './results'

export interface TrendWeek {
  monday: Day
  /** Weeks since the first one, so that a pause can be seen. */
  at: number
  /** One value for each line, null when it was not done that week. */
  values: (number | null)[]
}

export interface Trend {
  measure: MeasureKind
  seconds: number | null
  /** Left and right are drawn together. Everything else is a line of its own. */
  feet: (Foot | null)[]
  /** Results out of something become a share, so that 8 of 10 can be compared with 14 of 20. */
  percent: boolean
  weeks: TrendWeek[]
}

export function trendsOf(exerciseCode: string, logs: Log[]): Trend[] {
  const all = logs
    .filter((l) => !l.removed)
    .flatMap((log) => scoresOf(log).map((score) => ({ monday: mondayOf(dayOf(log.startedAt)), score })))
    .filter(({ score }) => score.exerciseCode === exerciseCode)
  const together = (foot: Foot | null) => (foot === 'left' || foot === 'right' ? 'feet' : foot)
  const groups = Map.groupBy(all, ({ score: s }) => [s.measure, s.seconds, s.target !== null, together(s.foot)].join('/'))
  return [...groups.values()].map((list) => {
    const { measure, seconds, target } = list[0].score
    const percent = target !== null
    const feet = (['left', 'right', 'both', 'free', null] as const).filter((foot) => list.some(({ score }) => score.foot === foot))
    const value = (monday: Day, foot: Foot | null) => {
      const scores = list.filter((r) => r.monday === monday && r.score.foot === foot).map((r) => r.score)
      if (!scores.length) return null
      const values = scores.map((s) => s.value)
      if (percent) return (100 * sum(values)) / sum(scores.map((s) => s.target!))
      return lowerIsBetter(measure) ? Math.min(...values) : Math.max(...values)
    }
    return { measure, seconds, feet, percent, weeks: weeksWith(list.map((r) => r.monday), (monday) => feet.map((foot) => value(monday, foot))) }
  })
}

export type Rating = keyof ActivityLog['ratings']

/** The marks from matches and team training, as an average for each week. */
export function ratingTrend(rating: Rating, activities: Activity[]): TrendWeek[] {
  const rated = activities.filter((a) => !a.removed && a.ratings[rating]).map((a) => ({ monday: mondayOf(a.date), value: a.ratings[rating]! }))
  return weeksWith(
    rated.map((r) => r.monday),
    (monday) => {
      const values = rated.filter((r) => r.monday === monday).map((r) => r.value)
      return [sum(values) / values.length]
    }
  )
}

function weeksWith(mondays: Day[], valuesOf: (monday: Day) => (number | null)[]): TrendWeek[] {
  const weeks = [...new Set(mondays)].sort()
  return weeks.map((monday) => ({ monday, at: daysBetween(weeks[0], monday) / 7, values: valuesOf(monday) }))
}

const sum = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0)

import { dayOf, type Day } from './dates'
import type { Settings } from './model'
import { compareAll, lowerIsBetter, scoresOf, type Log } from './results'
import { weeksOf } from './week'

export const BADGES = ['weekGoal', 'streak4', 'streak8', 'streak12', 'record', 'leftCaughtUp'] as const
export type Badge = (typeof BADGES)[number]

/** The left foot has caught up when it reaches this share of the right, this many times in a row in one exercise. */
const CAUGHT_UP = 0.8
const TIMES = 3

/** The day each badge was earned. Counted from the logs, like everything else. */
export function badgesOf(today: Day, logs: Log[], settings: Settings): Map<Badge, Day> {
  const badges = new Map<Badge, Day>()
  const weeks = weeksOf(today, logs, settings)
  const reached = (streak: number) => {
    const week = weeks.find((w) => w.reached && w.streak >= streak)
    return week && dayOf(week.done[week.goal - 1].startedAt)
  }
  const first = weeks.find((w) => w.reached)
  const compared = compareAll(logs)
  const oldest = logs.filter((l) => !l.removed).sort((a, b) => a.startedAt.localeCompare(b.startedAt))
  const record = oldest.find((l) => compared.get(l.id)!.some((s) => s.record))
  const earned: Record<Badge, Day | undefined> = {
    weekGoal: first && dayOf(first.done[first.goal - 1].startedAt),
    streak4: reached(4),
    streak8: reached(8),
    streak12: reached(12),
    record: record && dayOf(record.startedAt),
    leftCaughtUp: leftCaughtUp(oldest)
  }
  for (const badge of BADGES) if (earned[badge]) badges.set(badge, earned[badge])
  return badges
}

function leftCaughtUp(oldest: Log[]): Day | undefined {
  const inRow = new Map<string, number>()
  for (const log of oldest) {
    const scores = scoresOf(log)
    // An exercise counts once in a session, and every block with both feet has to be good enough.
    const good = new Map<string, boolean>()
    for (const left of scores.filter((s) => s.foot === 'left')) {
      const right = scores.find((s) => s.foot === 'right' && s.blockIndex === left.blockIndex && s.measure === left.measure)
      if (!right) continue
      const share = (s: typeof left) => (s.target ? s.value / s.target : s.value)
      const [a, b] = lowerIsBetter(left.measure) ? [share(right), share(left)] : [share(left), share(right)]
      good.set(left.exerciseCode, (good.get(left.exerciseCode) ?? true) && a > 0 && a >= b * CAUGHT_UP)
    }
    for (const [code, ok] of good) {
      const times = ok ? (inRow.get(code) ?? 0) + 1 : 0
      if (times === TIMES) return dayOf(log.startedAt)
      inRow.set(code, times)
    }
  }
}

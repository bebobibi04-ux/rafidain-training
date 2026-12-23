import { addDays, dayOf, mondayOf, type Day } from './dates'
import type { Period, Settings } from './model'
import type { Log } from './results'

/** Sessions per week. The user changes the period, no dates do. */
export const GOALS: Record<Period, number> = { christmas: 4, preseason: 3, season: 2 }
export const PERIODS = Object.keys(GOALS) as Period[]
const FIRST: Period = 'christmas'

/** A session that was really done. One exercise on its own is training, but not a session. */
export const isDone = (log: Log) => !log.removed && log.sessionCode !== null && log.sets.some((s) => !s.skipped)

/** The period that applied in a week, so that a new period does not change the weeks before it. */
export function periodOf(monday: Day, settings: Settings): Period {
  return settings.periods?.findLast((p) => p.from <= monday)?.period ?? FIRST
}

/** Changes the period from this week on. */
export function setPeriod(settings: Settings, period: Period, today: Day): Settings {
  const from = mondayOf(today)
  const earlier = (settings.periods ?? []).filter((p) => p.from < from)
  return { ...settings, periods: [...earlier, { from, period }] }
}

export interface Week {
  done: Log[]
  goal: number
  period: Period
  /** Weeks in a row with the goal reached. This week counts when it is reached, and breaks nothing before it is over. */
  streak: number
  frozen: boolean
}

export function weekOf(today: Day, logs: Log[], settings: Settings): Week {
  const done = logs.filter(isDone)
  const byWeek = Map.groupBy(done, (l) => mondayOf(dayOf(l.startedAt)))
  const frozen = new Set(settings.frozenWeeks)
  const reached = (monday: Day) => (byWeek.get(monday)?.length ?? 0) >= GOALS[periodOf(monday, settings)]
  const now = mondayOf(today)
  let streak = reached(now) ? 1 : 0
  const first = [...byWeek.keys()].sort()[0]
  for (let monday = addDays(now, -7); first && monday >= first; monday = addDays(monday, -7)) {
    // A frozen week neither breaks the streak nor makes it longer.
    if (frozen.has(monday)) continue
    if (!reached(monday)) break
    streak++
  }
  const period = periodOf(now, settings)
  return { done: byWeek.get(now) ?? [], goal: GOALS[period], period, streak, frozen: frozen.has(now) }
}

/** One frozen week in a calendar month, set in the same week or the one after. */
export function canFreeze(monday: Day, today: Day, settings: Settings): boolean {
  const now = mondayOf(today)
  if (monday !== now && monday !== addDays(now, -7)) return false
  const month = monday.slice(0, 7)
  return !(settings.frozenWeeks ?? []).some((other) => other !== monday && other.startsWith(month))
}

export function setFrozen(settings: Settings, monday: Day, on: boolean): Settings {
  const others = (settings.frozenWeeks ?? []).filter((w) => w !== monday)
  return { ...settings, frozenWeeks: on ? [...others, monday].sort() : others }
}

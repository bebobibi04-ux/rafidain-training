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
  monday: Day
  /** Oldest first. */
  done: Log[]
  goal: number
  reached: boolean
  frozen: boolean
  /** Weeks in a row with the goal reached. This week counts when it is reached, and breaks nothing before it is over. */
  streak: number
}

/** Every week from the first session until now, oldest first. This week is always the last one. */
export function weeksOf(today: Day, logs: Log[], settings: Settings): Week[] {
  const oldest = logs.filter(isDone).sort((a, b) => a.startedAt.localeCompare(b.startedAt))
  const byWeek = Map.groupBy(oldest, (l) => mondayOf(dayOf(l.startedAt)))
  const now = mondayOf(today)
  const weeks: Week[] = []
  let streak = 0
  for (let monday = [...byWeek.keys(), now].sort()[0]; monday <= now; monday = addDays(monday, 7)) {
    const done = byWeek.get(monday) ?? []
    const goal = GOALS[periodOf(monday, settings)]
    const reached = done.length >= goal
    const frozen = settings.frozenWeeks?.includes(monday) ?? false
    // A frozen week neither breaks the streak nor makes it longer.
    if (!frozen && reached) streak++
    else if (!frozen && monday < now) streak = 0
    weeks.push({ monday, done, goal, reached, frozen, streak })
  }
  return weeks
}

export const weekOf = (today: Day, logs: Log[], settings: Settings): Week => weeksOf(today, logs, settings).at(-1)!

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

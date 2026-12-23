import type { Content, Item } from './content'
import { addDays, dayOf, mondayOf, startOf } from './dates'
import type { Plan, Session } from './model'
import type { Log } from './results'
import { similar } from './suggest'
import { isDone } from './week'

export interface Slot {
  /** Where it stands among the must or the bonus sessions of the week. */
  at: number
  /** The code in the plan. */
  code: string
  must: boolean
  /** What to do: the session, or the one most like it when that is hidden. */
  session: Item<Session>
  doneBy: Log | null
}

export interface Progress {
  plan: Item<Plan>
  /** Counted from 0. */
  week: number
  slots: Slot[]
  /** The weeks up to and with this one. */
  weeks: Slot[][]
  finished: boolean
}

/**
 * Where the user is in a plan, counted from the logs. The sessions of a week are done in any order.
 * A new week in the plan starts on a Monday, but not before all the must sessions are done.
 */
export function progressOf(plan: Item<Plan>, startedAt: string, logs: Log[], content: Content, now = Date.now()): Progress {
  const done = logs.filter((l) => isDone(l) && l.startedAt >= startedAt).sort((a, b) => a.startedAt.localeCompare(b.startedAt))
  let next = 0
  let slots: Slot[] = []
  const weeks: Slot[][] = []
  for (let week = 0; week < plan.weeks.length; week++) {
    slots = slotsOf(plan, week, content)
    weeks.push(slots)
    let end = slots.some((s) => s.must) ? Infinity : 0
    for (; next < done.length && Date.parse(done[next].startedAt) < end; next++) {
      const log = done[next]
      const free = slots.filter((s) => !s.doneBy)
      const slot = free.find((s) => s.code === log.sessionCode) ?? free.find((s) => s.session.code === log.sessionCode)
      if (slot) slot.doneBy = log
      if (slot?.must && slots.every((s) => !s.must || s.doneBy)) {
        end = startOf(addDays(mondayOf(dayOf(log.startedAt)), 7)).getTime()
      }
    }
    if (now < end) return { plan, week, slots, weeks, finished: false }
  }
  return { plan, week: plan.weeks.length - 1, slots, weeks, finished: true }
}

function slotsOf(plan: Plan, week: number, content: Content): Slot[] {
  const { must, bonus } = plan.weeks[week]
  return [...must.map((code, at) => ({ at, code, must: true })), ...bonus.map((code, at) => ({ at, code, must: false }))].flatMap((slot) => {
    const planned = content.session.get(slot.code)
    const session = planned?.hidden || planned?.removed ? similar(planned, content, 1)[0] : planned
    return session ? [{ ...slot, session, doneBy: null }] : []
  })
}

export const leftIn = (progress: Progress) => (progress.finished ? [] : progress.slots.filter((s) => !s.doneBy))

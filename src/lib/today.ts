// The rules for the session of the day. They are approved by the user and written in docs/changes.md.
import { leftIn, type Progress } from './activePlan'
import { visible, type Content, type Item } from './content'
import { addDays, dayOf, daysBetween, type Day } from './dates'
import type { ActivityLog, Session, TodayAnswers } from './model'
import type { Activity, Log } from './results'
import { byCode } from './search'
import { isDone } from './week'

export type Choice = 'pitch' | 'tunnel' | 'mini' | 'rest'
export type Reason = 'matchTomorrow' | 'heavyYesterday' | 'pitchYesterday' | 'noPitch' | 'noTime' | 'tired'
export type Warning = 'againstPitch' | 'pain'

const FULL_MINUTES = 40
const BENCHMARK_WEEKS = 4
/** Own sessions have no short version, so at 25 minutes only those that nearly fit are suggested. */
const A_LITTLE_OVER_25 = 30

/** The benchmark counts as a pitch session everywhere. */
export const choiceOf = (type: string): Choice | null =>
  type === 'benchmark' || type === 'pitch' ? 'pitch' : type === 'tunnel' || type === 'mini' ? type : null

export const didPitchOn = (day: Day, logs: Log[]) => logs.some((l) => isDone(l) && l.surface !== 'wall' && choiceOf(l.type) === 'pitch' && dayOf(l.startedAt) === day)

/** The answers that the logs already give. Nothing is guessed: a missing log does not mean no. */
export function answersFromLogs(today: Day, logs: Log[], activities: Activity[]): Partial<TodayAnswers> {
  const heavyOn = (day: Day, types: ActivityLog['type'][]) =>
    activities.some((a) => !a.removed && a.date === day && types.includes(a.type) && (a.type === 'match' || a.heavy))
  const yesterday = addDays(today, -1)
  const answers: Partial<TodayAnswers> = {}
  if (heavyOn(addDays(today, 1), ['match', 'team_training'])) answers.matchTomorrow = true
  if (didPitchOn(yesterday, logs) || heavyOn(yesterday, ['match', 'team_training', 'gym', 'other'])) answers.heavyYesterday = true
  return answers
}

export function isComplete(a: Partial<TodayAnswers>): a is TodayAnswers {
  return (
    a.body !== undefined &&
    a.matchTomorrow !== undefined &&
    a.heavyYesterday !== undefined &&
    a.pitchOpen !== undefined &&
    a.minutes !== undefined
  )
}

/** Everything that speaks against a pitch session, in the order it is told. */
export function reasonsAgainstPitch(a: TodayAnswers, pitchYesterday: boolean): Reason[] {
  const all: [Reason, boolean][] = [
    ['matchTomorrow', a.matchTomorrow],
    ['heavyYesterday', a.heavyYesterday],
    ['pitchYesterday', pitchYesterday],
    ['noPitch', !a.pitchOpen],
    ['noTime', a.minutes < FULL_MINUTES],
    ['tired', a.body === 'tired']
  ]
  return all.filter(([, applies]) => applies).map(([reason]) => reason)
}

/** The first rule that fits wins. */
export function decide(a: TodayAnswers, pitchYesterday: boolean): Choice {
  if (a.body === 'pain') return 'rest'
  if (a.body === 'tired' || a.minutes === 15) return 'mini'
  return reasonsAgainstPitch(a, pitchYesterday).length ? 'tunnel' : 'pitch'
}

/** Only for what the user picks against the advice. It never stops anything. */
export function warningsFor(picked: Choice, a: TodayAnswers, pitchYesterday: boolean): Warning[] {
  const warnings: Warning[] = []
  if (picked === 'rest') return warnings
  if (a.body === 'pain') warnings.push('pain')
  if (picked === 'pitch' && reasonsAgainstPitch(a, pitchYesterday).length) warnings.push('againstPitch')
  return warnings
}

export interface Pick {
  session: Item<Session>
  short: boolean
  fromPlan: boolean
}

/** Which session of the right kind: the next one in the plan, otherwise the one that was done the longest ago. */
export function pickSession(choice: Choice, a: TodayAnswers, content: Content, logs: Log[], progress: Progress | null): Pick | null {
  if (choice === 'rest') return null
  const fits = (s: Session) => choiceOf(s.type) === choice && (choice !== 'mini' || a.pitchOpen || s.surface === 'wall')
  const pick = (session: Item<Session>, fromPlan: boolean): Pick => ({
    session,
    short: choice !== 'mini' && a.minutes < FULL_MINUTES && session.shortVersion !== null,
    fromPlan
  })

  const planned = progress && leftIn(progress).find((slot) => fits(slot.session))
  if (planned) return pick(planned.session, true)

  const last = lastTimes(logs)
  const [oldest] = visible(content.session)
    .filter((s) => fits(s) && s.type !== 'benchmark' && (choice === 'mini' || a.minutes >= FULL_MINUTES || s.shortVersion || s.minutes <= A_LITTLE_OVER_25))
    .sort((x, y) => {
      const before = (last.get(x.code) ?? '').localeCompare(last.get(y.code) ?? '')
      return before || x.difficulty - y.difficulty || byCode(x, y)
    })
  return oldest ? pick(oldest, false) : null
}

/** When each session was done last. */
function lastTimes(logs: Log[]): Map<string, string> {
  const last = new Map<string, string>()
  for (const l of logs) {
    if (isDone(l) && l.startedAt > (last.get(l.sessionCode!) ?? '')) last.set(l.sessionCode!, l.startedAt)
  }
  return last
}

/** Null when it is not time. Otherwise how many weeks ago it was, or 'never'. */
export function benchmarkDue(today: Day, content: Content, logs: Log[]): { session: Item<Session>; weeks: number | 'never' } | null {
  const session = visible(content.session).find((s) => s.type === 'benchmark')
  if (!session) return null
  // Only the wall tests, in the tunnel, is not the whole benchmark.
  const last = lastTimes(logs.filter((l) => l.surface !== 'wall')).get(session.code)
  if (!last) return { session, weeks: 'never' }
  const weeks = Math.floor(daysBetween(dayOf(last), today) / 7)
  return weeks >= BENCHMARK_WEEKS ? { session, weeks } : null
}

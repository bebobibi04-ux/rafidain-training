// The test of a plan: done before the first session and after the last one, and compared.
import type { Progress } from './activePlan'
import type { Content } from './content'
import { placesOf } from './filters'
import type { Plan } from './model'
import { isBetter, scoresOf, type Log, type Score } from './results'

export type When = 'before' | 'after'

export interface TestLine {
  name: string
  before: Score | null
  after: Score | null
  /** Null until both are done, or when they are the same. */
  better: boolean | null
}

export interface PlanTest {
  before: Log | null
  after: Log | null
  /** Which one it is time for. Null when there is nothing to do now. */
  due: When | null
  lines: TestLine[]
}

export function testOf(progress: Progress, startedAt: string, logs: Log[], content: Content): PlanTest {
  const { plan, week, slots } = progress
  const latest = (when: When) =>
    logs.find((l) => !l.removed && l.planTest?.plan === plan.code && l.planTest.when === when && l.startedAt >= startedAt && l.sets.some((s) => !s.skipped)) ?? null
  const before = latest('before')
  const after = latest('after')
  const allDone = progress.finished || (week === plan.weeks.length - 1 && slots.every((s) => !s.must || s.doneBy))
  // A first test after the plan has begun is late, but still better than none. After the last session it is no use.
  const due = allDone ? (after ? null : 'after') : before ? null : 'before'

  const scores = { before: before ? scoresOf(before) : [], after: after ? scoresOf(after) : [] }
  const key = (s: Score) => `${s.blockIndex}/${s.foot}`
  const keys = [...new Set([...scores.before, ...scores.after].map(key))].sort()
  const lines = keys.map((k): TestLine => {
    const find = (when: When) => scores[when].find((s) => key(s) === k) ?? null
    const [one, two] = [find('before'), find('after')]
    const { exerciseCode } = (one ?? two)!
    return {
      name: content.exercise.get(exerciseCode)?.name ?? exerciseCode,
      before: one,
      after: two,
      better: one && two && one.target === two.target && one.value !== two.value ? isBetter(two, one) : null
    }
  })
  return { before, after, due, lines }
}

/** Where the test can be done. Every exercise in it has to work there. */
export function placesOfTest(plan: Plan, content: Content): ('wall' | 'turf')[] {
  // An older library does not say how the test is run.
  if (!plan.test.blocks?.length && !testSession(plan, content)) return []
  const all = plan.test.exerciseCodes.flatMap((code) => {
    const session = content.session.get(code)
    const exercise = content.exercise.get(code)
    return session ? [[session.surface]] : exercise ? [placesOf(exercise.surface)] : []
  })
  return (['turf', 'wall'] as const).filter((place) => all.length > 0 && all.every((places) => places.includes(place)))
}

/** The session a plan is tested with, when the test is a whole session. */
export const testSession = (plan: Plan, content: Content) => content.session.get(plan.test.exerciseCodes[0]) ?? null

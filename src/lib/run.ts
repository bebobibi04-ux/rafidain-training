// A session while it is being done. Pure functions: the screen shows a Run and sends actions to it.
// Every timer is counted from a moment in time, so it is still right after the app has been closed.
import type { Block, Dosage, Exercise, Foot, MeasureKind, Plan, Session, SessionLog, SetResult, TodayAnswers } from './model'

export interface RunSet {
  blockIndex: number
  label: string
  /** Null for the warm-up. */
  exerciseCode: string | null
  setNumber: number
  sets: number
  foot: Foot | null
  reps: number | null
  seconds: number | null
  restSeconds: number | null
  measure: MeasureKind
  /** The app asks for a result after the set. */
  counted: boolean
}

export type Phase = 'ready' | 'countdown' | 'work' | 'result' | 'rest' | 'finish'

export interface Finish {
  minutes: number
  rpe: number | null
  feeling: number | null
  note: string
  pains: string
  choice: 'keep' | 'change' | 'hide' | null
  why: string
}

export interface Run {
  /** The id of the log, made at the start, so that the same session can never be saved twice. */
  id: string
  sessionCode: string | null
  type: SessionLog['type']
  surface: 'wall' | 'turf'
  shortVersion: boolean
  plannedMinutes: number | null
  /** What was answered on the Today tab that day. */
  today?: TodayAnswers | null
  planTest?: SessionLog['planTest']
  setup?: SessionLog['setup']
  startedAt: number
  finishedAt: number | null
  sets: RunSet[]
  /** One for every set that is over. Null for the warm-up. The next set is sets[results.length]. */
  results: (SetResult | null)[]
  phase: Phase
  /** When the phase began, in milliseconds. */
  since: number
  /** A result that is being corrected. */
  draft: SetResult | null
  finish: Finish
}

export type Action =
  | { do: 'play' | 'done' | 'skipRest' | 'skipSet' | 'skipExercise' | 'undo' | 'end'; now: number }
  | { do: 'go'; now: number }
  | { do: 'result'; value: number | null; now: number }
  /** A result for the set before, given during the rest. */
  | { do: 'late'; value: number | null }
  | { do: 'fill'; fields: Partial<Finish> }

export const COUNTDOWN_SECONDS = 3
/** Longer than any session. The app was probably left open, so the planned time is a better guess. */
const TOO_LONG_MINUTES = 180

export const isOutOf = (kind: MeasureKind) => kind === 'clean_of' || kind === 'hits_of'

// Starting ----------------------------------------------------------------

function newRun(fields: Pick<Run, 'id' | 'sessionCode' | 'type' | 'surface' | 'shortVersion' | 'plannedMinutes' | 'sets'>, now: number): Run {
  const finish: Finish = { minutes: 0, rpe: null, feeling: null, note: '', pains: '', choice: null, why: '' }
  return { ...fields, startedAt: now, finishedAt: null, results: [], phase: 'ready', since: now, draft: null, finish }
}

/** wall: only the wall tests of the benchmark, in the tunnel. */
export type Version = 'whole' | 'short' | 'wall'

export function runSession(session: Session, exercises: Map<string, Exercise>, version: Version, id: string, now: number): Run {
  const short = version === 'short' ? session.shortVersion : null
  const wall = version === 'wall'
  const warmUp = short?.warmUpMinutes ?? session.blocks[0].minutes
  const chosen = short
    ? short.blocks
    : session.blocks.flatMap((block, blockIndex) =>
        block.exerciseCode && (!wall || isWallTest(block, exercises)) ? [{ blockIndex, sets: block.dosage?.sets ?? 1 }] : []
      )
  const sets = [
    ...session.blocks.slice(0, 1).flatMap((b): RunSet[] => (b.exerciseCode ? [] : [{ ...NOTHING, label: b.label, seconds: warmUp * 60 }])),
    ...chosen.flatMap(({ blockIndex, sets: count }) => setsOfBlock(session.blocks[blockIndex], blockIndex, count, exercises))
  ]
  return {
    ...newRun(
      {
        id,
        sessionCode: session.code,
        type: session.type,
        surface: wall ? 'wall' : session.surface,
        shortVersion: Boolean(short) || wall,
        plannedMinutes: short?.minutes ?? (wall ? warmUp + chosen.reduce((sum, c) => sum + session.blocks[c.blockIndex].minutes, 0) : session.minutes),
        sets
      },
      now
    ),
    setup: session.type === 'benchmark' ? distancesOf(session) : null
  }
}

export const isWallTest = (block: Block, exercises: Map<string, Exercise>) => {
  const exercise = block.exerciseCode ? exercises.get(block.exerciseCode) : undefined
  return !!exercise && exercise.equipment.wall && exercise.surface !== 'turf'
}

const distancesOf = (session: Session) => Object.fromEntries(session.blocks.flatMap((b, i) => (b.distance ? [[i, b.distance]] : [])))

function setsOfBlock(block: Block, blockIndex: number, count: number, exercises: Map<string, Exercise>): RunSet[] {
  const { exerciseCode, label, dosage } = block
  const measure = block.scoreKind ?? exercises.get(exerciseCode!)?.measure.kind ?? 'none'
  return setsOf(dosage, count, block.setPlan ?? []).map((set) => ({ ...set, blockIndex, label, exerciseCode, measure, counted: block.score !== null }))
}

/** The test of a plan. It is no session, so it does not count toward the goal of the week. */
export function runPlanTest(plan: Plan, when: 'before' | 'after', surface: 'wall' | 'turf', exercises: Map<string, Exercise>, id: string, now: number): Run {
  const sets = (plan.test.blocks ?? []).flatMap((block, i) => setsOfBlock(block, i, block.dosage?.sets ?? 1, exercises))
  const run = newRun({ id, sessionCode: null, type: 'free', surface, shortVersion: false, plannedMinutes: null, sets }, now)
  return { ...run, planTest: { plan: plan.code, when } }
}

/** One exercise on its own, with its own dose. */
export function runExercise(exercise: Exercise, surface: 'wall' | 'turf', id: string, now: number): Run {
  const { dosage, measure, code, name } = exercise
  const count = dosage.sets ?? 1
  const sets = setsOf(dosage, count, planFeet(exercise, count)).map((set) => ({
    ...set,
    label: name,
    exerciseCode: code,
    measure: measure.kind,
    counted: measure.kind !== 'none'
  }))
  return newRun({ id, sessionCode: null, type: 'free', surface, shortVersion: false, plannedMinutes: null, sets }, now)
}

const NOTHING: RunSet = {
  blockIndex: 0,
  label: '',
  exerciseCode: null,
  setNumber: 1,
  sets: 1,
  foot: null,
  reps: null,
  seconds: null,
  restSeconds: null,
  measure: 'none',
  counted: false
}

function setsOf(dose: Dosage | null, count: number, feet: Foot[]): RunSet[] {
  return Array.from({ length: count }, (_, i) => ({
    ...NOTHING,
    setNumber: i + 1,
    sets: count,
    foot: feet[i] ?? null,
    reps: dose?.reps ?? null,
    seconds: dose?.seconds ?? null,
    restSeconds: dose?.restSeconds ?? null
  }))
}

/** Which foot each set is done with, worked out from the number of reps per foot. */
export function planFeet({ foot, dosage }: Pick<Exercise, 'foot' | 'dosage'>, count: number): Foot[] {
  if (foot === 'left_only') return Array(count).fill('left')
  if (foot !== 'both_separate') return []
  const { perFoot, reps } = dosage
  let left = Math.ceil(count / 2)
  let right = count - left
  if (perFoot && reps) {
    left = (perFoot.left ?? 0) / reps
    right = (perFoot.right ?? 0) / reps
    // 12 left and 12 right in 3 sets of 8: the feet change inside the set.
    if (!Number.isInteger(left) || left + right !== count) return Array(count).fill('both')
  }
  const feet: Foot[] = []
  while (feet.length < count) {
    if (left > 0) feet.push('left')
    if (right > 0) feet.push('right')
    left--
    right--
  }
  return feet
}

// Going through it --------------------------------------------------------

export const currentSet = (run: Run): RunSet | undefined => run.sets[run.results.length]

export function step(run: Run, action: Action): Run {
  const set = currentSet(run)
  const { phase } = run
  // A second tap on a button that has just disappeared must not do anything.
  switch (action.do) {
    case 'play':
      return set && (phase === 'ready' || phase === 'work') ? to(run, 'countdown', action.now) : run
    case 'go':
      return phase === 'countdown' ? to(run, 'work', action.now) : run
    case 'done': {
      if (!set || phase !== 'work') return run
      const took = Math.round((action.now - run.since) / 1000)
      const over = resultOf(set, { tookSeconds: set.seconds === null ? took : Math.min(took, set.seconds) })
      return set.counted ? { ...to(run, 'result', action.now), draft: over } : advance(run, [over], action.now)
    }
    case 'result':
      if (phase !== 'result' || !run.draft) return run
      // The rest began when the set was over, not when the result was typed in.
      return advance(run, [{ ...run.draft, result: action.value }], run.since, action.now)
    case 'late': {
      const last = run.results.at(-1)
      return last ? { ...run, results: [...run.results.slice(0, -1), { ...last, result: action.value }] } : run
    }
    case 'skipRest':
      return phase === 'rest' ? to(run, 'ready', action.now) : run
    case 'skipSet':
      return set && phase !== 'finish' ? advance(run, [skippedSet(set)], null, action.now) : run
    case 'skipExercise': {
      if (!set || phase === 'finish') return run
      const left = run.sets.slice(run.results.length).filter((s) => s.blockIndex === set.blockIndex)
      return advance(run, left.map(skippedSet), null, action.now)
    }
    case 'undo':
      return undo(run, action.now)
    case 'end':
      return phase === 'finish' ? run : finish(run, action.now)
    case 'fill':
      return { ...run, finish: { ...run.finish, ...action.fields } }
  }
}

const to = (run: Run, phase: Phase, since: number): Run => ({ ...run, phase, since, draft: null })

function advance(run: Run, over: (SetResult | null)[], restFrom: number | null, now = restFrom ?? 0): Run {
  const before = currentSet(run)!
  const next = { ...run, results: [...run.results, ...over] }
  // No rest after the last set.
  if (!currentSet(next)) return finish(next, now)
  return restFrom !== null && before.restSeconds ? to(next, 'rest', restFrom) : to(next, 'ready', now)
}

function finish(run: Run, now: number): Run {
  const minutes = Math.max(1, Math.round((now - run.startedAt) / 60_000))
  return {
    ...to(run, 'finish', now),
    finishedAt: now,
    finish: { ...run.finish, minutes: minutes > TOO_LONG_MINUTES ? (run.plannedMinutes ?? TOO_LONG_MINUTES) : minutes }
  }
}

/** One step back: out of a set that was started by mistake, or back to the result of the set before. */
function undo(run: Run, now: number): Run {
  const { phase, results } = run
  const endedEarly = phase === 'finish' && results.length < run.sets.length
  if (phase === 'countdown' || phase === 'work' || phase === 'result' || endedEarly) return to(run, 'ready', now)
  if (!results.length) return run
  const last = results.at(-1)!
  const back = { ...run, results: results.slice(0, -1) }
  return last && currentSet(back)!.counted && !last.skipped ? { ...to(back, 'result', now), draft: last } : to(back, 'ready', now)
}

function resultOf(set: RunSet, fields: Partial<SetResult>): SetResult | null {
  if (!set.exerciseCode) return null
  const { blockIndex, exerciseCode, setNumber, foot, measure, reps, seconds } = set
  const target = isOutOf(measure) ? reps : null
  return { blockIndex, exerciseCode, setNumber, foot, measure, reps, seconds, tookSeconds: null, result: null, target, skipped: false, ...fields }
}

const skippedSet = (set: RunSet) => resultOf(set, { skipped: true })

// The log -----------------------------------------------------------------

/** How many headers and long balls some sets had. */
export function loadOf(sets: Pick<SetResult, 'exerciseCode' | 'reps' | 'skipped'>[], exercises: Map<string, Exercise>): Pick<SessionLog, 'headers' | 'longBalls'> {
  const inReps = (what: 'headersPerRep' | 'longBallsPerRep') =>
    sets.reduce((sum, s) => sum + (s.skipped ? 0 : (s.reps ?? 0) * (exercises.get(s.exerciseCode)?.limits[what] ?? 0)), 0)
  return { headers: inReps('headersPerRep'), longBalls: inReps('longBallsPerRep') }
}

export function toLog(run: Run, exercises: Map<string, Exercise>, savedOffline: boolean): SessionLog {
  const { finish: f } = run
  const finishedAt = run.finishedAt ?? run.since
  const sets = [...run.results, ...run.sets.slice(run.results.length).map(skippedSet)].filter((s) => s !== null)
  return {
    sessionCode: run.sessionCode,
    type: run.type,
    surface: run.surface,
    shortVersion: run.shortVersion,
    startedAt: new Date(run.startedAt).toISOString(),
    finishedAt: new Date(finishedAt).toISOString(),
    plannedMinutes: run.plannedMinutes,
    measuredMinutes: Math.round((finishedAt - run.startedAt) / 60_000),
    confirmedMinutes: f.minutes,
    sets,
    ...loadOf(sets, exercises),
    rpe: f.rpe,
    feeling: f.feeling,
    note: f.note.trim() || null,
    pains: f.pains.trim() || null,
    today: run.today ?? null,
    planTest: run.planTest ?? null,
    setup: run.setup ?? null,
    verdict: f.choice && { choice: f.choice, why: (f.choice !== 'keep' && f.why.trim()) || null },
    savedOffline
  }
}

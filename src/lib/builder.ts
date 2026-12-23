// The user's own sessions. Time, equipment, level and kind are worked out from the exercises, so they always agree with them.
import { t } from '../i18n'
import { visible, type Content, type Item } from './content'
import { placesOf, skillsOf } from './filters'
import type { Block, Dosage, Exercise, Foot, Session } from './model'
import type { Log } from './results'
import { loadOf, planFeet } from './run'
import { byCode } from './search'
import { suggest } from './suggest'

export type Place = 'wall' | 'turf'

/** A session that is being built. The first block is always the warm-up. */
export interface Draft {
  /** Set when one of the user's own sessions is being changed. */
  code: string | null
  name: string
  focus: string
  setup: string
  surface: Place
  blocks: Block[]
}

/** Up to this long it is a mini session, as in the library. */
const MINI_MINUTES = 20
const WARM_UP_MINUTES = 5

const EMPTY: Block = {
  group: null,
  label: '',
  minutes: 0,
  exerciseCode: null,
  note: null,
  why: null,
  dosage: null,
  setPlan: null,
  distance: null,
  score: null,
  scoreKind: null,
  moreBalls: null
}

const warmUp = (minutes: number): Block => ({ ...EMPTY, label: t.builder.warmUp, minutes })

export const emptyDraft = (surface: Place = 'turf'): Draft => ({
  code: null,
  name: '',
  focus: '',
  setup: '',
  surface,
  blocks: [warmUp(WARM_UP_MINUTES)]
})

/** One of the user's own sessions to change, or a copy of any session to make an own version of. */
export function draftFrom(session: Session, copy: boolean): Draft {
  const { code, name, focus, setup, surface, blocks } = session
  return { code: copy ? null : code, name: copy ? t.builder.copyOf(name) : name, focus, setup, surface, blocks }
}

// Time ----------------------------------------------------------------------

/** Setting up, fetching the ball and changing sides. Taken from how the library plans its sets on time. */
const TIMED_EXTRA = 1.3
const SECONDS_WITHOUT_DOSE = 60

export type Pace = (exerciseCode: string) => number

/** Seconds for one rep, from the sessions in the library that use the exercise, or exercises for the same skill. */
export function paceOf(content: Content): Pace {
  const paces = new Map<string, number[]>()
  const add = (key: string, pace: number) => paces.set(key, [...(paces.get(key) ?? []), pace])
  for (const session of content.session.values()) {
    if (session.own) continue
    for (const { exerciseCode, dosage, minutes } of session.blocks) {
      if (!exerciseCode || !dosage?.sets || !dosage.reps) continue
      const pace = (minutes * 60 - (dosage.restSeconds ?? 0) * (dosage.sets - 1)) / (dosage.sets * dosage.reps)
      if (pace <= 0) continue
      add(exerciseCode, pace)
      add(`skill/${content.exercise.get(exerciseCode)?.skills.primary}`, pace)
      add('all', pace)
    }
  }
  return (code) => middle(paces.get(code) ?? paces.get(`skill/${content.exercise.get(code)?.skills.primary}`) ?? paces.get('all') ?? [10])
}

export function minutesFor(dose: Dosage, pace: number): number {
  const sets = dose.sets ?? 1
  const rest = (dose.restSeconds ?? 0) * (sets - 1)
  const seconds =
    dose.reps !== null
      ? sets * dose.reps * pace + rest
      : dose.seconds !== null
        ? (sets * dose.seconds + rest) * TIMED_EXTRA
        : sets * SECONDS_WITHOUT_DOSE + rest
  return Math.max(1, Math.round(seconds / 60))
}

// Blocks --------------------------------------------------------------------

/** An exercise with the dose it has on its own. */
export function blockFor(exercise: Exercise, pace: Pace): Block {
  const sets = exercise.dosage.sets ?? 3
  const feet = planFeet(exercise, sets)
  return withDose({ ...EMPTY, label: exercise.name, exerciseCode: exercise.code, setPlan: feet.length ? feet : null, ...scoreOf(exercise) }, { ...exercise.dosage, sets }, pace)
}

export const scoreOf = ({ measure }: Exercise): Pick<Block, 'score' | 'scoreKind'> =>
  measure.kind === 'none' ? { score: null, scoreKind: null } : { score: t.measure[measure.kind], scoreKind: measure.kind }

/** Changes the dose. The feet, the reps for each foot and the time follow. */
export function withDose(block: Block, dose: Dosage, pace: Pace): Block {
  const sets = dose.sets ?? 1
  // More sets go on with the same feet in the same order.
  const setPlan = block.setPlan && Array.from({ length: sets }, (_, i) => block.setPlan![i % block.setPlan!.length])
  return { ...block, setPlan, dosage: { ...dose, perFoot: perFoot(setPlan, dose.reps) }, minutes: minutesFor(dose, pace(block.exerciseCode!)) }
}

export function withFoot(block: Block, set: number, foot: Foot): Block {
  const setPlan = block.setPlan!.map((old, i) => (i === set ? foot : old))
  return { ...block, setPlan, dosage: { ...block.dosage!, perFoot: perFoot(setPlan, block.dosage!.reps) } }
}

function perFoot(feet: Foot[] | null, reps: number | null): Dosage['perFoot'] {
  if (!feet || !reps) return null
  const count = (foot: 'left' | 'right') => feet.reduce((n, f) => n + (f === foot ? reps : f === 'both' ? reps / 2 : 0), 0)
  return { left: Math.round(count('left')), right: Math.round(count('right')) }
}

export function move<T>(list: T[], from: number, to: number): T[] {
  const next = [...list]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}

// The whole session ---------------------------------------------------------

const exercisesIn = (blocks: Block[], content: Content) => blocks.flatMap((b) => (b.exerciseCode ? (content.exercise.get(b.exerciseCode) ?? []) : []))

/** Exercises that can not be done at the place of the session. A session is only in one place. */
export const wrongPlace = (draft: Draft, content: Content) => exercisesIn(draft.blocks, content).filter((e) => !placesOf(e.surface).includes(draft.surface))

export function totalsOf({ blocks, surface }: Pick<Draft, 'blocks' | 'surface'>, content: Content) {
  const exercises = exercisesIn(blocks, content)
  const minutes = blocks.reduce((sum, b) => sum + b.minutes, 0)
  const most = (what: 'balls' | 'cones') => Math.max(0, ...exercises.map((e) => e.equipment[what]))
  const sets = blocks.flatMap((b) =>
    Array.from({ length: b.dosage?.sets ?? 0 }, () => ({ exerciseCode: b.exerciseCode!, reps: b.dosage!.reps, skipped: false }))
  )
  const type: Session['type'] = minutes <= MINI_MINUTES ? 'mini' : surface === 'wall' ? 'tunnel' : 'pitch'
  return {
    minutes,
    type,
    equipment: { balls: most('balls'), cones: most('cones'), wall: surface === 'wall' || exercises.some((e) => e.equipment.wall) },
    difficulty: Math.max(1, Math.round(exercises.reduce((sum, e) => sum + e.difficulty, 0) / (exercises.length || 1))) as Session['difficulty'],
    /** The skills it trains, the most common first. */
    skills: [...Map.groupBy(exercises.flatMap((e) => e.skills.primary ?? []), (s) => s)].sort((a, b) => b[1].length - a[1].length).map(([s]) => s),
    ...loadOf(sets, content.exercise)
  }
}

export function toSession(draft: Draft, code: string, content: Content): Session {
  const { minutes, type, equipment, difficulty, skills } = totalsOf(draft, content)
  const names = skills.map((s) => content.skill.get(s)?.name ?? s)
  return {
    code,
    name: draft.name.trim(),
    nameSv: '',
    theme: t.builder.theme,
    type,
    difficulty,
    focus: draft.focus.trim() || names.join(', '),
    situation: '',
    surface: draft.surface,
    foot: 'both_separate',
    minutes,
    equipment,
    setup: draft.setup.trim(),
    blocks: draft.blocks,
    shortVersion: null,
    videos: [],
    verifiedAt: null,
    status: 'own',
    source: 'own',
    reviewNotes: ''
  }
}

/** The next free code. Hidden and removed sessions keep theirs, so a code is never used twice. */
export function nextCode(content: Content): string {
  const used = [...content.session.keys()].map((code) => Number(/^OWN(\d+)$/.exec(code)?.[1] ?? 0))
  return `OWN${Math.max(0, ...used) + 1}`
}

// Building from skills ------------------------------------------------------

export const LENGTHS = [15, 25, 40] as const
const WARM_UP: Record<(typeof LENGTHS)[number], number> = { 15: 3, 25: 5, 40: 7 }
const FEWEST_SETS = 2

/**
 * A session of about the wanted length. The skills take turns, with the best rated exercises first.
 * Among equally good ones it takes the one that was not done for the longest time, so that it is not the same session every time.
 */
export function compose(content: Content, skills: string[], surface: Place, length: (typeof LENGTHS)[number], logs: Log[]): Draft {
  const pace = paceOf(content)
  const last = new Map<string, string>()
  for (const log of logs) {
    if (log.removed) continue
    for (const { exerciseCode, skipped } of log.sets) {
      if (!skipped && log.startedAt > (last.get(exerciseCode) ?? '')) last.set(exerciseCode, log.startedAt)
    }
  }
  const queues = skills.map((skill) =>
    suggest(content, [skill], surface)
      .exercises.filter((e) => e.type !== 'warmup')
      .sort((a, b) => {
        const main = (e: Exercise) => (e.skills.primary === skill || skill === 'left_foot' ? 0 : 1)
        return main(a) - main(b) || a.rating.localeCompare(b.rating) || (last.get(a.code) ?? '').localeCompare(last.get(b.code) ?? '') || byCode(a, b)
      })
  )
  const blocks = [warmUp(WARM_UP[length])]
  let left = length - WARM_UP[length]
  while (queues.some((q) => q.length)) {
    for (const queue of queues) {
      const exercise = queue.shift()
      if (!exercise || blocks.some((b) => b.exerciseCode === exercise.code)) continue
      const block = fitting(blockFor(exercise, pace), left, pace)
      if (!block) continue
      blocks.push(block)
      left -= block.minutes
    }
  }
  return { ...emptyDraft(surface), name: skills.map((s) => content.skill.get(s)?.name ?? s).join(', '), blocks }
}

/** The block with as many sets as there is time for, or null when not even a few sets fit. */
function fitting(block: Block, minutes: number, pace: Pace): Block | null {
  const most = block.dosage!.sets!
  for (let sets = most; sets >= Math.min(most, FEWEST_SETS); sets--) {
    const smaller = sets === most ? block : withDose(block, { ...block.dosage!, sets }, pace)
    if (smaller.minutes <= minutes) return smaller
  }
  return null
}

/** Exercises that can be added at a place. */
export const choicesAt = (content: Content, surface: Place): Item<Exercise>[] =>
  visible(content.exercise)
    .filter((e) => placesOf(e.surface).includes(surface))
    .sort((a, b) => a.rating.localeCompare(b.rating) || byCode(a, b))

export const trainsNames = (e: Exercise, content: Content) => skillsOf(e).map((s) => content.skill.get(s)?.name ?? s).join(', ')

function middle(numbers: number[]): number {
  const sorted = numbers.toSorted((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}

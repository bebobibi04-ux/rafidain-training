import { t } from '../i18n'
import type { Content, Item } from './content'
import type { Exercise, Plan, Session } from './model'

export interface Filter<T> {
  key: string
  options: string[]
  label(option: string): string
  /** What this item counts as. It matches when any of these is chosen. */
  of(item: T): string[]
}

/** The chosen options of every filter. */
export type Chosen = Record<string, string[]>

/** Several choices in one filter mean OR. Different filters mean AND. */
export function passes<T>(item: T, filters: Filter<T>[], chosen: Chosen): boolean {
  return filters.every((filter) => {
    const wanted = chosen[filter.key]
    return !wanted?.length || filter.of(item).some((value) => wanted.includes(value))
  })
}

const LEVELS = ['1', '2', '3']
const level = (name: string) => t.level[Number(name) as 1 | 2 | 3]

/** left_foot is never set on an exercise. It is counted from the foot. */
export function skillsOf(exercise: Exercise): string[] {
  const { primary, secondary } = exercise.skills
  return [...(primary ? [primary] : []), ...secondary, ...(exercise.foot === 'left_only' ? ['left_foot'] : [])]
}

export const placesOf = (surface: Exercise['surface']): ('wall' | 'turf')[] => (surface === 'both' ? ['wall', 'turf'] : [surface])

export function exerciseFilters(content: Content): Filter<Item<Exercise>>[] {
  return [
    {
      key: 'skill',
      options: trainable(content),
      label: (code) => content.skill.get(code)!.name,
      of: skillsOf
    },
    { key: 'place', options: ['turf', 'wall'], label: (v) => t.place[v as 'turf'], of: (e) => placesOf(e.surface) },
    { key: 'rating', options: ['A', 'B', 'C'], label: (v) => v, of: (e) => [e.rating] },
    { key: 'level', options: LEVELS, label: level, of: (e) => [String(e.difficulty)] },
    {
      key: 'foot',
      options: ['both_separate', 'left_only', 'any', 'none'],
      label: (v) => t.foot[v as Exercise['foot']],
      of: (e) => [e.foot]
    },
    {
      key: 'type',
      options: ['technique', 'warmup'],
      label: (v) => t.exerciseType[v as 'technique'],
      of: (e) => [e.type]
    },
    {
      key: 'verified',
      options: ['yes', 'no'],
      label: (v) => t.verified[v as 'yes'],
      of: (e) => [e.verifiedAt ? 'yes' : 'no']
    }
  ]
}

/** The skills that exercises can train. */
export const trainable = (content: Content) =>
  [...content.skill.values()].filter((s) => s.group !== 'learn' && !s.removed).map((s) => s.code)

const themes = (content: Content) => [...new Set([...content.session.values()].map((s) => s.theme))]

export function sessionFilters(content: Content): Filter<Item<Session>>[] {
  return [
    { key: 'level', options: LEVELS, label: level, of: (s) => [String(s.difficulty)] },
    { key: 'theme', options: themes(content), label: (v) => v, of: (s) => [s.theme] },
    {
      key: 'length',
      options: ['short', 'middle', 'long'],
      label: (v) => t.sessionLength[v as 'short'],
      of: (s) => [s.minutes <= 20 ? 'short' : s.minutes <= 35 ? 'middle' : 'long']
    },
    { key: 'place', options: ['turf', 'wall'], label: (v) => t.place[v as 'turf'], of: (s) => [s.surface] }
  ]
}

const mustSessions = (plan: Plan, content: Content) =>
  plan.weeks.flatMap((w) => w.must).flatMap((code) => content.session.get(code) ?? [])

/** A plan is done where its must sessions are done: all on the pitch, all in the tunnel, or some of each. */
export function placeOfPlan(plan: Plan, content: Content): 'turf' | 'wall' | 'mixed' {
  const places = new Set(mustSessions(plan, content).map((s) => s.surface))
  return places.size === 1 ? [...places][0] : 'mixed'
}

export function planFilters(content: Content): Filter<Item<Plan>>[] {
  return [
    { key: 'level', options: LEVELS, label: level, of: (p) => [String(p.difficulty)] },
    {
      key: 'theme',
      options: themes(content).filter((theme) => theme !== 'Test'),
      label: (v) => v,
      of: (p) => mustSessions(p, content).map((s) => s.theme)
    },
    {
      key: 'length',
      options: [...new Set([...content.plan.values()].map((p) => p.lengthWeeks))].sort((a, b) => a - b).map(String),
      label: (v) => t.weeks(Number(v)),
      of: (p) => [String(p.lengthWeeks)]
    },
    {
      key: 'place',
      options: ['turf', 'wall', 'mixed'],
      label: (v) => t.place[v as 'turf'],
      of: (p) => [placeOfPlan(p, content)]
    }
  ]
}

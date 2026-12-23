import { visible, type Content, type Item } from './content'
import { placesOf, skillsOf } from './filters'
import type { Exercise, Session } from './model'
import { byCode } from './search'

const MOST_SESSIONS = 6
/** Low on purpose: sessions with headers mix in other things, to keep the number of headers down. */
const ENOUGH = 0.15

/** The best exercises (A, then B) and the sessions that spend the most time on the chosen skills. */
export function suggest(content: Content, skills: string[], place: 'wall' | 'turf') {
  if (!skills.length) return { exercises: [], sessions: [] }

  const primaryFirst = (e: Exercise) => (e.skills.primary && skills.includes(e.skills.primary) ? 0 : 1)
  const exercises = visible(content.exercise)
    .filter((e) => e.rating !== 'C' && placesOf(e.surface).includes(place) && skillsOf(e).some((s) => skills.includes(s)))
    .sort((a, b) => a.rating.localeCompare(b.rating) || primaryFirst(a) - primaryFirst(b) || byCode(a, b))

  const sessions = visible(content.session)
    .filter((s) => s.surface === place && s.type !== 'benchmark')
    .map((session) => ({ session, share: shareOf(session, skills, content) }))
    .filter(({ share }) => share >= ENOUGH)
    .sort((a, b) => b.share - a.share || byCode(a.session, b.session))
    .slice(0, MOST_SESSIONS)

  return { exercises, sessions }
}

/** How much of the time after the warm-up trains the skills. A secondary skill counts half. */
export function shareOf(session: Session, skills: string[], content: Content): number {
  let total = 0
  let onSkill = 0
  for (const block of session.blocks) {
    if (!block.exerciseCode) continue
    total += block.minutes
    const exercise: Item<Exercise> | undefined = content.exercise.get(block.exerciseCode)
    if (!exercise) continue
    const left = block.setPlan ? block.setPlan.filter((foot) => foot === 'left').length / block.setPlan.length : 0
    const weight = Math.max(
      ...skills.map((skill) =>
        skill === 'left_foot'
          ? left
          : exercise.skills.primary === skill
            ? 1
            : exercise.skills.secondary.includes(skill)
              ? 0.5
              : 0
      )
    )
    onSkill += block.minutes * weight
  }
  return total ? onSkill / total : 0
}

import { t } from '../i18n'
import type { Content } from './content'
import type { Dosage, Exercise, Foot } from './model'

/** 3 sets of 10 reps, 45 s rest, 20 left and 10 right in total */
export function describeDose(dose: Dosage): string {
  const what = dose.reps !== null ? t.dose.reps(dose.reps) : dose.seconds !== null ? t.dose.seconds(dose.seconds) : null
  const sets = dose.sets !== null ? t.dose.sets(dose.sets) : null
  const work = sets && what ? t.dose.each(sets, what) : (sets ?? what)
  const parts = [
    work,
    // There is no rest after the last set.
    dose.restSeconds && dose.sets !== 1 ? t.dose.rest(dose.restSeconds) : null,
    dose.perFoot ? t.dose.perFoot(dose.perFoot.left, dose.perFoot.right) : null
  ].filter(Boolean)
  return parts.join(', ') || t.dose.none
}

export function describeMeasure({ kind, target }: Exercise['measure']): string {
  const what = t.measure[kind]
  if (!target) return what
  const targets = (['left', 'right', 'total'] as const).flatMap((side) => {
    const n = (target as Partial<Record<typeof side, number>>)[side]
    return n ? [t.measure.target[side](n)] : []
  })
  return targets.length ? t.measure.outOf(what, targets.join(', ')) : what
}

export function describeEquipment(e: { balls: number; cones: number; wall: boolean }): string {
  const parts = [
    e.balls ? t.equipment.balls(e.balls) : null,
    e.cones ? t.equipment.cones(e.cones) : null,
    e.wall ? t.equipment.wall : null
  ].filter(Boolean)
  return parts.join(', ') || t.equipment.nothing
}

export function describeSkills(exercise: Exercise, content: Content): string {
  const name = (code: string) => content.skill.get(code)?.name ?? code
  const { primary, secondary } = exercise.skills
  const first = primary ? name(primary) : t.exercise.finishing
  return secondary.length ? `${first}, ${t.exercise.also(secondary.map(name).join(', ').toLowerCase())}` : first
}

export const describeFeet = (feet: Foot[]) => t.setPlan(feet.map((foot) => t.setFoot[foot]).join(', '))

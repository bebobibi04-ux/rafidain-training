import { t } from '../i18n'
import type { Content } from './content'
import type { Exercise, Plan, Session } from './model'
import { searchable, type Searchable } from './search'

/** The text that is searched for every exercise, session and plan. */
export function buildIndex(content: Content): Map<string, Searchable> {
  const index = new Map<string, Searchable>()
  const skill = (code: string | null) => (code ? content.skill.get(code)?.name : null)
  const exerciseText = (e: Exercise) => [
    e.code,
    e.name,
    e.type,
    t.place[e.surface],
    e.situation,
    ...e.steps,
    ...e.coachingPoints,
    ...e.commonMistakes,
    e.easier,
    e.harder,
    ...e.tags,
    skill(e.skills.primary),
    ...e.skills.secondary.map(skill)
  ]
  const sessionText = (s: Session) => [
    s.code,
    s.name,
    s.nameSv,
    s.theme,
    t.place[s.surface],
    s.focus,
    s.situation,
    ...s.blocks.flatMap((b) => [b.label, b.exerciseCode, b.why])
  ]
  const planText = (p: Plan) => [
    p.code,
    p.name,
    p.nameSv,
    p.goal,
    p.measurableGoal,
    ...p.weeks.flatMap((w) => [w.focus, w.change, ...w.must.map((code) => content.session.get(code)?.theme)])
  ]
  for (const e of content.exercise.values()) index.set(`exercise/${e.code}`, searchable(exerciseText(e)))
  for (const s of content.session.values()) index.set(`session/${s.code}`, searchable(sessionText(s)))
  for (const p of content.plan.values()) index.set(`plan/${p.code}`, searchable(planText(p)))
  return index
}

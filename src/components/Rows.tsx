import type { ReactNode } from 'react'
import { t } from '../i18n'
import type { Content, Item } from '../lib/content'
import { placeOfPlan } from '../lib/filters'
import type { Exercise, Plan, Session } from '../lib/model'

function Row({ to, code, name, line, facts }: { to: string; code: string; name: string; line: string; facts: ReactNode }) {
  return (
    <li>
      <a className="row" href={`#library/${to}/${code}`}>
        <span className="code">{code}</span>
        <span className="row-text">
          <strong>{name}</strong>
          <span>{line}</span>
          <small>{facts}</small>
        </span>
      </a>
    </li>
  )
}

const join = (parts: (string | false | null)[]) => parts.filter(Boolean).join('  ·  ')

export function ExerciseRow({ exercise: e }: { exercise: Item<Exercise> }) {
  return (
    <Row
      to="exercise"
      code={e.code}
      name={e.name}
      line={e.situation}
      facts={join([
        t.exercise.rating[e.rating],
        t.place[e.surface],
        e.surface !== 'wall' && e.equipment.wall && t.needsWall,
        t.level[e.difficulty],
        e.verifiedAt && t.verified.yes
      ])}
    />
  )
}

export function SessionRow({ session: s, extra }: { session: Item<Session>; extra?: string | null }) {
  return (
    <Row
      to="session"
      code={s.code}
      name={s.name}
      line={s.focus}
      facts={join([
        t.minutes(s.minutes),
        t.place[s.surface],
        s.surface === 'turf' && s.equipment.wall && t.needsWall,
        t.level[s.difficulty],
        extra ?? null
      ])}
    />
  )
}

export function PlanRow({ plan: p, content }: { plan: Item<Plan>; content: Content }) {
  return (
    <Row
      to="plan"
      code={p.code}
      name={p.name}
      line={p.goal}
      facts={join([t.weeks(p.lengthWeeks), t.place[placeOfPlan(p, content)], t.level[p.difficulty]])}
    />
  )
}

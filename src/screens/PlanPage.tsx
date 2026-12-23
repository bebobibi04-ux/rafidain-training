import { Fragment } from 'react'
import { BackButton } from '../components/BackButton'
import { SessionRow } from '../components/Rows'
import { t } from '../i18n'
import type { Content, Item } from '../lib/content'
import { placeOfPlan } from '../lib/filters'
import type { Plan } from '../lib/model'
import { similar } from '../lib/suggest'
import { Fact } from './ExercisePage'
import { Draft } from './SessionPage'

export function PlanPage({ plan: p, content }: { plan: Item<Plan>; content: Content }) {
  const text = t.plan
  return (
    <article>
      <BackButton />
      <p className="code">{p.code}</p>
      <h1>{p.name}</h1>
      <p>{p.goal}</p>
      <p className="muted">{[t.weeks(p.lengthWeeks), t.place[placeOfPlan(p, content)], t.level[p.difficulty]].join('  ·  ')}</p>
      <dl className="facts">
        <Fact name={text.measurable}>{p.measurableGoal}</Fact>
        <Fact name={text.test}>
          {p.test.metric}, {p.test.when.join(', ')}. {p.test.protocol}
        </Fact>
        <Fact name={text.rule}>{p.progressionRule}</Fact>
        {p.missing && <Fact name={text.missing}>{p.missing}</Fact>}
      </dl>
      {p.weeks.map((w) => (
        <section key={w.week}>
          <h2 className="theme">
            {text.week(w.week)}: {w.focus}
          </h2>
          <p className="muted">{w.change}</p>
          <Sessions title={text.must} codes={w.must} content={content} />
          <Sessions title={text.bonus} codes={w.bonus} content={content} />
        </section>
      ))}
      <Draft notes={p.reviewNotes} />
    </article>
  )
}

function Sessions({ title, codes, content }: { title: string; codes: string[]; content: Content }) {
  return (
    <>
      <h3>{title}</h3>
      <ul className="rows">
        {codes.map((code, i) => {
          const session = content.session.get(code)
          if (!session) return null
          if (!session.hidden) return <SessionRow key={`${code}${i}`} session={session} />
          const others = similar(session, content)
          return (
            <Fragment key={`${code}${i}`}>
              <li className="muted gap">{(others.length ? t.plan.hidden : t.plan.noSimilar)(session.name)}</li>
              {others.map((s) => (
                <SessionRow key={s.code} session={s} />
              ))}
            </Fragment>
          )
        })}
      </ul>
    </>
  )
}

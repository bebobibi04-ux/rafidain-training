import { useMemo } from 'react'
import { BackButton } from '../components/BackButton'
import { Chips } from '../components/Chips'
import { ExerciseRow, SessionRow } from '../components/Rows'
import { t } from '../i18n'
import { LENGTHS } from '../lib/builder'
import type { Content } from '../lib/content'
import { trainable } from '../lib/filters'
import { suggest } from '../lib/suggest'

export interface SuggestView {
  skills: string[]
  place: 'wall' | 'turf'
}

export const startSuggest: SuggestView = { skills: [], place: 'turf' }

interface Props {
  content: Content
  view: SuggestView
  onView(view: SuggestView): void
  onBuild(length: (typeof LENGTHS)[number]): void
}

export function Suggest({ content, view, onView, onBuild }: Props) {
  const { exercises, sessions } = useMemo(() => suggest(content, view.skills, view.place), [content, view])
  return (
    <>
      <BackButton />
      <h1>{t.suggest.title}</h1>
      <Chips
        title={t.suggest.where}
        single
        options={['turf', 'wall']}
        label={(v) => t.place[v as 'turf']}
        chosen={[view.place]}
        onChange={([place]) => onView({ ...view, place: place as SuggestView['place'] })}
      />
      <Chips
        title={t.suggest.pick}
        options={trainable(content)}
        label={(code) => content.skill.get(code)!.name}
        chosen={view.skills}
        onChange={(skills) => onView({ ...view, skills })}
      />
      {view.skills.length > 0 && (
        <>
          <h2 className="theme">{t.suggest.build}</h2>
          <p className="muted">{t.suggest.buildHint}</p>
          <div className="choices three">
            {LENGTHS.map((length) => (
              <button key={length} disabled={!exercises.length} onClick={() => onBuild(length)}>
                {t.minutes(length)}
              </button>
            ))}
          </div>
          <h2 className="theme">{t.suggest.sessions}</h2>
          {!sessions.length && <p className="muted">{t.suggest.noSessions}</p>}
          <ul className="rows">
            {sessions.map(({ session, share }) => (
              <SessionRow key={session.code} session={session} extra={t.suggest.share(Math.round(share * 100))} />
            ))}
          </ul>
          <h2 className="theme">{t.suggest.exercises}</h2>
          {!exercises.length && <p className="muted">{t.suggest.noExercises}</p>}
          <ul className="rows">
            {exercises.map((e) => (
              <ExerciseRow key={e.code} exercise={e} />
            ))}
          </ul>
        </>
      )}
    </>
  )
}

import { useDeferredValue, useMemo, useState } from 'react'
import { Chips } from '../components/Chips'
import { ExerciseRow, PlanRow, SessionRow } from '../components/Rows'
import { t } from '../i18n'
import { visible, type Content, type Item } from '../lib/content'
import { exerciseFilters, passes, planFilters, sessionFilters, type Chosen, type Filter } from '../lib/filters'
import { buildIndex } from '../lib/libraryIndex'
import type { Exercise, Plan, Session } from '../lib/model'
import { buildSearch, byCode, plain } from '../lib/search'

const ownFirst = (a: Session, b: Session) => Number(b.source === 'own') - Number(a.source === 'own') || byCode(a, b)

export type LibraryTab = 'exercise' | 'session' | 'plan'

/** Kept outside the page, so that a search is still there after an exercise has been opened. */
export interface LibraryView {
  tab: LibraryTab
  query: string
  chosen: Record<LibraryTab, Chosen>
}

export const startView: LibraryView = { tab: 'exercise', query: '', chosen: { exercise: {}, session: {}, plan: {} } }

interface Props {
  content: Content
  view: LibraryView
  onView(view: LibraryView): void
}

export function Library({ content, view, onView }: Props) {
  const [open, setOpen] = useState(false)
  const { tab, query } = view
  const chosen = view.chosen[tab]
  const setChosen = (next: Chosen) => onView({ ...view, chosen: { ...view.chosen, [tab]: next } })

  const index = useMemo(() => buildIndex(content), [content])
  const filters = useMemo(
    () => ({ exercise: exerciseFilters(content), session: sessionFilters(content), plan: planFilters(content) }),
    [content]
  )
  const slowQuery = useDeferredValue(query)
  const found = useMemo(() => {
    const matches = buildSearch(slowQuery)
    const typed = plain(slowQuery)
    function find<T extends { code: string }>(items: Map<string, Item<T>>, own: Filter<Item<T>>[], sort: (a: T, b: T) => number) {
      const exact = (item: T) => (plain(item.code) === typed ? 0 : 1)
      return visible(items)
        .filter((item) => passes(item, own, chosen) && matches(index.get(`${tab}/${item.code}`)!))
        .sort((a, b) => exact(a) - exact(b) || sort(a, b))
    }
    return {
      exercise: tab === 'exercise' ? find<Exercise>(content.exercise, filters.exercise, (a, b) => a.rating.localeCompare(b.rating) || byCode(a, b)) : [],
      session: tab === 'session' ? find<Session>(content.session, filters.session, ownFirst) : [],
      plan: tab === 'plan' ? find<Plan>(content.plan, filters.plan, (a, b) => a.lengthWeeks - b.lengthWeeks || byCode(a, b)) : []
    }
  }, [tab, slowQuery, chosen, content, filters, index])

  const count = found[tab].length
  const used = Object.values(chosen).filter((options) => options.length).length

  return (
    <>
      <h1>{t.tabs.library}</h1>
      <div className="segments" role="tablist">
        {(['exercise', 'session', 'plan'] as const).map((name) => (
          <button key={name} role="tab" aria-selected={name === tab} onClick={() => onView({ ...view, tab: name })}>
            {t.library.tabs[name]}
          </button>
        ))}
      </div>
      <input
        className="search"
        type="search"
        enterKeyHint="search"
        placeholder={t.library.search}
        aria-label={t.library.search}
        value={query}
        onChange={(e) => onView({ ...view, query: e.target.value })}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
      <div className="tools">
        <button aria-expanded={open} onClick={() => setOpen(!open)}>
          {t.library.filters(used)}
        </button>
        <a className="button" href="#library/suggest">
          {t.suggest.open}
        </a>
      </div>
      {open && (
        <div className="panel">
          {(filters[tab] as Filter<never>[]).map((filter) => (
            <Chips
              key={filter.key}
              title={t.library.filter[filter.key]}
              options={filter.options}
              label={filter.label}
              chosen={chosen[filter.key] ?? []}
              onChange={(options) => setChosen({ ...chosen, [filter.key]: options })}
            />
          ))}
        </div>
      )}
      <div className="found">
        <span role="status">{t.library.found[tab](count)}</span>
        {(used > 0 || query) && (
          <button className="quiet" onClick={() => onView({ ...view, query: '', chosen: { ...view.chosen, [tab]: {} } })}>
            {t.library.reset}
          </button>
        )}
      </div>
      {!count && <p className="muted">{t.library.nothing}</p>}
      {tab === 'exercise' && (
        <ul className="rows">
          {found.exercise.map((e) => (
            <ExerciseRow key={e.code} exercise={e} />
          ))}
        </ul>
      )}
      {tab === 'session' && (
        <a className="button" href="#library/build/new">
          {t.builder.title}
        </a>
      )}
      {tab === 'session' && <ByTheme sessions={found.session} />}
      {tab === 'session' && <HiddenSessions content={content} />}
      {tab === 'plan' && (
        <ul className="rows">
          {found.plan.map((p) => (
            <PlanRow key={p.code} plan={p} content={content} />
          ))}
        </ul>
      )}
    </>
  )
}

function HiddenSessions({ content }: { content: Content }) {
  const hidden = [...content.session.values()].filter((s) => s.hidden && !s.removed)
  if (!hidden.length) return null
  return (
    <details>
      <summary>{t.session.hiddenList(hidden.length)}</summary>
      <ul className="rows">
        {hidden.map((s) => (
          <SessionRow key={s.code} session={s} />
        ))}
      </ul>
    </details>
  )
}

function ByTheme({ sessions }: { sessions: Item<Session>[] }) {
  return [...Map.groupBy(sessions, (s) => s.theme)].map(([theme, group]) => (
    <section key={theme}>
      <h2 className="theme">{theme}</h2>
      <ul className="rows">
        {group.map((s) => (
          <SessionRow key={s.code} session={s} />
        ))}
      </ul>
    </section>
  ))
}

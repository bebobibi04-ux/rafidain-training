import { db, saveRow, type Row } from './db'
import type { Exercise, OwnChange, Plan, Session, Skill } from './model'

/** Something from the library or made by the user, with the user's own changes on top. */
export type Item<T> = T & {
  hidden: OwnChange['hidden'] | null
  /** Gone from the library. Not shown in lists, but old logs can still look it up. */
  removed: boolean
  /** The user has chosen other distances than the library, in the benchmark. */
  moved?: boolean
  /** Made by the user in this app. */
  own: boolean
}

export interface Content {
  skill: Map<string, Item<Skill>>
  exercise: Map<string, Item<Exercise>>
  session: Map<string, Item<Session>>
  plan: Map<string, Item<Plan>>
}

export function buildContent(rows: Row[]): Content {
  const content: Content = { skill: new Map(), exercise: new Map(), session: new Map(), plan: new Map() }
  const changes = new Map<string, OwnChange>()
  for (const row of rows) {
    if (row.kind === 'own_change' && !row.removed) changes.set(row.id, row.data as OwnChange)
  }
  for (const row of rows) {
    if (!(row.kind in content)) continue
    const data = row.data as { code: string }
    const change = changes.get(changeId(row.kind, data.code))
    const list = content[row.kind as keyof Content] as Map<string, unknown>
    list.set(data.code, { ...data, ...change?.fields, code: data.code, hidden: change?.hidden ?? null, removed: row.removed, own: row.id.startsWith(OWN) })
    const session = row.kind === 'session' && change?.distances && content.session.get(data.code)
    if (session) {
      session.moved = true
      session.blocks = session.blocks.map((b, i) => ({ ...b, distance: change.distances![i] ?? b.distance }))
    }
  }
  return content
}

const OWN = 'own/'

/** The user's own sessions lie beside the library, so a new library never touches them. */
export const saveOwnSession = (session: Session) => saveRow(`${OWN}session/${session.code}`, 'session', session)

export const changeId = (kind: string, code: string) => `change/${kind}/${code}`

export function visible<T>(items: Map<string, Item<T>>): Item<T>[] {
  return [...items.values()].filter((item) => !item.hidden && !item.removed)
}

type Changeable = 'exercise' | 'session' | 'plan'

async function change(kind: Changeable, code: string, edit: (old: OwnChange) => OwnChange) {
  const id = changeId(kind, code)
  const old = (await (await db()).get('rows', id))?.data as OwnChange | undefined
  await saveRow(id, 'own_change', edit(old ?? {}))
}

/** Changes some fields on top of the library. The library itself is never touched. */
export const changeOwn = (kind: Changeable, code: string, fields: Record<string, unknown>) =>
  change(kind, code, (old) => ({ ...old, fields: { ...old.fields, ...fields } }))

export const changeDistances = (code: string, distances: Record<string, string>) =>
  change('session', code, (old) => ({ ...old, distances: { ...old.distances, ...distances } }))

/** Hidden things leave the lists and suggestions. They are never deleted. */
export const hide = (kind: Changeable, code: string, why: string | null) =>
  change(kind, code, (old) => ({ ...old, hidden: { at: new Date().toISOString(), why } }))

export const show = (kind: Changeable, code: string) => change(kind, code, ({ hidden: _, ...old }) => old)

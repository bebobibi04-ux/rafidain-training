import libraryUrl from '../../data/library.json?url'
import about from '../../data/skills.json'
import { db, getMeta, same, setMeta, type Row } from './db'
import type { Exercise, Plan, Session, Skill, SkillInfo } from './model'

export interface LibraryFile {
  format: string
  skillModel: { main: string[]; support: string[]; learn: string[] }
  exercises: Exercise[]
  sessionTemplates: Session[]
  planTemplates: Plan[]
}

const IMPORTED = 'libraryImported'

/** Reads the library that came with this version of the app, once per version. */
export async function importShippedLibrary() {
  if ((await getMeta(IMPORTED)) === __BUILT_AT__) return
  const response = await fetch(libraryUrl)
  if (!response.ok) throw new Error(`library.json: ${response.status}`)
  await importLibrary(await response.json(), __BUILT_AT__)
  await setMeta(IMPORTED, __BUILT_AT__)
}

/**
 * Brings the library rows up to date. Exercises, sessions and plans are recognised by their code.
 * Only rows whose id starts with library/ are ever written, so logs, own changes and hidden sessions
 * can not be affected. `date` is when this library was published: an older app never undoes a newer library.
 */
export async function importLibrary(file: LibraryFile, date: string) {
  const items = libraryItems(file)
  const tx = (await db()).transaction('rows', 'readwrite')
  const old = new Map((await tx.store.getAll(LIBRARY_ROWS())).map((row) => [row.id, row]))
  const write = (row: Omit<Row, 'changedAt' | 'waiting'>) => tx.store.put({ ...row, changedAt: date, waiting: 1 })

  for (const { id, kind, data } of items) {
    const row = old.get(id)
    old.delete(id)
    if (row && (row.changedAt >= date || (!row.removed && same(row.data, data)))) continue
    await write({ id, kind, data, removed: false })
  }
  // No longer in the library. It is kept, so that old logs still know what it was.
  for (const { id, kind, data, removed, changedAt } of old.values()) {
    if (!removed && changedAt < date) await write({ id, kind, data, removed: true })
  }
  await tx.done
}

const LIBRARY_ROWS = () => IDBKeyRange.bound('library/', 'library/\uffff')

export function libraryItems(file: LibraryFile): Pick<Row, 'id' | 'kind' | 'data'>[] {
  if (file.format !== 'rafidain-library') throw new Error('This is not a library file')
  const skills = (['main', 'support', 'learn'] as const).flatMap((group) =>
    file.skillModel[group].map((code): Skill => ({ code, name: readable(code), group, ...(about as Partial<Record<string, SkillInfo>>)[code] }))
  )
  const rows = (kind: string, list: { code: string }[]) =>
    list.map((data) => ({ id: `library/${kind}/${data.code}`, kind, data }))
  return [
    ...rows('skill', skills),
    ...rows('exercise', file.exercises),
    ...rows('session', file.sessionTemplates),
    ...rows('plan', file.planTemplates)
  ]
}

/** long_balls becomes Long balls. */
function readable(code: string): string {
  const words = code.replaceAll('_', ' ')
  return words[0].toUpperCase() + words.slice(1)
}

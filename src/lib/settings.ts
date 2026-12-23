import { db, saveRow, type Row } from './db'
import type { Settings } from './model'

const ID = 'settings'

export const settingsOf = (rows: Row[]) => (rows.find((r) => r.id === ID)?.data ?? {}) as Settings

export async function changeSettings(edit: (old: Settings) => Settings) {
  const old = (await (await db()).get('rows', ID))?.data as Settings | undefined
  await saveRow(ID, 'settings', edit(old ?? {}))
}

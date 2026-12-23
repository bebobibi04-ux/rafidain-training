import type { Remote, RemoteRow } from '../src/lib/sync'

/** Behaves like the table in Supabase: one row per id, and an older change never wins. */
export class FakeServer implements Remote {
  rows = new Map<string, RemoteRow>()
  offline = false
  loseAnswer = false
  sent = 0
  read = 0
  clock = Date.parse('2026-12-23T10:00:00Z')

  async push(rows: Omit<RemoteRow, 'synced_at'>[]) {
    if (this.offline) throw new Error('Failed to fetch')
    this.sent += rows.length
    for (const row of rows) {
      const old = this.rows.get(row.id)
      if (old && row.changed_at <= old.changed_at) continue
      this.rows.set(row.id, { ...row, synced_at: new Date((this.clock += 10)).toISOString() })
    }
    if (this.loseAnswer) throw new Error('Failed to fetch')
  }

  async pull(since: string | null, from: number, limit: number) {
    if (this.offline) throw new Error('Failed to fetch')
    const rows = [...this.rows.values()]
      .filter((r) => !since || r.synced_at >= since)
      .sort((a, b) => a.synced_at.localeCompare(b.synced_at))
      .slice(from, from + limit)
    this.read += rows.length
    return rows
  }

  async saveFromOtherDevice(id: string, data: unknown, changed_at: string, kind = 'settings') {
    await this.push([{ id, kind, data, removed: false, changed_at }])
  }
}

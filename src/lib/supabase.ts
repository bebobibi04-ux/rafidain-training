import { createClient } from '@supabase/supabase-js'
import config from '../config.json'
import type { Remote, RemoteRow } from './sync'

/** Null until the project address and publishable key are filled in in config.json. */
export const supabase =
  config.supabaseUrl && config.supabasePublishableKey
    ? createClient(config.supabaseUrl, config.supabasePublishableKey, { auth: { detectSessionInUrl: false } })
    : null

export const remote: Remote = {
  async push(rows) {
    const { error } = await supabase!.from('test_logs').upsert(rows, { onConflict: 'id' })
    if (error) throw error
  },
  async pull(since, from, limit) {
    let query = supabase!.from('test_logs').select('id, data, changed_at, synced_at')
    if (since) query = query.gte('synced_at', since)
    const { data, error } = await query.order('synced_at').order('id').range(from, from + limit - 1)
    if (error) throw error
    return data as RemoteRow[]
  }
}

export async function countInDatabase(): Promise<number | null> {
  const { count, error } = await supabase!.from('test_logs').select('id', { count: 'exact', head: true })
  return error ? null : count
}

import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, expect, test } from 'vitest'

const ME = '00000000-0000-4000-8000-000000000001'
const OTHER = '00000000-0000-4000-8000-000000000002'
const LOG = '10000000-0000-4000-8000-000000000001'

let pg: PGlite

// The parts of Supabase that the script relies on, in a real Postgres.
beforeAll(async () => {
  pg = await PGlite.create()
  await pg.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    grant usage on schema auth to authenticated, anon;
    insert into auth.users values ('${ME}'), ('${OTHER}');
    create publication supabase_realtime;
  `)
  const script = readFileSync('supabase/001_step1.sql', 'utf8')
  await pg.exec(script)
  await pg.exec(script)
})

async function as<T>(role: string, uid: string, sql: string) {
  await pg.exec(`set role ${role}; set test.uid = '${uid}'`)
  try {
    return (await pg.query<T>(sql)).rows
  } finally {
    await pg.exec('reset role; reset test.uid')
  }
}

const save = (device: string, at: string) => `
  insert into public.test_logs (id, data, changed_at) values ('${LOG}', '{"device":"${device}"}', '${at}')
  on conflict (id) do update set data = excluded.data, changed_at = excluded.changed_at`
const read = `select data->>'device' as device from public.test_logs`

test('every table has row level security', async () => {
  const { rows } = await pg.query(`select relname from pg_class c join pg_namespace n on n.oid = relnamespace
    where nspname = 'public' and relkind = 'r' and not relrowsecurity`)
  expect(rows).toEqual([])
})

test('one row per id, and the latest change wins', async () => {
  await as('authenticated', ME, save('first', '2026-12-23T10:00:00Z'))
  await as('authenticated', ME, save('first', '2026-12-23T10:00:00Z'))
  await as('authenticated', ME, save('older', '2026-12-23T09:00:00Z'))
  expect(await as('authenticated', ME, read)).toEqual([{ device: 'first' }])
  await as('authenticated', ME, save('newer', '2026-12-23T11:00:00Z'))
  expect(await as('authenticated', ME, read)).toEqual([{ device: 'newer' }])
})

test('nobody else can read or change the logs', async () => {
  expect(await as('authenticated', OTHER, read)).toEqual([])
  await expect(as('authenticated', OTHER, save('stolen', '2027-01-01T00:00:00Z'))).rejects.toThrow()
  await expect(as('anon', '', read)).rejects.toThrow(/permission denied/)
  await expect(as('authenticated', ME, 'delete from public.test_logs')).rejects.toThrow(/permission denied/)
  await expect(as('authenticated', ME, 'select * from public.heartbeat')).rejects.toThrow(/permission denied/)
  expect(await as('authenticated', ME, read)).toEqual([{ device: 'newer' }])
})

test('the scheduled job can ping and read the devices', async () => {
  await as('service_role', '', `insert into public.heartbeat values (1, now()) on conflict (id) do update set at = excluded.at`)
  await as('authenticated', ME, `insert into public.push_subscriptions (endpoint, subscription, device) values ('https://x', '{}', 'Phone')`)
  expect(await as('service_role', '', 'select endpoint from public.push_subscriptions')).toEqual([{ endpoint: 'https://x' }])
  expect(await as('authenticated', OTHER, 'select endpoint from public.push_subscriptions')).toEqual([])
})

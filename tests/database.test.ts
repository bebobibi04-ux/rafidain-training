import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, expect, test } from 'vitest'

const ME = '00000000-0000-4000-8000-000000000001'
const OTHER = '00000000-0000-4000-8000-000000000002'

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
  // Twice, because running a script again must be safe.
  for (const file of ['001_step1.sql', '001_step1.sql', '002_step2.sql', '002_step2.sql']) {
    await pg.exec(readFileSync(`supabase/${file}`, 'utf8'))
  }
})

async function as<T>(role: string, uid: string, sql: string) {
  await pg.exec(`set role ${role}; set test.uid = '${uid}'`)
  try {
    return (await pg.query<T>(sql)).rows
  } finally {
    await pg.exec('reset role; reset test.uid')
  }
}

const save = (name: string, at: string) => `
  insert into public.items (id, kind, data, removed, changed_at)
  values ('library/exercise/M1', 'exercise', '{"name":"${name}"}', false, '${at}')
  on conflict (user_id, id) do update
    set kind = excluded.kind, data = excluded.data, removed = excluded.removed, changed_at = excluded.changed_at`
const read = `select data->>'name' as name from public.items`

test('every table has row level security', async () => {
  const { rows } = await pg.query(`select relname from pg_class c join pg_namespace n on n.oid = relnamespace
    where nspname = 'public' and relkind = 'r' and not relrowsecurity`)
  expect(rows).toEqual([])
})

test('one row per id, and the latest change wins', async () => {
  await as('authenticated', ME, save('first', '2026-12-23T10:00:00Z'))
  await as('authenticated', ME, save('first', '2026-12-23T10:00:00Z'))
  await as('authenticated', ME, save('older', '2026-12-23T09:00:00Z'))
  expect(await as('authenticated', ME, read)).toEqual([{ name: 'first' }])
  await as('authenticated', ME, save('newer', '2026-12-23T11:00:00Z'))
  expect(await as('authenticated', ME, read)).toEqual([{ name: 'newer' }])
})

test('nobody else can read or change the rows', async () => {
  expect(await as('authenticated', OTHER, read)).toEqual([])
  // Another account can have a row with the same id, but it is its own.
  await as('authenticated', OTHER, save('someone else', '2027-01-01T00:00:00Z'))
  await expect(
    as('authenticated', OTHER, `insert into public.items (user_id, id, kind, data, changed_at) values ('${ME}', 'x', 'x', '{}', now())`)
  ).rejects.toThrow(/row-level security/)
  await as('authenticated', OTHER, `update public.items set data = '{"name":"stolen"}', changed_at = now() + interval '9 years' where user_id = '${ME}'`)
  await expect(as('anon', '', read)).rejects.toThrow(/permission denied/)
  await expect(as('authenticated', ME, 'delete from public.items')).rejects.toThrow(/permission denied/)
  await expect(as('authenticated', ME, 'select * from public.heartbeat')).rejects.toThrow(/permission denied/)
  expect(await as('authenticated', ME, read)).toEqual([{ name: 'newer' }])
})

test('the scheduled job can ping and read the devices', async () => {
  await as('service_role', '', `insert into public.heartbeat values (1, now()) on conflict (id) do update set at = excluded.at`)
  await as('authenticated', ME, `insert into public.push_subscriptions (endpoint, subscription, device) values ('https://x', '{}', 'Phone')`)
  expect(await as('service_role', '', 'select endpoint from public.push_subscriptions')).toEqual([{ endpoint: 'https://x' }])
  expect(await as('authenticated', OTHER, 'select endpoint from public.push_subscriptions')).toEqual([])
})

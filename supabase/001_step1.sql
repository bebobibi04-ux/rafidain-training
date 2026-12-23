-- Step 1: sign in, sync and notifications.
-- Paste all of this into the SQL Editor in Supabase and press Run. It is safe to run it again.
-- Every table has row level security (RLS) on, so a signed-in user only reaches their own rows.

-- Test logs ---------------------------------------------------------------

create table if not exists public.test_logs (
  id uuid primary key,                                  -- made on the phone
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null,
  changed_at timestamptz not null,                      -- when the device changed it
  synced_at timestamptz not null default now()          -- when the server received it
);

create index if not exists test_logs_user_synced on public.test_logs (user_id, synced_at);

alter table public.test_logs enable row level security;

drop policy if exists "read own" on public.test_logs;
create policy "read own" on public.test_logs
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "add own" on public.test_logs;
create policy "add own" on public.test_logs
  for insert to authenticated with check (user_id = (select auth.uid()));

drop policy if exists "change own" on public.test_logs;
create policy "change own" on public.test_logs
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- The latest change wins. A phone that was offline must not overwrite something newer.
create or replace function public.keep_latest() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.changed_at <= old.changed_at then
    return null;
  end if;
  new.synced_at := clock_timestamp();
  return new;
end $$;

drop trigger if exists keep_latest on public.test_logs;
create trigger keep_latest before insert or update on public.test_logs
  for each row execute function public.keep_latest();

-- No delete: nothing in a log is ever deleted from the app.
revoke all on public.test_logs from anon, authenticated;
grant select, insert, update on public.test_logs to authenticated;

-- Devices that want notifications -------------------------------------------

create table if not exists public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subscription jsonb not null,
  device text not null,
  created_at timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;

drop policy if exists "own devices" on public.push_subscriptions;
create policy "own devices" on public.push_subscriptions
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.push_subscriptions from anon, authenticated;
grant select, insert, update, delete on public.push_subscriptions to authenticated;
grant select, delete on public.push_subscriptions to service_role;

-- Daily ping, so that the free project is not paused --------------------------

create table if not exists public.heartbeat (
  id int primary key check (id = 1),
  at timestamptz not null
);

-- RLS on and no policy: only the scheduled job, with its secret key, can use it.
alter table public.heartbeat enable row level security;
revoke all on public.heartbeat from anon, authenticated;
grant select, insert, update on public.heartbeat to service_role;

-- Live updates between devices ------------------------------------------------

do $$ begin
  alter publication supabase_realtime add table public.test_logs;
exception when duplicate_object then null;
end $$;

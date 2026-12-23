-- Step 2: one table for everything in the app.
-- Paste all of this into the SQL Editor in Supabase and press Run. It is safe to run it again.
-- 001_step1.sql must have been run first.

-- One row per object: a skill, an exercise, a session, a plan, a log, the settings and so on.
-- The kind says what it is and data holds the rest, so a new kind never needs new SQL.
create table if not exists public.items (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,                                     -- made in the app, for example library/exercise/M1
  kind text not null,
  data jsonb not null,
  removed boolean not null default false,               -- taken out of the app, but never deleted
  changed_at timestamptz not null,                      -- when the device changed it
  synced_at timestamptz not null default now(),         -- when the server received it
  primary key (user_id, id)
);

create index if not exists items_user_synced on public.items (user_id, synced_at);

alter table public.items enable row level security;

drop policy if exists "read own" on public.items;
create policy "read own" on public.items
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "add own" on public.items;
create policy "add own" on public.items
  for insert to authenticated with check (user_id = (select auth.uid()));

drop policy if exists "change own" on public.items;
create policy "change own" on public.items
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- The latest change wins (the function was made in step 1).
drop trigger if exists keep_latest on public.items;
create trigger keep_latest before insert or update on public.items
  for each row execute function public.keep_latest();

-- No delete: nothing is ever deleted from the app.
revoke all on public.items from anon, authenticated;
grant select, insert, update on public.items to authenticated;

do $$ begin
  alter publication supabase_realtime add table public.items;
exception when duplicate_object then null;
end $$;

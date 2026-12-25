-- ============================================================================
-- Glow Planner — Supabase PostgreSQL Schema & Row Level Security (RLS)
-- ============================================================================
-- Security invariants:
--   1. Every user-owned table has a `user_id` column referencing auth.users(id)
--      with ON DELETE CASCADE (profiles uses `id` referencing auth.users(id)).
--   2. RLS is ENABLED on EVERY user-owned table (and forced where helpful).
--   3. Policies strictly enforce auth.uid() = user_id (or auth.uid() = id for
--      profiles). Client-supplied user_id values are never trusted.
--   4. No policy relies on user_metadata for authorization.
--   5. Deterministic `client_id` unique constraints per user enable idempotent
--      migration from GlowPlanner.v2 and conflict-safe offline sync upserts.
-- ============================================================================

create extension if not exists pgcrypto;

-- Auto-update `updated_at` timestamp on row updates
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. profiles
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 64),
  avatar_url text check (avatar_url is null or char_length(avatar_url) <= 512),
  timezone text not null default 'UTC' check (char_length(timezone) <= 64),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- ----------------------------------------------------------------------------
-- 2. settings (one row per user)
-- ----------------------------------------------------------------------------
create table if not exists public.settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique default auth.uid() references auth.users(id) on delete cascade,
  theme integer not null default 11 check (theme >= 0 and theme <= 11),
  scene integer not null default 0 check (scene >= 0 and scene <= 4),
  dark_mode boolean not null default true,
  light_mode integer not null default 0 check (light_mode >= 0 and light_mode <= 3),
  pet integer not null default 0 check (pet >= 0 and pet <= 2),
  water_goal integer not null default 8 check (water_goal >= 1 and water_goal <= 32),
  sleep_goal numeric(4,2) not null default 8 check (sleep_goal >= 1 and sleep_goal <= 12),
  motion_enabled boolean not null default true,
  launch_wheel boolean not null default false,
  analytics_enabled boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- ----------------------------------------------------------------------------
-- 3. habits
-- ----------------------------------------------------------------------------
create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id text not null check (client_id ~ '^[a-zA-Z0-9_-]{1,64}$'),
  name text not null check (char_length(name) between 1 and 80),
  type text not null default '' check (type in ('', 'water', 'sleep', 'journal')),
  start_date date,
  end_date date,
  archived boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, client_id)
);

-- ----------------------------------------------------------------------------
-- 4. habit_logs
-- ----------------------------------------------------------------------------
create table if not exists public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  habit_id uuid not null references public.habits(id) on delete cascade,
  habit_client_id text not null check (habit_client_id ~ '^[a-zA-Z0-9_-]{1,64}$'),
  log_date date not null,
  completed boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, habit_client_id, log_date)
);

-- ----------------------------------------------------------------------------
-- 5. daily_entries
-- ----------------------------------------------------------------------------
create table if not exists public.daily_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  entry_date date not null,
  note text not null default '' check (char_length(note) <= 20000),
  memory text not null default '' check (char_length(memory) <= 4000),
  gratitude text not null default '' check (char_length(gratitude) <= 4000),
  affirmation text not null default '' check (char_length(affirmation) <= 500),
  mood integer check (mood is null or (mood >= 0 and mood <= 4)),
  energy integer check (energy is null or (energy >= 0 and energy <= 100)),
  breaths integer not null default 0 check (breaths >= 0 and breaths <= 500),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, entry_date)
);

-- ----------------------------------------------------------------------------
-- 6. water_logs
-- ----------------------------------------------------------------------------
create table if not exists public.water_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  log_date date not null,
  glasses integer not null default 0 check (glasses >= 0 and glasses <= 99),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, log_date)
);

-- ----------------------------------------------------------------------------
-- 7. sleep_logs
-- ----------------------------------------------------------------------------
create table if not exists public.sleep_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  log_date date not null,
  hours numeric(4,2) check (hours is null or (hours >= 0 and hours <= 24)),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, log_date)
);

-- ----------------------------------------------------------------------------
-- 8. tasks
-- ----------------------------------------------------------------------------
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id text not null check (client_id ~ '^[a-zA-Z0-9_-]{1,64}$'),
  name text not null check (char_length(name) between 1 and 200),
  task_date date not null,
  time text not null default '' check (time = '' or time ~ '^\d{2}:\d{2}$'),
  tag text not null default '' check (char_length(tag) <= 120),
  checked boolean not null default false,
  note text not null default '' check (char_length(note) <= 5000),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, client_id)
);

-- ----------------------------------------------------------------------------
-- 9. goals
-- ----------------------------------------------------------------------------
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id text not null check (client_id ~ '^[a-zA-Z0-9_-]{1,64}$'),
  name text not null check (char_length(name) between 1 and 200),
  start_date date not null default current_date,
  tag text not null default '' check (char_length(tag) <= 120),
  target numeric(14,2) not null default 100 check (target > 0),
  value numeric(14,2) not null default 0 check (value >= 0),
  unit text not null default '' check (char_length(unit) <= 40),
  note text not null default '' check (char_length(note) <= 5000),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, client_id)
);

-- ----------------------------------------------------------------------------
-- 10. dreams
-- ----------------------------------------------------------------------------
create table if not exists public.dreams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id text not null check (client_id ~ '^[a-zA-Z0-9_-]{1,64}$'),
  name text not null check (char_length(name) between 1 and 200),
  dream_date date not null default current_date,
  tag text not null default '' check (char_length(tag) <= 120),
  checked boolean not null default false,
  note text not null default '' check (char_length(note) <= 5000),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, client_id)
);

-- ----------------------------------------------------------------------------
-- 11. journal_entries
-- ----------------------------------------------------------------------------
create table if not exists public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  entry_date date not null,
  content text not null default '' check (char_length(content) <= 20000),
  memory text not null default '' check (char_length(memory) <= 4000),
  mood integer check (mood is null or (mood >= 0 and mood <= 4)),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, entry_date)
);

-- ----------------------------------------------------------------------------
-- 12. library_books
-- ----------------------------------------------------------------------------
create table if not exists public.library_books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id text not null check (client_id ~ '^[a-zA-Z0-9_-]{1,64}$'),
  title text not null check (char_length(title) between 1 and 200),
  author text not null default '' check (char_length(author) <= 160),
  start_date date not null default current_date,
  total_pages integer not null default 250 check (total_pages > 0 and total_pages <= 50000),
  pages_read integer not null default 0 check (pages_read >= 0 and pages_read <= 50000),
  pages_per_day integer not null default 20 check (pages_per_day >= 1 and pages_per_day <= 2000),
  notes text not null default '' check (char_length(notes) <= 10000),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, client_id)
);

-- ----------------------------------------------------------------------------
-- 13. self_care_logs
-- ----------------------------------------------------------------------------
create table if not exists public.self_care_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id text not null check (client_id ~ '^[a-zA-Z0-9_-]{1,64}$'),
  routine_name text not null check (char_length(routine_name) between 1 and 200),
  log_date date not null default current_date,
  tag text not null default '' check (char_length(tag) <= 120),
  completed boolean not null default false,
  note text not null default '' check (char_length(note) <= 5000),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, client_id, log_date)
);

-- ----------------------------------------------------------------------------
-- 14. planner_items (Events, Projects, Important dates, Meals, Groceries,
--     Workouts, Notebook — preserves all existing Glow Planner sections)
-- ----------------------------------------------------------------------------
create table if not exists public.planner_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id text not null check (client_id ~ '^[a-zA-Z0-9_-]{1,64}$'),
  kind text not null check (kind in (
    'Events', 'Projects', 'Important dates', 'Meals', 'Groceries',
    'Workouts', 'Notebook', 'Self care'
  )),
  name text not null check (char_length(name) between 1 and 200),
  item_date date not null,
  time text not null default '' check (time = '' or time ~ '^\d{2}:\d{2}$'),
  tag text not null default '' check (char_length(tag) <= 120),
  unit text not null default '' check (char_length(unit) <= 40),
  target numeric(14,2) not null default 100 check (target > 0),
  value numeric(14,2) not null default 0 check (value >= 0),
  checked boolean not null default false,
  note text not null default '' check (char_length(note) <= 10000),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, client_id)
);

-- ----------------------------------------------------------------------------
-- 15. weekly_reviews
-- ----------------------------------------------------------------------------
create table if not exists public.weekly_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  week_start date not null,
  wins text not null default '' check (char_length(wins) <= 10000),
  lessons text not null default '' check (char_length(lessons) <= 10000),
  next_week text not null default '' check (char_length(next_week) <= 10000),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, week_start)
);

-- ----------------------------------------------------------------------------
-- Indexes (user_id and date columns)
-- ----------------------------------------------------------------------------
create index if not exists idx_settings_user on public.settings(user_id);
create index if not exists idx_habits_user on public.habits(user_id);
create index if not exists idx_habit_logs_user_date on public.habit_logs(user_id, log_date);
create index if not exists idx_daily_entries_user_date on public.daily_entries(user_id, entry_date);
create index if not exists idx_water_logs_user_date on public.water_logs(user_id, log_date);
create index if not exists idx_sleep_logs_user_date on public.sleep_logs(user_id, log_date);
create index if not exists idx_tasks_user_date on public.tasks(user_id, task_date);
create index if not exists idx_goals_user on public.goals(user_id);
create index if not exists idx_dreams_user on public.dreams(user_id);
create index if not exists idx_journal_entries_user_date on public.journal_entries(user_id, entry_date);
create index if not exists idx_library_books_user on public.library_books(user_id);
create index if not exists idx_self_care_logs_user_date on public.self_care_logs(user_id, log_date);
create index if not exists idx_planner_items_user_date on public.planner_items(user_id, item_date);
create index if not exists idx_weekly_reviews_user_week on public.weekly_reviews(user_id, week_start);

-- ----------------------------------------------------------------------------
-- updated_at triggers
-- ----------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'settings', 'habits', 'habit_logs', 'daily_entries',
    'water_logs', 'sleep_logs', 'tasks', 'goals', 'dreams',
    'journal_entries', 'library_books', 'self_care_logs',
    'planner_items', 'weekly_reviews'
  ] loop
    execute format('drop trigger if exists trg_%I_updated_at on public.%I', t, t);
    execute format(
      'create trigger trg_%I_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      t, t
    );
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- Prevent client spoofing of user_id on INSERT / UPDATE
-- ----------------------------------------------------------------------------
create or replace function public.enforce_auth_uid()
returns trigger
language plpgsql
as $$
begin
  -- Allow trusted server-side trigger execution (e.g., handle_new_user on signup)
  -- when no browser/API JWT session exists yet.
  if auth.uid() is null then
    if current_user in ('authenticated', 'anon') then
      raise exception 'Authentication required';
    end if;
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.user_id := auth.uid();
  elsif tg_op = 'UPDATE' and new.user_id <> old.user_id then
    raise exception 'Cannot change row owner';
  end if;
  return new;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'settings', 'habits', 'habit_logs', 'daily_entries',
    'water_logs', 'sleep_logs', 'tasks', 'goals', 'dreams',
    'journal_entries', 'library_books', 'self_care_logs',
    'planner_items', 'weekly_reviews'
  ] loop
    execute format('drop trigger if exists trg_%I_enforce_uid on public.%I', t, t);
    execute format(
      'create trigger trg_%I_enforce_uid before insert or update on public.%I for each row execute function public.enforce_auth_uid()',
      t, t
    );
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- Automatically create profile + settings on new auth.users signup
-- (never reads roles or authorization flags from user_metadata)
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, '')
  on conflict (id) do nothing;

  insert into public.settings (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- Row Level Security (RLS)
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.profiles force row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check (auth.uid() = id);

do $$
declare
  t text;
begin
  foreach t in array array[
    'settings', 'habits', 'habit_logs', 'daily_entries',
    'water_logs', 'sleep_logs', 'tasks', 'goals', 'dreams',
    'journal_entries', 'library_books', 'self_care_logs',
    'planner_items', 'weekly_reviews'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);

    execute format('drop policy if exists %I on public.%I', t || '_select_own', t);
    execute format(
      'create policy %I on public.%I for select to authenticated using (auth.uid() = user_id)',
      t || '_select_own', t
    );

    execute format('drop policy if exists %I on public.%I', t || '_insert_own', t);
    execute format(
      'create policy %I on public.%I for insert to authenticated with check (auth.uid() = user_id)',
      t || '_insert_own', t
    );

    execute format('drop policy if exists %I on public.%I', t || '_update_own', t);
    execute format(
      'create policy %I on public.%I for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id)',
      t || '_update_own', t
    );

    execute format('drop policy if exists %I on public.%I', t || '_delete_own', t);
    execute format(
      'create policy %I on public.%I for delete to authenticated using (auth.uid() = user_id)',
      t || '_delete_own', t
    );
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- Private Storage Bucket (avatars / personal attachments)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'planner-private',
  'planner-private',
  false,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp', 'application/json']
)
on conflict (id) do update set public = false;

drop policy if exists "planner_private_select_own" on storage.objects;
create policy "planner_private_select_own" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'planner-private'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "planner_private_insert_own" on storage.objects;
create policy "planner_private_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'planner-private'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "planner_private_update_own" on storage.objects;
create policy "planner_private_update_own" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'planner-private'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'planner-private'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "planner_private_delete_own" on storage.objects;
create policy "planner_private_delete_own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'planner-private'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ----------------------------------------------------------------------------
-- RPC: Delete all planner data for the authenticated user
-- (Full auth.users deletion should run in the `delete-account` Edge Function
--  so the service_role key never leaves the server.)
-- ----------------------------------------------------------------------------
create or replace function public.delete_my_planner_data()
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Authentication required';
  end if;

  delete from public.habit_logs where user_id = uid;
  delete from public.habits where user_id = uid;
  delete from public.daily_entries where user_id = uid;
  delete from public.water_logs where user_id = uid;
  delete from public.sleep_logs where user_id = uid;
  delete from public.tasks where user_id = uid;
  delete from public.goals where user_id = uid;
  delete from public.dreams where user_id = uid;
  delete from public.journal_entries where user_id = uid;
  delete from public.library_books where user_id = uid;
  delete from public.self_care_logs where user_id = uid;
  delete from public.planner_items where user_id = uid;
  delete from public.weekly_reviews where user_id = uid;
  delete from public.settings where user_id = uid;
  delete from public.profiles where id = uid;
end;
$$;

revoke all on function public.delete_my_planner_data() from public;
grant execute on function public.delete_my_planner_data() to authenticated;

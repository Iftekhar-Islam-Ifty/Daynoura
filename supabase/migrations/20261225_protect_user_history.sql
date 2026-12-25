-- ============================================================================
-- Glow Planner — Additive Non-Destructive History Protection Migration
-- ============================================================================
-- Safe to run on top of supabase/schema.sql.
-- ONLY adds nullable columns and a new RLS-protected snapshot table.
-- NEVER drops tables, drops columns, or deletes any existing user history.
-- ============================================================================

-- 1. Optional soft-delete timestamps for future Trash / Undo support
alter table public.tasks add column if not exists deleted_at timestamptz;
alter table public.goals add column if not exists deleted_at timestamptz;
alter table public.dreams add column if not exists deleted_at timestamptz;
alter table public.library_books add column if not exists deleted_at timestamptz;
alter table public.planner_items add column if not exists deleted_at timestamptz;
alter table public.habits add column if not exists deleted_at timestamptz;

-- 2. Per-user immutable snapshot table for pre-update safety backups
create table if not exists public.history_snapshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  schema_version integer not null default 2,
  label text not null default 'automatic' check (char_length(label) <= 120),
  snapshot jsonb not null,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_history_snapshots_user_created
  on public.history_snapshots(user_id, created_at desc);

alter table public.history_snapshots enable row level security;
alter table public.history_snapshots force row level security;

drop policy if exists "history_snapshots_select_own" on public.history_snapshots;
create policy "history_snapshots_select_own" on public.history_snapshots
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "history_snapshots_insert_own" on public.history_snapshots;
create policy "history_snapshots_insert_own" on public.history_snapshots
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "history_snapshots_delete_own" on public.history_snapshots;
create policy "history_snapshots_delete_own" on public.history_snapshots
  for delete to authenticated
  using (auth.uid() = user_id);

-- Enforce auth.uid() ownership on inserts/updates (same trigger pattern)
drop trigger if exists trg_history_snapshots_enforce_uid on public.history_snapshots;
create trigger trg_history_snapshots_enforce_uid
  before insert or update on public.history_snapshots
  for each row execute function public.enforce_auth_uid();

-- Note: include history_snapshots inside account deletion RPC so users can
-- still permanently erase ALL of their data when they explicitly delete their account.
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

  delete from public.history_snapshots where user_id = uid;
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

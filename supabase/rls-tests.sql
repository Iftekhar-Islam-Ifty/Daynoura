-- ============================================================================
-- Glow Planner — RLS Verification Tests (run in Supabase SQL Editor)
-- ============================================================================
-- All tests run inside a transaction that ROLLS BACK so no test rows remain.
-- Prerequisites:
--   1. `supabase/schema.sql` has been executed.
--   2. Run as a privileged SQL role in the SQL editor so SET LOCAL ROLE works.
-- ============================================================================

begin;

-- Create two synthetic test users in auth.users
insert into auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, role, aud)
values
  ('11111111-1111-1111-1111-111111111111', 'rls-user-a@example.test', crypt('TestPass-A-123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), 'authenticated', 'authenticated'),
  ('22222222-2222-2222-2222-222222222222', 'rls-user-b@example.test', crypt('TestPass-B-123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), 'authenticated', 'authenticated')
on conflict (id) do nothing;

-- Seed User B's private habit & journal entry
set local role authenticated;
set local "request.jwt.claims" = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';

insert into public.habits (user_id, client_id, name, type)
values ('22222222-2222-2222-2222-222222222222', 'hb1', 'User B secret habit', '');

insert into public.journal_entries (user_id, entry_date, content, mood)
values ('22222222-2222-2222-2222-222222222222', '2026-01-15', 'User B private journal', 4);

-- ---------------------------------------------------------------------------
-- TEST 1: User A CANNOT read User B's habits
-- ---------------------------------------------------------------------------
set local "request.jwt.claims" = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

do $$
declare
  c integer;
begin
  select count(*) into c from public.habits where client_id = 'hb1';
  if c <> 0 then
    raise exception 'FAIL TEST 1: User A read User B habit (count=%)', c;
  end if;
  raise notice 'PASS TEST 1: User A cannot read User B habits';
end $$;

-- ---------------------------------------------------------------------------
-- TEST 2: User A CANNOT update User B's journal
-- ---------------------------------------------------------------------------
do $$
declare
  updated_rows integer;
begin
  update public.journal_entries
    set content = 'tampered'
    where entry_date = '2026-01-15';
  get diagnostics updated_rows = row_count;
  if updated_rows <> 0 then
    raise exception 'FAIL TEST 2: User A updated User B journal (rows=%)', updated_rows;
  end if;
  raise notice 'PASS TEST 2: User A cannot update User B journal';
end $$;

-- ---------------------------------------------------------------------------
-- TEST 3: User A CANNOT insert rows spoofing User B's user_id
-- ---------------------------------------------------------------------------
do $$
declare
  owner_id uuid;
begin
  insert into public.tasks (user_id, client_id, name, task_date)
  values ('22222222-2222-2222-2222-222222222222', 'spoof1', 'Spoofed task', '2026-01-15')
  returning user_id into owner_id;

  if owner_id <> '11111111-1111-1111-1111-111111111111'::uuid then
    raise exception 'FAIL TEST 3: Spoofed user_id persisted (%)', owner_id;
  end if;
  raise notice 'PASS TEST 3: Trigger enforced auth.uid() over client user_id';
end $$;

-- ---------------------------------------------------------------------------
-- TEST 4: User A CANNOT read or update User B's profile
-- ---------------------------------------------------------------------------
do $$
declare
  c integer;
begin
  select count(*) into c from public.profiles where id = '22222222-2222-2222-2222-222222222222';
  if c <> 0 then
    raise exception 'FAIL TEST 4: User A read User B profile';
  end if;
  update public.profiles set display_name = 'hijack' where id = '22222222-2222-2222-2222-222222222222';
  get diagnostics c = row_count;
  if c <> 0 then
    raise exception 'FAIL TEST 4: User A updated User B profile';
  end if;
  raise notice 'PASS TEST 4: User A cannot access User B profile';
end $$;

-- ---------------------------------------------------------------------------
-- TEST 5: Unauthenticated (`anon`) users CANNOT read any private rows
-- ---------------------------------------------------------------------------
reset role;
set local role anon;
set local "request.jwt.claims" = '{"role":"anon"}';

do $$
declare
  c integer;
begin
  select count(*) into c from public.habits;
  if c <> 0 then
    raise exception 'FAIL TEST 5: anon read habits (count=%)', c;
  end if;
  select count(*) into c from public.journal_entries;
  if c <> 0 then
    raise exception 'FAIL TEST 5: anon read journal_entries (count=%)', c;
  end if;
  select count(*) into c from public.profiles;
  if c <> 0 then
    raise exception 'FAIL TEST 5: anon read profiles (count=%)', c;
  end if;
  raise notice 'PASS TEST 5: Unauthenticated role cannot read private planner data';
end $$;

-- ---------------------------------------------------------------------------
-- TEST 6: User B's data remained intact and User B can delete own planner data
-- ---------------------------------------------------------------------------
reset role;
set local role authenticated;
set local "request.jwt.claims" = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';

do $$
declare
  txt text;
  c integer;
begin
  select content into txt from public.journal_entries where entry_date = '2026-01-15';
  if txt <> 'User B private journal' then
    raise exception 'FAIL TEST 6: User B journal was altered (%)', txt;
  end if;

  perform public.delete_my_planner_data();

  select count(*) into c from public.habits;
  if c <> 0 then
    raise exception 'FAIL TEST 6: delete_my_planner_data left habits (%)', c;
  end if;
  raise notice 'PASS TEST 6: User B data intact and account data deletion verified';
end $$;

rollback;

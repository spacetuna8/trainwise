-- Step 6: logged workouts. One row per session, one row per set.
-- Ids are generated in the app so a save that fails on weak gym signal can be retried without duplicates
-- (the app upserts with "ignore duplicates"). Estimated 1RM and personal bests are computed in code
-- (src/lib/progression.ts), not stored.
-- source / source_id let an importer (e.g. the old GymTracker backup) re-run without creating duplicates.

create table public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  program_id uuid references public.programs (id) on delete set null,
  program_day_id uuid references public.program_days (id) on delete set null,
  -- Copied so history still reads well after a program is changed or deleted.
  day_name text not null check (char_length(day_name) <= 60),
  day_position smallint check (day_position between 0 and 13),
  started_at timestamptz not null,
  ended_at timestamptz,
  session_rpe numeric(3, 1) check (session_rpe between 1 and 10),
  notes text check (char_length(notes) <= 1000),
  source text not null default 'app' check (source in ('app', 'gymtracker')),
  source_id text check (char_length(source_id) <= 100),
  created_at timestamptz not null default now(),
  check (ended_at is null or ended_at >= started_at)
);

create unique index workout_sessions_source on public.workout_sessions (user_id, source, source_id) where source_id is not null;
create index workout_sessions_recent on public.workout_sessions (user_id, started_at desc);

create table public.set_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  session_id uuid not null references public.workout_sessions (id) on delete cascade,
  exercise_slug text not null check (char_length(exercise_slug) <= 60),
  position smallint not null check (position between 0 and 29),
  set_no smallint not null check (set_no between 1 and 20),
  weight_kg numeric(6, 2) not null check (weight_kg between 0 and 1000),
  reps smallint not null check (reps between 0 and 100),
  -- RPE in half steps from 5 to 10; null when not recorded.
  rpe numeric(3, 1) check (rpe between 5 and 10 and rpe * 2 = round(rpe * 2)),
  is_warmup boolean not null default false,
  logged_at timestamptz not null default now(),
  unique (session_id, exercise_slug, set_no)
);

create index set_logs_session on public.set_logs (session_id);
create index set_logs_history on public.set_logs (user_id, exercise_slug, logged_at desc);

alter table public.workout_sessions enable row level security;
alter table public.set_logs enable row level security;

create policy "Own workout sessions" on public.workout_sessions
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and (program_id is null or exists (select 1 from public.programs p where p.id = program_id and p.user_id = (select auth.uid())))
    and (program_day_id is null or exists (select 1 from public.program_days d where d.id = program_day_id and d.user_id = (select auth.uid())))
  );
create policy "Own set logs" on public.set_logs
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.workout_sessions s where s.id = session_id and s.user_id = (select auth.uid()))
  );

-- Step 5: the user's training program. Templates and the exercise library live in code (src/lib/programs.ts,
-- src/lib/exercises.ts); starting a program copies a template here so it can be customised later.
-- Exercises are referenced by their stable slug from the code library.

create table public.programs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) <= 100),
  template_key text not null check (char_length(template_key) <= 50),
  -- weekly: each day has a fixed weekday. rotation: days are done in order on any training day.
  schedule text not null default 'weekly' check (schedule in ('weekly', 'rotation')),
  active boolean not null default true,
  started_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- At most one active program per user.
create unique index programs_one_active on public.programs (user_id) where active;

create table public.program_days (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  program_id uuid not null references public.programs (id) on delete cascade,
  position smallint not null check (position between 0 and 13),
  name text not null check (char_length(name) <= 60),
  weekday smallint check (weekday between 0 and 6),
  unique (program_id, position)
);

create table public.program_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  program_day_id uuid not null references public.program_days (id) on delete cascade,
  position smallint not null check (position between 0 and 29),
  exercise_slug text not null check (char_length(exercise_slug) <= 60),
  sets smallint not null check (sets between 1 and 10),
  rep_min smallint not null check (rep_min between 1 and 50),
  rep_max smallint not null check (rep_max between 1 and 50 and rep_max >= rep_min),
  target_rpe numeric(3, 1) not null check (target_rpe between 5 and 10),
  rest_s smallint not null check (rest_s between 0 and 600),
  unique (program_day_id, position)
);

create index program_days_program on public.program_days (program_id);
create index program_exercises_day on public.program_exercises (program_day_id);

create trigger programs_set_updated_at
  before update on public.programs
  for each row execute function public.set_updated_at();

alter table public.programs enable row level security;
alter table public.program_days enable row level security;
alter table public.program_exercises enable row level security;

create policy "Own programs" on public.programs
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
-- Child rows must also hang off a parent the user owns.
create policy "Own program days" on public.program_days
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.programs p where p.id = program_id and p.user_id = (select auth.uid()))
  );
create policy "Own program exercises" on public.program_exercises
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.program_days d where d.id = program_day_id and d.user_id = (select auth.uid()))
  );

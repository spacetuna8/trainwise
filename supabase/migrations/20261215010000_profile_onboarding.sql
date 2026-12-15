-- Step 3: onboarding fields on profiles, plus the first body_measurements columns (extended in step 7).

alter table public.profiles
  -- Minimum age (13) is checked in the app; a CHECK must not depend on today's date.
  add column birth_date date check (birth_date >= date '1900-01-01'),
  add column sex text check (sex in ('male', 'female')),
  add column height_cm numeric(4, 1) check (height_cm between 100 and 250),
  add column activity_level text check (activity_level in ('sedentary', 'light', 'moderate', 'active', 'very_active')),
  add column goal text check (goal in ('cut', 'bulk', 'recomp', 'strength')),
  add column goal_weight_kg numeric(4, 1) check (goal_weight_kg between 30 and 300),
  add column experience text check (experience in ('beginner', 'intermediate', 'advanced')),
  -- Days of the week the user can train, 0 = Sunday ... 6 = Saturday.
  add column training_weekdays smallint[] not null default '{}'
    check (training_weekdays <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]),
  add column session_minutes smallint check (session_minutes between 15 and 240),
  add column equipment text[] not null default '{}',
  add column diet_prefs text[] not null default '{}',
  add column allergies text[] not null default '{}',
  add column injuries text check (char_length(injuries) <= 500),
  add column onboarded_at timestamptz;

comment on column public.profiles.sex is 'Biological sex, used only for BMR and calorie floors.';
comment on column public.profiles.onboarded_at is 'Null until the onboarding flow is finished.';

create table public.body_measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  measured_at timestamptz not null default now(),
  weight_kg numeric(4, 1) check (weight_kg between 30 and 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index body_measurements_user_time on public.body_measurements (user_id, measured_at desc);

create trigger body_measurements_set_updated_at
  before update on public.body_measurements
  for each row execute function public.set_updated_at();

alter table public.body_measurements enable row level security;

create policy "Users read own measurements" on public.body_measurements
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users add own measurements" on public.body_measurements
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users update own measurements" on public.body_measurements
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users delete own measurements" on public.body_measurements
  for delete to authenticated using ((select auth.uid()) = user_id);

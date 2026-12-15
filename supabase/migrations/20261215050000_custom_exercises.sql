-- Exercises the user adds themselves when the built-in library (src/lib/exercises.ts) doesn't have one.
-- The app refers to them as "custom-<id>" in exercise_slug columns, so history and suggestions work as for
-- library exercises.

create table public.custom_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  muscle text not null check (muscle in ('Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Abs', 'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Other')),
  bodyweight boolean not null default false,
  created_at timestamptz not null default now()
);

create index custom_exercises_user on public.custom_exercises (user_id);

alter table public.custom_exercises enable row level security;

create policy "Own custom exercises" on public.custom_exercises
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

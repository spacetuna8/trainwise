-- Step 4: daily targets. Versioned: a new row whenever targets change, never overwritten, so the weekly review can
-- explain every change. The current targets are the row with the latest effective_from.

create table public.targets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  effective_from timestamptz not null default now(),
  calories integer not null check (calories between 800 and 8000),
  protein_g integer not null check (protein_g between 0 and 600),
  carbs_g integer not null check (carbs_g between 0 and 1500),
  fat_g integer not null check (fat_g between 0 and 400),
  fibre_g integer not null check (fibre_g between 0 and 150),
  water_ml integer not null check (water_ml between 0 and 10000),
  sleep_h numeric(3, 1) not null check (sleep_h between 4 and 12),
  sessions_per_week smallint not null check (sessions_per_week between 0 and 7),
  source text not null default 'auto' check (source in ('auto', 'manual', 'review')),
  reason text check (char_length(reason) <= 500),
  created_at timestamptz not null default now()
);

create index targets_user_time on public.targets (user_id, effective_from desc);

alter table public.targets enable row level security;

create policy "Users read own targets" on public.targets
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users add own targets" on public.targets
  for insert to authenticated with check ((select auth.uid()) = user_id);
-- No update or delete: history stays intact. Rows go when the user is deleted.

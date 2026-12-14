# Supabase

Project: `trainwise` (ref `dpxkkgtqfxzrgujndewa`, region eu-central-2).

## Migrations

SQL files in `migrations/` run in filename order. Each user-owned table follows the same rules:

- `user_id uuid references auth.users on delete cascade` (or `id` for `profiles`)
- `created_at` / `updated_at timestamptz` in UTC, with the `set_updated_at()` trigger
- Row Level Security enabled, with policies limited to `(select auth.uid())`
- Metric units only

Apply with the Supabase CLI (`supabase link --project-ref dpxkkgtqfxzrgujndewa` then `supabase db push`) or the Supabase connector.

## Auth settings (dashboard)

The app signs in with a 6-digit email code, because magic links open in Safari, not the installed home-screen app.

1. Authentication → Sign In / Providers → Email: enabled.
2. Authentication → Email Templates → Magic Link: include the code, for example `<p>Your Trainwise code: <strong>{{ .Token }}</strong></p>` (you can keep the link too).
3. Authentication → URL Configuration: set Site URL to the deployed app URL and add `http://localhost:5173` to Redirect URLs.

## Keys

The browser uses only the project URL and the **publishable** key (`.env.local`). The secret / service_role key never goes in the repo or in any `VITE_` variable.

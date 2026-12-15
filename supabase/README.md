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

The app signs in with **email and password**. It works inside the installed iPhone app and needs no custom email template (Supabase only allows editing templates with custom SMTP).

1. Authentication → Sign In / Providers → Email: enabled (default).
2. "Confirm email" can stay on: new accounts get Supabase's default confirmation link, then sign in with their password in the app. The built-in sender is rate-limited, which is fine for personal use.
3. Authentication → URL Configuration: Site URL `http://localhost:5173` for now, Redirect URLs `http://localhost:5173/**`. Switch to the deployed URL later.
4. Later, with custom SMTP (for example Resend), we can add password reset and email codes.

## Keys

The browser uses only the project URL and the **publishable** key (`.env.local`). The secret / service_role key never goes in the repo or in any `VITE_` variable.

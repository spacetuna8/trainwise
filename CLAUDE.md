# Trainwise

Personal fitness coach app: an installable web app (PWA) built with Vite, React 19 and TypeScript. Supabase (auth, Postgres, storage, edge functions) is the backend: project ref `dpxkkgtqfxzrgujndewa`.

## Hard rules

- Build only in this repository. `spacetuna8/GymTracker` is a read-only reference for learning how the old app works: never edit it, open PRs on it, or copy its code. Merging the two is a later decision.
- AI API keys never reach the browser. AI calls go through server-side code (Supabase edge functions).
- All data is stored in metric units and UTC timestamps; convert only for display (`src/lib/units.ts`).
- Bloodwork and supplement features explain and track; they never diagnose or prescribe.

## Layout

- `src/App.tsx`: app shell and tab bar.
- `src/features/`: one folder or file per feature area (screens, tabs).
- `src/lib/`: pure logic (formulas, units). Every function here has unit tests next to it (`*.test.ts`).
- `src/features/auth/`: email + password sign-in (`AuthProvider`, `useAuth`).
- `src/features/profile/`: profile loading (`ProfileGate`, `useProfile`) and the onboarding flow. Validation lives in `src/lib/profile.ts`.
- `src/features/targets/`, `src/features/train/`: targets card and explanation; program builder screen, day cards, today's workout.
- `src/lib/progression.ts`: e1RM (Epley + RIR), next-weight suggestions (double progression with an RPE check), stall and lighter-week (deload) rules. `src/lib/workout.ts`: the in-progress workout (draft), PBs, rows to save, rotation order.
- `src/features/train/WorkoutProvider.tsx` + `Logger.tsx`: the workout logger. The draft lives in localStorage until Finish; saving upserts with app-made ids so retries never duplicate, and retries when the phone comes back online.
- `src/lib/exercises.ts`: exercise library (stable slugs, equipment needs, preference order per movement pattern). `src/lib/programs.ts`: split selection, prescriptions, trimming to session length. Templates live in code; starting a program copies it into the database.
- `src/lib/supabase.ts`: the single Supabase client, configured from `.env.local` (see `.env.example`).
- `supabase/migrations/`: SQL migrations. Every user-owned table has RLS on and own-rows-only policies (see `supabase/README.md`).
- `src/index.css`: design tokens (CSS variables) and base styles. Use the variables, not raw colours.

## Testing

- Components get a fake Supabase client (`src/test/fakeSupabase.ts`) through `<App client={...} />`; tests never call the real project. It has a small in-memory table store; seed it with `fakeSupabase(session, { tables })`. Add a table name to the returned `offline` set to simulate a dropped connection.

## Commands

- `npm run dev`: local dev server
- `npm test`: unit and component tests (Vitest + Testing Library)
- `npm run lint`: oxlint
- `npm run build`: type check and production build (includes the service worker)

## How we work

- Tooling guide (which connector or skill to use for what, evidence rules for health claims): @docs/claude-tooling.md

- Phase 1 is built step by step, one pull request per step: 1 skeleton, 2 Supabase, 3 profile and onboarding, 4 targets, 5 exercises and programs, 6 RPE workout logger, 7 body measurements and daily check-in, 8 dashboard.
- Keep each PR small, with tests for any new logic, and CI green before merge.
- Mobile first: design for a phone held in one hand at the gym, with large tap targets and weak signal.

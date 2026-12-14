# Starter prompt: Phase 0 (foundation) and Phase 1 (logging core)

Paste this into Claude Code (web or desktop) with the **trainwise** repo open. It replaces the v1 Phase 1 prompt, which assumed an existing app.

---

We are building TrainWise from the ground up in this repo. Read `CLAUDE.md` first and follow it. GymTracker is read-only reference.

**Phase 0, foundation (do this first, wait for my OK between steps):**
1. Use `coach-architect` to read GymTracker (read-only) and summarise what it does today: screens, data shape of the JSON backup v3, what I use and what is missing (RPE, food, sleep, supplements, bloodwork).
2. Propose the stack using Context7 for current docs. My preference: React + TypeScript + Vite as an installable PWA (phone first, works offline like GymTracker), Supabase in an EU region for Postgres, auth, row-level security, private storage and server functions (holding the Claude API key), Vercel for hosting and preview deploys, Vitest for tests. Record the decision as an ADR in `docs/adr/`.
3. Scaffold: app shell, lint, type-check, test runner, CI on pull requests, `.env.example` (no secrets committed), Supabase migrations folder, a first RLS test proving one user cannot read another's rows.
4. Write the GymTracker JSON v3 importer spec with `data-import-analyst` (sets get rpe = null; never invent RPE).

**Phase 1, logging core:** follow the scope in the plan doc (profile and onboarding, versioned targets, exercises and programs, RPE workout logger, body measurements, daily check-in, dashboard), plus the GymTracker importer. Domain agents write specs to `docs/coach/` with PMIDs or DOIs first; `coach-formulas` writes tests first; `coach-reviewer` checks each step. Default program: train Tue, Thu, Fri or Sat, Sun only; never Monday or Wednesday.

Work in small steps, one commit and PR each. After each step tell me what you built and how to try it on my phone.

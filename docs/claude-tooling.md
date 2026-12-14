# TrainWise: Claude tooling and evidence rules

Imported from `CLAUDE.md` with the line `@docs/claude-tooling.md`, so every session and subagent sees it.

TrainWise is Noah's personal fitness coach app: workouts with RPE, nutrition from food photos, recipes, supplements, bloodwork, sleep and progress tracking. Built from the ground up in this repo.

## Hard rules
- **Build only in this repo (spacetuna8/trainwise).** spacetuna8/GymTracker is read-only: read it to learn how the current app works (single-file offline PWA, localStorage, JSON backup v3), never edit, commit, push or open PRs there. Merging the two is a later decision for Noah.
- Metric and SI only in storage (kg, cm, ml, kcal, g, nmol/L). Timestamps in UTC; local day from the profile time zone (Europe/Zurich).
- Health data is private: no health values in logs, analytics, errors or notifications. Photos and lab files in private storage with signed URLs.
- Health, supplement and nutrition content is evidence-based, carries an A-D evidence grade and a PMID or DOI (see `docs/coach/evidence/register.md`), and says it is not medical advice.
- Coaching math lives in one pure, unit-tested formulas module. The LLM reads photos and writes explanations; code decides numbers.

## Noah's context
29, Switzerland, recomp goal to 75 kg. School Monday and Wednesday evenings, so no training those days. New to Claude Code: explain steps plainly and keep a visible to-do list.

## How to work
1. Plan before code: use the `coach-architect` agent at the start of each phase, and wait for Noah's OK.
2. Domain agents write specs to `docs/coach/` first; builders implement them.
3. Small steps, one commit each, on a `claude/...` branch with a PR. Use `coach-reviewer` before each commit.
4. Tests first for formulas and access rules (`superpowers:test-driven-development`). Run tests before claiming anything works.

## Tools and connectors (use from day one)
| Need | Use |
|---|---|
| Library, framework, cloud docs | **Context7 MCP**, always, before writing code against a library |
| Training, nutrition, supplement, bloodwork evidence | **PubMed** (primary), **OpenAlex** (citation counts, newer reviews, `resolve_references`), **SciSpace** (evidence tables), `research-desk:citation-check` |
| Plans, specs, reports for Noah | Claude Docs; roadmap in Claude Docs |
| Progress exports and quick tracking | **Google Sheets / Drive** (private sheets only) |
| Training schedule | **Google Calendar** (when connected) |
| Database, auth, storage, server functions | **Supabase** (EU region) via Context7 docs, and the Supabase MCP on a dev project when connected |
| Hosting and preview deploys | **Vercel** (when connected) |
| Wearables (Phase 5) | **athletedata** connector (Garmin, Oura, WHOOP, Apple Health) when connected |
| UI quality | `frontend-design`, `design:accessibility-review`, `design:ux-copy`, `dataviz` |
| Process | `superpowers:brainstorming`, `writing-plans`, `test-driven-development`, `verification-before-completion`, `engineering:architecture` (ADRs in `docs/adr/`) |

## Layout
- `.claude/agents/`: the 10 coach subagents (see its README)
- `docs/coach/`: domain specs, prompts, evidence register
- `docs/adr/`: architecture decisions

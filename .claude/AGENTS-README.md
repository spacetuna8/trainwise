# Claude Code subagents for the fitness coach app

## Install
They live in `trainwise/.claude/agents/` (this README sits one level up so Claude Code does not read it as an agent), so Claude Code picks them up when you open this repo (run `/agents` to see them). This repo is now the source of truth; the copies in the project's shared files folder are the older v1.

## What changed in v2 (tooling rework)
- No agent has a fixed `tools:` list any more, so each one inherits the session's MCP connectors (PubMed, OpenAlex, SciSpace, Context7, Google Sheets and so on). In v1 the explicit lists blocked every connector.
- `coach-architect` and `coach-reviewer` stay read-only through `disallowedTools: Edit, Write, NotebookEdit`.
- Each agent has a "Tools to use" section: Context7 before any library code, PubMed/OpenAlex/SciSpace with a PMID or DOI for every health claim, skills such as `superpowers:test-driven-development`, `frontend-design` and `design:accessibility-review`.
- Health sources are collected in `docs/coach/evidence/register.md`.

## Roster
| Agent | Role | Model | Edits code? |
|---|---|---|---|
| coach-architect | Maps the codebase, plans each phase in small steps | opus | No (read-only) |
| backend-builder | Schema, migrations, seed data, API, per-user access | sonnet | Yes |
| ui-builder | Phone-first screens: logger, RPE picker, rest timer, charts | sonnet | Yes |
| coach-formulas | Pure, tested math: targets, e1RM, PBs, progression, readiness | opus | Yes |
| training-programmer | Exercise library, program templates, RPE and deload rules | opus | Specs and seed data |
| nutrition-coach | Macros, AI food/menu photo design, recipes, meal plans | opus | Specs, prompts, seed data |
| supplement-evidence | A-D evidence grades, doses, upper limits, interactions | opus | Specs and seed data |
| bloodwork-explainer | Lab marker catalogue, SI units, explanations, doctor flags | opus | Specs and seed data |
| data-import-analyst | Imports your gym tracker export, progress analysis | sonnet | Yes |
| coach-reviewer | Reviews each step: math, tests, privacy, units | opus | No (runs tests) |

## Suggested workflow per phase
1. "Use coach-architect to review the codebase and plan Phase 1." Approve or adjust the plan.
2. For each step, the main session hands work to the right builder (or ask by name, e.g. "use coach-formulas for the progression rules").
3. Domain agents write specs to `docs/coach/` first, then builders implement them.
4. "Use coach-reviewer on this step" before each commit.

Phase map: 1 architect + formulas + backend + ui + training-programmer + data-import-analyst; 2 nutrition-coach; 3 nutrition-coach + supplement-evidence; 4 bloodwork-explainer; 5 data-import-analyst (wearables).

## Tuning
- Want cheaper runs? Change `model: opus` to `sonnet` on the domain agents.
- The descriptions decide when Claude delegates automatically; edit them if an agent is picked too often or too rarely.

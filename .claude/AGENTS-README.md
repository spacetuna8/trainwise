# Claude Code subagents for the fitness coach app

## Install
Copy the 10 agent files (everything here except this README) into the **trainwise** repo (not GymTracker, which stays read-only):

```
trainwise/.claude/agents/
```

Windows PowerShell, from this folder: `Copy-Item *.md -Exclude README.md ..\path\to\trainwise\.claude\agents\`

Restart Claude Code (or run `/agents`) and they appear in the list. Commit them so they travel with the repo.
Also copy `../supplement-coach-prompt.md` to `docs/coach/supplement-coach-prompt.md` in the repo; `supplement-evidence` uses it as its source of truth.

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

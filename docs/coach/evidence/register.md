# Evidence register

One row per claim, rule, dose or threshold the app or its coach uses. Domain agents add rows; `coach-reviewer` checks that every user-facing health claim has one.

Grades: A strong (several meta-analyses agree), B moderate, C weak or mixed, D not supported. "uncertain" is allowed.

| Area | Claim or rule | Grade | Source (PMID or DOI) | Checked on | Used in |
|---|---|---|---|---|---|
| Training | Weekly sets per muscle: more sets go with more growth; 10+ sets per muscle per week in the top group (Today screen targets 8–14) | B | PMID 27433992 | 2026-12-15 | `src/lib/today.ts` (MUSCLE_TARGETS) |

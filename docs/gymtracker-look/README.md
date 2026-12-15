# Today and Routines, matched to GymTracker

Noah prefers GymTracker's layout, so TrainWise's Today and Routines screens follow it one to one, keeping the
TrainWise extras (RPE targets, Supabase data, offline saving). This spec was written by reading GymTracker
(read-only) and rendering it with sample data. No GymTracker code is used; only the layout, sizes and colours.

Screenshots of GymTracker 2.13 (sample data): [Today](gymtracker-today.png) · [Routines](gymtracker-routines.png)

## Look

- **Palette** (`src/index.css`): bg `#161412`, surface `#201d1a`, lines `#2a2622` / `#3a342e`, ink `#f1ebe3`,
  ink-2 `#a39a8f`, ink-3 `#918879`, accent `#e0855a`, accent-ink `#f0b394`, track `#2e2924`.
- **Type:** DM Sans for text, Instrument Serif for titles and big numbers (42 / 34 / 28 px). Labels are 11 px
  uppercase with 0.06em letter spacing ("kickers").
- **Shapes:** pill buttons (999 px), cards 20 px radius, tap targets at least 44 px (36 px chips with an enlarged hit area).
- **Sections** on Today are full width, separated by 1 px lines, 20 px side padding. Routine cards sit 14 px from the edges.

## Shell

- Top bar: `SESSION 010 · TUE 15.12` (sessions logged + 1, local date) and a round initials button (opens Me).
- Bottom tabs: uppercase labels, the current one in accent with a 2 px accent line on top.
  GymTracker: Today, Routines, History, Progress. TrainWise: Today, Routines, Body, Me.

## Today, top to bottom

1. **Next session:** kicker `NEXT IN ROTATION` (accent) with `PUSH · LAST 6D AGO` on the right, day name in serif,
   one row per exercise: name, `sets×min–max`, next weight (accent when it goes up). Big accent
   `Start session ▸` button, then `OR START` chips for up to 3 other days.
   - TrainWise: next weight comes from the RPE-aware suggestion (`src/lib/progression.ts`). Adds `· REST DAY` on a
     non-training day. Weekly programs say `TODAY` or `NEXT UP`.
   - GymTracker's fixed "week 6 of 6" deload banner is not copied: TrainWise suggests a lighter week per exercise
     when a lift stalls (Noah's decision), shown in the logger.
2. **This week:** `THIS WEEK · 1 OF 3` with one dot per session of the goal, week streak in serif on the right.
   Goal = `targets.sessions_per_week` (3 by default). The streak counts Monday–Sunday weeks that hit the goal;
   the current week counts once it is reached.
3. **Last 4 weeks** (left half): Monday-first grid of 28 dots, trained days in accent, today outlined, future
   days hollow, `9 TRAINING DAYS` below.
4. **Bodyweight** (right half): latest weight in serif, sparkline of the last 12, kg field with `LOG`.
   Saves a row in `body_measurements` (30–300 kg, comma or dot).
5. **Sets · last 7 days / target:** one bar per muscle, one block per working set (warm-ups excluded), blocks past
   the target in lighter accent. Targets as in GymTracker: chest 12, back 14, shoulders 12, biceps 10, triceps 10,
   abs 8, quads 12, hamstrings 10. Each set counts for every primary muscle of the exercise.
   Evidence: more weekly sets go with more muscle growth, with 10+ sets per muscle per week in the top group
   (Schoenfeld, Ogborn & Krieger 2017, meta-analysis, PMID 27433992,
   [doi:10.1080/02640414.2016.1210197](https://doi.org/10.1080/02640414.2016.1210197)), grade B. Guidance, not medical advice.
6. **TrainWise extra:** daily calorie and macro targets card.

## Routines

- Header: `Routines` in serif with an outlined accent pill on the right (GymTracker: `+ New routine`;
  TrainWise for now: `Change program`). Hint: "Rotation goes top to bottom. Use ↑ to reorder."
- One card per day: name in serif, `NEXT` badge on the next day, meta `8 EXERCISES · 24 SETS · LAST 6D AGO`,
  round ↑ button (not on the first card), rows of name / `sets×reps` / rest (`2:30`), then a `Start` button
  (filled accent on the next day, outlined otherwise).
- Reordering swaps positions in `program_days`. The rotation follows the last session's day id, so moving days
  never skips or repeats a day.

## Logger and extras (later PRs)

- Logger list view and Focus view (PR 11), full-screen rest timer in Focus (saved with the workout), session
  complete screen, weekly weigh-in reminder (Sunday), routine editor with `Edit` and `+ New routine`.
- Differences on purpose: exercises come from the library (or the user's own, `custom_exercises`), not free
  text, so history stays linked; each exercise also has a target RPE; waist and arm reminders wait for step 7.

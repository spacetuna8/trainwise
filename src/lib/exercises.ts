// Exercise library. Kept in code (not the database) so it is versioned, reviewed and testable.
// Slugs are stable IDs stored in the database: never rename one, add a new entry instead.

export type Equipment = 'Barbell' | 'Dumbbells' | 'Machines' | 'Cables' | 'Pull-up bar' | 'Bench' | 'Bands' | 'Kettlebells'

export type Muscle = 'Chest' | 'Back' | 'Shoulders' | 'Traps' | 'Biceps' | 'Triceps' | 'Quads' | 'Hamstrings' | 'Glutes' | 'Adductors' | 'Calves' | 'Abs'

export type Pattern =
  | 'squat'
  | 'hinge'
  | 'lunge'
  | 'horizontal_push'
  | 'incline_push'
  | 'vertical_push'
  | 'horizontal_pull'
  | 'vertical_pull'
  | 'knee_flexion'
  | 'knee_extension'
  | 'lateral_raise'
  | 'rear_delt'
  | 'biceps'
  | 'triceps'
  | 'calves'
  | 'core'
  | 'chest_fly'
  | 'hip_isolation'
  | 'shrug'

export type Exercise = {
  slug: string
  name: string
  /** 'custom' for exercises the user added. */
  pattern: Pattern | 'custom'
  primary: Muscle[]
  /** Every item is needed. An empty list means body weight only. */
  needs: Equipment[]
  compound: boolean
  /** Lower-body lifts progress in bigger steps. */
  lower: boolean
}

const ex = (slug: string, name: string, pattern: Pattern, primary: Muscle[], needs: Equipment[], compound: boolean, lower = false): Exercise => ({
  slug, name, pattern, primary, needs, compound, lower,
})

export const EXERCISES: Exercise[] = [
  // Squat / knee dominant
  ex('back-squat', 'Back Squat', 'squat', ['Quads', 'Glutes'], ['Barbell'], true, true),
  ex('hack-squat', 'Hack Squat', 'squat', ['Quads'], ['Machines'], true, true),
  ex('leg-press', 'Leg Press', 'squat', ['Quads', 'Glutes'], ['Machines'], true, true),
  ex('goblet-squat', 'Goblet Squat', 'squat', ['Quads', 'Glutes'], ['Dumbbells'], true, true),
  ex('kb-goblet-squat', 'Kettlebell Goblet Squat', 'squat', ['Quads', 'Glutes'], ['Kettlebells'], true, true),
  ex('band-squat', 'Banded Squat', 'squat', ['Quads', 'Glutes'], ['Bands'], true, true),
  // Hinge
  ex('romanian-deadlift', 'Romanian Deadlift', 'hinge', ['Hamstrings', 'Glutes'], ['Barbell'], true, true),
  ex('db-romanian-deadlift', 'Dumbbell Romanian Deadlift', 'hinge', ['Hamstrings', 'Glutes'], ['Dumbbells'], true, true),
  ex('kb-swing', 'Kettlebell Swing', 'hinge', ['Hamstrings', 'Glutes'], ['Kettlebells'], true, true),
  ex('cable-pull-through', 'Cable Pull-Through', 'hinge', ['Hamstrings', 'Glutes'], ['Cables'], true, true),
  ex('band-good-morning', 'Banded Good Morning', 'hinge', ['Hamstrings', 'Glutes'], ['Bands'], true, true),
  // Lunge
  ex('bulgarian-split-squat', 'Bulgarian Split Squat', 'lunge', ['Quads', 'Glutes'], ['Dumbbells', 'Bench'], true, true),
  ex('db-walking-lunge', 'Dumbbell Walking Lunge', 'lunge', ['Quads', 'Glutes'], ['Dumbbells'], true, true),
  ex('reverse-lunge', 'Reverse Lunge', 'lunge', ['Quads', 'Glutes'], [], true, true),
  // Horizontal push
  ex('bench-press', 'Bench Press', 'horizontal_push', ['Chest', 'Triceps'], ['Barbell', 'Bench'], true),
  ex('db-bench-press', 'Dumbbell Bench Press', 'horizontal_push', ['Chest', 'Triceps'], ['Dumbbells', 'Bench'], true),
  ex('machine-chest-press', 'Machine Chest Press', 'horizontal_push', ['Chest', 'Triceps'], ['Machines'], true),
  ex('push-up', 'Push-Up', 'horizontal_push', ['Chest', 'Triceps'], [], true),
  // Incline push
  ex('incline-db-press', 'Incline Dumbbell Press', 'incline_push', ['Chest', 'Shoulders'], ['Dumbbells', 'Bench'], true),
  ex('incline-bench-press', 'Incline Bench Press', 'incline_push', ['Chest', 'Shoulders'], ['Barbell', 'Bench'], true),
  ex('incline-machine-press', 'Incline Machine Press', 'incline_push', ['Chest', 'Shoulders'], ['Machines'], true),
  ex('decline-push-up', 'Feet-Elevated Push-Up', 'incline_push', ['Chest', 'Shoulders'], [], true),
  // Vertical push
  ex('overhead-press', 'Overhead Press', 'vertical_push', ['Shoulders', 'Triceps'], ['Barbell'], true),
  ex('seated-db-press', 'Seated Dumbbell Shoulder Press', 'vertical_push', ['Shoulders', 'Triceps'], ['Dumbbells', 'Bench'], true),
  ex('machine-shoulder-press', 'Machine Shoulder Press', 'vertical_push', ['Shoulders', 'Triceps'], ['Machines'], true),
  ex('pike-push-up', 'Pike Push-Up', 'vertical_push', ['Shoulders', 'Triceps'], [], true),
  // Horizontal pull
  ex('chest-supported-row', 'Chest-Supported Row', 'horizontal_pull', ['Back'], ['Machines'], true),
  ex('barbell-row', 'Barbell Row', 'horizontal_pull', ['Back'], ['Barbell'], true),
  ex('db-row', 'One-Arm Dumbbell Row', 'horizontal_pull', ['Back'], ['Dumbbells', 'Bench'], true),
  ex('seated-cable-row', 'Seated Cable Row', 'horizontal_pull', ['Back'], ['Cables'], true),
  ex('band-row', 'Band Row', 'horizontal_pull', ['Back'], ['Bands'], true),
  // Vertical pull
  ex('lat-pulldown', 'Lat Pulldown', 'vertical_pull', ['Back', 'Biceps'], ['Cables'], true),
  ex('pull-up', 'Pull-Up', 'vertical_pull', ['Back', 'Biceps'], ['Pull-up bar'], true),
  ex('band-pulldown', 'Band Pulldown', 'vertical_pull', ['Back', 'Biceps'], ['Bands'], true),
  // Knee flexion / extension
  ex('lying-leg-curl', 'Lying Leg Curl', 'knee_flexion', ['Hamstrings'], ['Machines'], false, true),
  ex('seated-leg-curl', 'Seated Leg Curl', 'knee_flexion', ['Hamstrings'], ['Machines'], false, true),
  ex('nordic-curl', 'Nordic Curl (assisted)', 'knee_flexion', ['Hamstrings'], [], false, true),
  ex('leg-extension', 'Leg Extension', 'knee_extension', ['Quads'], ['Machines'], false, true),
  ex('sissy-squat', 'Sissy Squat (assisted)', 'knee_extension', ['Quads'], [], false, true),
  // Shoulders
  ex('cable-lateral-raise', 'Cable Lateral Raise', 'lateral_raise', ['Shoulders'], ['Cables'], false),
  ex('db-lateral-raise', 'Dumbbell Lateral Raise', 'lateral_raise', ['Shoulders'], ['Dumbbells'], false),
  ex('band-lateral-raise', 'Band Lateral Raise', 'lateral_raise', ['Shoulders'], ['Bands'], false),
  ex('face-pull', 'Face Pull', 'rear_delt', ['Shoulders', 'Back'], ['Cables'], false),
  ex('reverse-pec-deck', 'Reverse Pec Deck', 'rear_delt', ['Shoulders'], ['Machines'], false),
  ex('db-rear-delt-fly', 'Dumbbell Rear Delt Fly', 'rear_delt', ['Shoulders'], ['Dumbbells'], false),
  ex('band-pull-apart', 'Band Pull-Apart', 'rear_delt', ['Shoulders'], ['Bands'], false),
  // Chest fly
  ex('cable-fly', 'Cable Fly', 'chest_fly', ['Chest'], ['Cables'], false),
  ex('pec-deck', 'Pec Deck', 'chest_fly', ['Chest'], ['Machines'], false),
  ex('db-fly', 'Dumbbell Fly', 'chest_fly', ['Chest'], ['Dumbbells', 'Bench'], false),
  // Arms
  ex('incline-db-curl', 'Incline Dumbbell Curl', 'biceps', ['Biceps'], ['Dumbbells', 'Bench'], false),
  ex('db-curl', 'Dumbbell Curl', 'biceps', ['Biceps'], ['Dumbbells'], false),
  ex('cable-curl', 'Cable Curl', 'biceps', ['Biceps'], ['Cables'], false),
  ex('barbell-curl', 'Barbell Curl', 'biceps', ['Biceps'], ['Barbell'], false),
  ex('band-curl', 'Band Curl', 'biceps', ['Biceps'], ['Bands'], false),
  ex('tricep-pushdown', 'Tricep Pushdown', 'triceps', ['Triceps'], ['Cables'], false),
  ex('overhead-db-extension', 'Overhead Dumbbell Extension', 'triceps', ['Triceps'], ['Dumbbells'], false),
  ex('skull-crusher', 'Skull Crusher', 'triceps', ['Triceps'], ['Barbell', 'Bench'], false),
  ex('band-pushdown', 'Band Pushdown', 'triceps', ['Triceps'], ['Bands'], false),
  ex('bench-dip', 'Bench Dip', 'triceps', ['Triceps'], ['Bench'], false),
  // Calves and core
  ex('machine-calf-raise', 'Machine Calf Raise', 'calves', ['Calves'], ['Machines'], false, true),
  ex('db-calf-raise', 'Dumbbell Calf Raise', 'calves', ['Calves'], ['Dumbbells'], false, true),
  ex('calf-raise', 'Standing Calf Raise', 'calves', ['Calves'], [], false, true),
  ex('cable-crunch', 'Cable Crunch', 'core', ['Abs'], ['Cables'], false),
  ex('hanging-leg-raise', 'Hanging Leg Raise', 'core', ['Abs'], ['Pull-up bar'], false),
  ex('plank', 'Plank', 'core', ['Abs'], [], false),
  // Added for Noah's existing Push / Pull / Shoulders & Abs / Legs routine (not used by the auto builder).
  ex('deadlift', 'Deadlift', 'hinge', ['Hamstrings', 'Glutes', 'Back'], ['Barbell'], true, true),
  ex('hip-thrust', 'Hip Thrust', 'hinge', ['Glutes'], ['Barbell', 'Bench'], true, true),
  ex('machine-row', 'Machine Row', 'horizontal_pull', ['Back'], ['Machines'], true),
  ex('upper-back-row', 'Upper Back Row', 'horizontal_pull', ['Back', 'Shoulders'], ['Machines'], true),
  ex('dip', 'Dips', 'horizontal_push', ['Chest', 'Triceps'], [], true),
  ex('machine-dip', 'Dip Machine', 'triceps', ['Triceps', 'Chest'], ['Machines'], false),
  ex('jm-press', 'JM Press', 'triceps', ['Triceps'], ['Barbell', 'Bench'], false),
  ex('triceps-extension', 'Triceps Extension', 'triceps', ['Triceps'], ['Cables'], false),
  ex('machine-curl', 'Arm Curl Machine', 'biceps', ['Biceps'], ['Machines'], false),
  ex('preacher-curl', 'Preacher Curl', 'biceps', ['Biceps'], ['Machines'], false),
  ex('machine-lateral-raise', 'Delt Machine', 'lateral_raise', ['Shoulders'], ['Machines'], false),
  ex('cable-pull', 'Cable Pulls', 'rear_delt', ['Shoulders', 'Back'], ['Cables'], false),
  ex('shrug', 'Shrugs', 'shrug', ['Traps'], ['Dumbbells'], false),
  ex('rotary-torso', 'Rotary Torso', 'core', ['Abs'], ['Machines'], false),
  ex('leg-raise', 'Leg Raise', 'core', ['Abs'], [], false),
  ex('hip-adduction', 'Hip Adduction (inner)', 'hip_isolation', ['Adductors'], ['Machines'], false, true),
  ex('hip-abduction', 'Hip Abduction (outer)', 'hip_isolation', ['Glutes'], ['Machines'], false, true),
]

const BY_SLUG = new Map(EXERCISES.map((e) => [e.slug, e]))
let CUSTOM: Exercise[] = []

export function exerciseBySlug(slug: string): Exercise | undefined {
  return BY_SLUG.get(slug) ?? CUSTOM.find((e) => e.slug === slug)
}

/** Muscles a user can pick for their own exercise ('Other' counts for no muscle). */
export const CUSTOM_MUSCLES = ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Abs', 'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Other'] as const
export type CustomMuscle = (typeof CUSTOM_MUSCLES)[number]
export type CustomExerciseRow = { id: string; name: string; muscle: CustomMuscle; bodyweight: boolean }

export const customSlug = (id: string) => `custom-${id}`

/** A user's own exercise in library form. */
export function fromCustom(r: CustomExerciseRow): Exercise {
  const lower = ['Quads', 'Hamstrings', 'Glutes', 'Calves'].includes(r.muscle)
  return { slug: customSlug(r.id), name: r.name.trim(), pattern: 'custom', primary: r.muscle === 'Other' ? [] : [r.muscle as Muscle], needs: r.bodyweight ? [] : ['Machines'] /* any load; only empty matters (bodyweight) */, compound: false, lower }
}

/** Makes the user's own exercises known to the app (names, muscles, search). */
export function setCustomExercises(rows: CustomExerciseRow[]): void {
  CUSTOM = rows.map(fromCustom)
}

/** Adds one just-created exercise without a reload. */
export function addCustomExercise(row: CustomExerciseRow): void {
  CUSTOM = [...CUSTOM.filter((e) => e.slug !== customSlug(row.id)), fromCustom(row)]
}

/** Library plus the user's own exercises. */
export const allExercises = (): Exercise[] => [...EXERCISES, ...CUSTOM]

/** Preference order per pattern: the first exercise the user has the equipment for wins. */
export const PREFERENCE: Record<Pattern, string[]> = {
  squat: ['back-squat', 'hack-squat', 'leg-press', 'goblet-squat', 'kb-goblet-squat', 'band-squat'],
  hinge: ['romanian-deadlift', 'db-romanian-deadlift', 'cable-pull-through', 'kb-swing', 'band-good-morning'],
  lunge: ['bulgarian-split-squat', 'db-walking-lunge', 'reverse-lunge'],
  horizontal_push: ['bench-press', 'db-bench-press', 'machine-chest-press', 'push-up'],
  incline_push: ['incline-db-press', 'incline-bench-press', 'incline-machine-press', 'decline-push-up'],
  vertical_push: ['overhead-press', 'seated-db-press', 'machine-shoulder-press', 'pike-push-up'],
  horizontal_pull: ['chest-supported-row', 'seated-cable-row', 'db-row', 'barbell-row', 'band-row'],
  vertical_pull: ['lat-pulldown', 'pull-up', 'band-pulldown'],
  knee_flexion: ['lying-leg-curl', 'seated-leg-curl', 'nordic-curl'],
  knee_extension: ['leg-extension', 'sissy-squat'],
  lateral_raise: ['cable-lateral-raise', 'db-lateral-raise', 'band-lateral-raise'],
  rear_delt: ['face-pull', 'reverse-pec-deck', 'db-rear-delt-fly', 'band-pull-apart'],
  chest_fly: ['cable-fly', 'pec-deck', 'db-fly'],
  biceps: ['incline-db-curl', 'cable-curl', 'db-curl', 'barbell-curl', 'band-curl'],
  triceps: ['tricep-pushdown', 'overhead-db-extension', 'skull-crusher', 'band-pushdown', 'bench-dip'],
  calves: ['machine-calf-raise', 'db-calf-raise', 'calf-raise'],
  core: ['cable-crunch', 'hanging-leg-raise', 'plank'],
  hip_isolation: ['hip-abduction', 'hip-adduction'],
  shrug: ['shrug'],
}

/** Picks the preferred exercise for a pattern given the user's equipment, or null if none fits. */
export function pickExercise(pattern: Pattern, equipment: readonly string[]): Exercise | null {
  for (const slug of PREFERENCE[pattern]) {
    const e = BY_SLUG.get(slug)!
    if (e.needs.every((n) => equipment.includes(n))) return e
  }
  return null
}

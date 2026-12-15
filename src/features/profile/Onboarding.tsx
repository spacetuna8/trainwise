import { useState, type ReactNode } from 'react'
import {
  ACTIVITY_OPTIONS,
  DIET_OPTIONS,
  emptyOnboarding,
  EQUIPMENT_OPTIONS,
  EXPERIENCE_OPTIONS,
  GOAL_OPTIONS,
  pageErrors,
  PAGES,
  validate,
  WEEKDAYS,
  type Errors,
  type OnboardingInput,
  type Profile,
} from '../../lib/profile'

const TITLES = ['About you', 'Your goal', 'Your training', 'Food and health']
const SUBS = [
  'Used to work out your calorie needs.',
  'This sets your calories and how your program progresses.',
  'Your program is built around the days you can train.',
  'Optional. Helps with meals later and keeps training safe.',
]

type Props = {
  initial: Profile | null
  latestWeightKg: number | null
  onSave: (input: OnboardingInput) => Promise<void>
  onCancel?: () => void
}

export function Onboarding({ initial, latestWeightKg, onSave, onCancel }: Props) {
  const [v, setV] = useState<OnboardingInput>(() => emptyOnboarding(initial, latestWeightKg))
  const [page, setPage] = useState(0)
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const last = page === PAGES.length - 1

  const set = <K extends keyof OnboardingInput>(k: K, val: OnboardingInput[K]) => {
    setV((s) => ({ ...s, [k]: val }))
    setErrors((e) => ({ ...e, [k]: undefined }))
  }
  const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item])

  async function next() {
    const e = pageErrors(validate(v), page)
    setErrors(e)
    if (Object.keys(e).length) return
    if (!last) return setPage(page + 1)
    setBusy(true)
    setSaveError(null)
    try {
      await onSave(v)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : String(err))
      setBusy(false)
    }
  }

  return (
    <main className="screen auth onboarding">
      <div className="steps" aria-label={`Step ${page + 1} of ${PAGES.length}`}>
        {PAGES.map((_, i) => (
          <span key={i} className={i <= page ? 'on' : ''} />
        ))}
      </div>
      <h1>{TITLES[page]}</h1>
      <p className="sub">{SUBS[page]}</p>

      <div className="card form">
        {page === 0 && (
          <>
            <Field id="display_name" label="Name (optional)" error={errors.display_name}>
              <input id="display_name" autoComplete="given-name" value={v.display_name} onChange={(e) => set('display_name', e.target.value)} />
            </Field>
            <Field id="birth_date" label="Birth date" error={errors.birth_date}>
              <input id="birth_date" type="date" value={v.birth_date} onChange={(e) => set('birth_date', e.target.value)} />
            </Field>
            <Choice
              label="Sex (for calorie maths)"
              error={errors.sex}
              options={[['male', 'Male'], ['female', 'Female']]}
              value={v.sex}
              onPick={(x) => set('sex', x as OnboardingInput['sex'])}
            />
            <div className="row2">
              <Field id="height_cm" label="Height (cm)" error={errors.height_cm}>
                <input id="height_cm" inputMode="decimal" value={v.height_cm} onChange={(e) => set('height_cm', e.target.value)} placeholder="180" />
              </Field>
              <Field id="weight_kg" label="Weight (kg)" error={errors.weight_kg}>
                <input id="weight_kg" inputMode="decimal" value={v.weight_kg} onChange={(e) => set('weight_kg', e.target.value)} placeholder="78" />
              </Field>
            </div>
          </>
        )}

        {page === 1 && (
          <>
            <Cards label="Main goal (pick the one that fits best)" error={errors.goal} options={GOAL_OPTIONS} value={v.goal} onPick={(x) => set('goal', x)} />
            <Field id="goal_weight_kg" label={v.goal === 'recomp' ? 'Goal weight in kg (optional; below your weight adds a small deficit)' : 'Goal weight in kg (optional)'} error={errors.goal_weight_kg}>
              <input id="goal_weight_kg" inputMode="decimal" value={v.goal_weight_kg} onChange={(e) => set('goal_weight_kg', e.target.value)} placeholder="75" />
            </Field>
            <Cards label="Training experience" error={errors.experience} options={EXPERIENCE_OPTIONS} value={v.experience} onPick={(x) => set('experience', x)} />
            <Cards label="Daily activity outside the gym" error={errors.activity_level} options={ACTIVITY_OPTIONS} value={v.activity_level} onPick={(x) => set('activity_level', x)} />
          </>
        )}

        {page === 2 && (
          <>
            <Chips
              label="Days you can train"
              error={errors.training_weekdays}
              options={WEEKDAYS.map(([n, l]) => [n, l])}
              selected={v.training_weekdays}
              onToggle={(n) => set('training_weekdays', toggle(v.training_weekdays, n))}
            />
            <Field id="session_minutes" label="Minutes per session" error={errors.session_minutes}>
              <input id="session_minutes" inputMode="numeric" value={v.session_minutes} onChange={(e) => set('session_minutes', e.target.value)} />
            </Field>
            <Chips
              label="Equipment you have"
              error={errors.equipment}
              options={EQUIPMENT_OPTIONS.map((x) => [x, x])}
              selected={v.equipment}
              onToggle={(x) => set('equipment', toggle(v.equipment, x))}
            />
          </>
        )}

        {page === 3 && (
          <>
            <Chips
              label="Diet"
              options={DIET_OPTIONS.map((x) => [x, x])}
              selected={v.diet_prefs}
              onToggle={(x) => set('diet_prefs', toggle(v.diet_prefs, x))}
            />
            <Field id="allergies" label="Allergies or foods to avoid (comma separated)" error={errors.allergies}>
              <input id="allergies" value={v.allergies} onChange={(e) => set('allergies', e.target.value)} placeholder="peanuts, shellfish" />
            </Field>
            <Field id="injuries" label="Injuries or pain to train around" error={errors.injuries}>
              <textarea id="injuries" rows={3} value={v.injuries} onChange={(e) => set('injuries', e.target.value)} placeholder="e.g. left shoulder hurts on overhead press" />
            </Field>
          </>
        )}

        <button className="primary" type="button" onClick={() => void next()} disabled={busy}>
          {busy ? 'Saving…' : last ? 'Finish' : 'Next'}
        </button>
        {page > 0 && (
          <button className="link" type="button" onClick={() => setPage(page - 1)}>
            Back
          </button>
        )}
        {onCancel && page === 0 && (
          <button className="link" type="button" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
      {saveError && (
        <p className="error" role="alert">
          Couldn't save: {saveError}
        </p>
      )}
    </main>
  )
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error && <span className="field-error">{error}</span>}
    </div>
  )
}

function Choice({ label, error, options, value, onPick }: { label: string; error?: string; options: [string, string][]; value: string; onPick: (v: string) => void }) {
  return (
    <fieldset className="field">
      <legend>{label}</legend>
      <div className="seg">
        {options.map(([k, l]) => (
          <button key={k} type="button" aria-pressed={value === k} onClick={() => onPick(k)}>
            {l}
          </button>
        ))}
      </div>
      {error && <span className="field-error">{error}</span>}
    </fieldset>
  )
}

function Cards<T extends string>({ label, error, options, value, onPick }: { label: string; error?: string; options: [T, string, string][]; value: string; onPick: (v: T) => void }) {
  return (
    <fieldset className="field">
      <legend>{label}</legend>
      <div className="choices">
        {options.map(([k, l, d]) => (
          <button key={k} type="button" aria-pressed={value === k} onClick={() => onPick(k)}>
            <strong>{l}</strong>
            <span>{d}</span>
          </button>
        ))}
      </div>
      {error && <span className="field-error">{error}</span>}
    </fieldset>
  )
}

function Chips<T extends string | number>({ label, error, options, selected, onToggle }: { label: string; error?: string; options: [T, string][]; selected: T[]; onToggle: (v: T) => void }) {
  return (
    <fieldset className="field">
      <legend>{label}</legend>
      <div className="chips">
        {options.map(([k, l]) => (
          <button key={String(k)} type="button" aria-pressed={selected.includes(k)} onClick={() => onToggle(k)}>
            {l}
          </button>
        ))}
      </div>
      {error && <span className="field-error">{error}</span>}
    </fieldset>
  )
}

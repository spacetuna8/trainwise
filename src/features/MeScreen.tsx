import { ACTIVITY_OPTIONS, ageOn, EXPERIENCE_OPTIONS, GOAL_OPTIONS, WEEKDAYS } from '../lib/profile'
import { useAuth } from './auth/context'
import { useProfile } from './profile/context'
import { breakdownFor } from './targets/breakdown'
import { HowCalculated } from './targets/HowCalculated'

const label = <T extends string>(opts: [T, string, string][], v: T | null) => opts.find(([k]) => k === v)?.[1] ?? '–'

export function MeScreen() {
  const { session, signOut } = useAuth()
  const { profile: p, latestWeightKg, setEditing } = useProfile()
  const b = breakdownFor(p, latestWeightKg)
  const days = WEEKDAYS.filter(([n]) => p?.training_weekdays.includes(n)).map(([, l]) => l)

  return (
    <>
      <h1>{p?.display_name || 'Me'}</h1>
      <p className="sub">{session?.user.email ?? 'Signed in'}</p>

      {p && (
        <section className="card">
          <h2>Profile</h2>
          <dl className="summary">
            <dt>Age</dt>
            <dd>{p.birth_date ? ageOn(p.birth_date) : '–'}</dd>
            <dt>Height</dt>
            <dd>{p.height_cm ? `${p.height_cm} cm` : '–'}</dd>
            <dt>Weight</dt>
            <dd>{latestWeightKg ? `${latestWeightKg} kg` : '–'}</dd>
            <dt>Goal</dt>
            <dd>
              {label(GOAL_OPTIONS, p.goal)}
              {p.goal_weight_kg ? `, ${p.goal_weight_kg} kg` : ''}
            </dd>
            <dt>Experience</dt>
            <dd>{label(EXPERIENCE_OPTIONS, p.experience)}</dd>
            <dt>Activity</dt>
            <dd>{label(ACTIVITY_OPTIONS, p.activity_level)}</dd>
            <dt>Train on</dt>
            <dd>{days.join(', ') || '–'}</dd>
            <dt>Equipment</dt>
            <dd>{p.equipment.join(', ') || '–'}</dd>
          </dl>
        </section>
      )}

      {b && <HowCalculated b={b} />}

      <div className="form">
        <button className="secondary" type="button" onClick={() => setEditing(true)}>
          Edit profile
        </button>
        <button className="secondary" type="button" onClick={() => void signOut()}>
          Sign out
        </button>
      </div>
    </>
  )
}

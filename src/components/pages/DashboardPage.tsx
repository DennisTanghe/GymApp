import type { Exercise, PageId, WeekDay, WorkoutSession } from '../../types'
import { Icon } from '../atoms/Icon'
import { StatCard } from '../molecules/StatCard'
import { SectionHeading } from '../molecules/SectionHeading'

interface DashboardPageProps {
  exercises: Exercise[]
  sessions: WorkoutSession[]
  totalSets: number
  workoutDays: WeekDay[]
  onNavigate: (page: PageId) => void
  onStartWorkout: () => void
  onSelectExercise: (exerciseId: string) => void
}

export function DashboardPage({
  exercises,
  sessions,
  totalSets,
  workoutDays,
  onNavigate,
  onStartWorkout,
  onSelectExercise,
}: DashboardPageProps) {
  const recentSessions = [...sessions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4)
  const favorites = exercises.filter((exercise) => exercise.favorite).slice(0, 3)

  return (
    <section className="page-section">
      <div className="welcome-row">
        <div>
          <p className="eyebrow"><span className="eyebrow-line" /> YOUR TRAINING JOURNAL</p>
          <h1>A little stronger,<br /><span>every session.</span></h1>
          <p className="welcome-copy">Your progress is built one rep at a time. Ready to get moving?</p>
          <button className="primary-button" onClick={onStartWorkout}><Icon name="plus" size={18} /> Log a workout <Icon name="arrow" size={17} /></button>
        </div>
        <div className="hero-illustration" aria-hidden="true">
          <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" /><div className="hero-sun" />
          <svg viewBox="0 0 210 235">
            <path d="M104 49c-9 0-15-7-15-16s6-16 15-16 15 7 15 16-6 16-15 16Z" />
            <path d="m104 51-6 48 30 26M99 65l-35 22-21 1M105 99l-27 44-5 54M128 125l31 33 7 43M63 87 49 71M160 158l-12 8" />
            <path d="M68 73h22M140 107l18 5" /><path d="M62 205h27m57 0h27" />
          </svg>
          <span className="hero-label">SHOW UP<br />FOR YOURSELF</span>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard icon="dumbbell" label="EXERCISES" value={exercises.length} suffix="movements" note="In your personal library" tone="mint" />
        <StatCard icon="check" label="WORKOUTS LOGGED" value={sessions.length} suffix="sessions" note="Your effort adds up" tone="peach" />
        <StatCard icon="spark" label="SETS COMPLETED" value={totalSets} suffix="total sets" note="Every rep counts" tone="lilac" />
        <div className="stat-card week-stat">
          <div className="stat-label">THIS WEEK</div>
          <div className="week-dots">{workoutDays.map((day, index) => <div key={index}><span className={`week-dot ${day.active ? 'done' : ''}`}>{day.active && <Icon name="check" size={13} />}</span><small>{day.day}</small></div>)}</div>
          <div className="stat-note">{workoutDays.filter((day) => day.active).length} active {workoutDays.filter((day) => day.active).length === 1 ? 'day' : 'days'} this week</div>
        </div>
      </div>

      <div className="home-columns">
        <section className="panel recent-panel">
          <SectionHeading eyebrow="KEEP THE MOMENTUM" title="Recent workouts" action={<button className="text-button" onClick={() => onNavigate('history')}>View all <Icon name="arrow" size={15} /></button>} />
          {recentSessions.length ? (
            <div className="recent-list">{recentSessions.map((session) => {
              const setCount = session.entries.reduce((sum, entry) => sum + entry.sets.length, 0)
              return (
                <div className="recent-row" key={session.id}>
                  <span className="recent-icon"><Icon name="dumbbell" size={17} /></span>
                  <div className="recent-info"><strong>{session.entries.map((entry) => entry.exerciseName).join(', ')}</strong><span>{new Date(`${session.date}T12:00:00`).toLocaleDateString('en', { month: 'short', day: 'numeric' })} · {setCount} sets</span></div>
                  <span className="recent-arrow"><Icon name="arrow" size={16} /></span>
                </div>
              )
            })}</div>
          ) : (
            <div className="empty-mini"><span className="empty-icon"><Icon name="spark" /></span><div><strong>Your story starts here.</strong><p>Log a workout to see it show up here.</p></div></div>
          )}
        </section>
        <section className="panel quick-panel">
          <SectionHeading eyebrow="PICK UP WHERE YOU LEFT OFF" title="Explore exercises" action={<button className="icon-button" aria-label="View exercise library" onClick={() => onNavigate('library')}><Icon name="arrow" size={17} /></button>} />
          <div className="quick-exercises">
            {favorites.map((exercise) => (
              <button className="quick-exercise" key={exercise.id} onClick={() => onSelectExercise(exercise.id)}>
                <span className="exercise-thumb"><Icon name="body" size={21} /></span>
                <span className="quick-name">{exercise.name}</span><span className="quick-muscle">{exercise.muscles.join(', ')}</span><Icon name="arrow" size={15} />
              </button>
            ))}
            {!favorites.length && <p className="soft-copy">Favorite exercises to pin them here.</p>}
          </div>
        </section>
      </div>
    </section>
  )
}

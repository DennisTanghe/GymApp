import type { Exercise, PageId, WeekDay, WorkoutSession } from '../../types'
import { Icon } from '../atoms/Icon'
import { StatCard } from '../molecules/StatCard'
import { SectionHeading } from '../molecules/SectionHeading'
import { formatWorkoutTime } from '../../utils/date'
import motivationImage from '../../assets/motivation3.jfif'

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
  const recentSessions = [...sessions].sort((a, b) =>
    b.date.localeCompare(a.date) || (b.startTime || '').localeCompare(a.startTime || ''),
  ).slice(0, 4)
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
        <div className="hero-image-wrap" aria-hidden="true">
          <img className="hero-image" src={motivationImage} alt="" />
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
                  <div className="recent-info"><strong>{session.description || session.entries.map((entry) => entry.exerciseName).join(', ') || (session.isActive ? 'Workout in progress' : 'Workout session')}</strong><span>{new Date(`${session.date}T12:00:00`).toLocaleDateString('en', { month: 'short', day: 'numeric' })} · {formatWorkoutTime(session.startTime)} · {setCount} sets</span></div>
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

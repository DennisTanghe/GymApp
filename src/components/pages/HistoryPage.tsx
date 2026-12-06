import type { WorkoutSession } from '../../types'
import { Icon } from '../atoms/Icon'
import { EmptyState } from '../molecules/EmptyState'
import { PageHeading } from '../molecules/PageHeading'
import { formatWorkoutTime } from '../../utils/date'
import { formatWorkoutSet } from '../../utils/records'

interface HistoryPageProps {
  sessions: WorkoutSession[]
  totalSets: number
  onStartWorkout: () => void
  onRemoveSession: (sessionId: string) => void
}

export function HistoryPage({ sessions, totalSets, onStartWorkout, onRemoveSession }: HistoryPageProps) {
  const trackedExerciseCount = new Set(sessions.flatMap((session) => session.entries.map((entry) => entry.exerciseId))).size
  const sortedSessions = [...sessions].sort((a, b) =>
    b.date.localeCompare(a.date) || (b.startTime || '').localeCompare(a.startTime || ''),
  )

  return (
    <section className="page-section">
      <PageHeading eyebrow="YOUR PROGRESS" title="Workout history" description="Every session is a step forward." action={<button className="primary-button" onClick={onStartWorkout}><Icon name="plus" size={18} /> Log workout</button>} />
      <div className="history-summary">
        <div><span className="history-summary-label">TOTAL WORKOUTS</span><strong>{sessions.length}</strong><span>sessions logged</span></div>
        <div><span className="history-summary-label">TOTAL SETS</span><strong>{totalSets}</strong><span>sets completed</span></div>
        <div><span className="history-summary-label">EXERCISES TRACKED</span><strong>{trackedExerciseCount}</strong><span>movements trained</span></div>
      </div>
      {sessions.length ? (
        <div className="history-list">
          {sortedSessions.map((session) => (
            <article className="history-card" key={session.id}>
              <div className="history-date"><strong>{new Date(`${session.date}T12:00:00`).toLocaleDateString('en', { day: '2-digit' })}</strong><span>{new Date(`${session.date}T12:00:00`).toLocaleDateString('en', { month: 'short', year: 'numeric' })}</span><small>{formatWorkoutTime(session.startTime)}</small></div>
              <div className="history-details">
                {session.entries.map((entry, index) => <div key={`${entry.exerciseId}-${index}`} className="history-exercise"><strong>{entry.exerciseName}</strong><span>{entry.sets.map((set) => formatWorkoutSet(set, entry.trackingType)).join('  ·  ')}</span></div>)}
              </div>
              <button className="remove-set history-delete" onClick={() => onRemoveSession(session.id)} aria-label="Delete workout"><Icon name="trash" size={17} /></button>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState icon="clock" title="Your next workout goes here." description="Start tracking sets and reps to see your progress build over time." action={<button className="primary-button" onClick={onStartWorkout}><Icon name="plus" size={17} /> Log your first workout</button>} />
      )}
    </section>
  )
}

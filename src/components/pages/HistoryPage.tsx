import { useState } from 'react'
import type { WorkoutSession } from '../../types'
import { Icon } from '../atoms/Icon'
import { EmptyState } from '../molecules/EmptyState'
import { PageHeading } from '../molecules/PageHeading'
import { formatWorkoutDuration, formatWorkoutTime } from '../../utils/date'

const PAGE_SIZE = 20

interface HistoryPageProps {
  sessions: WorkoutSession[]
  totalSets: number
  onStartWorkout: () => void
  onRemoveSession: (sessionId: string) => void
  onSelectSession: (sessionId: string) => void
}

export function HistoryPage({ sessions, totalSets, onStartWorkout, onRemoveSession, onSelectSession }: HistoryPageProps) {
  const [page, setPage] = useState(0)
  const trackedExerciseCount = new Set(sessions.flatMap((session) => session.entries.map((entry) => entry.exerciseId))).size
  const sortedSessions = [...sessions].sort((a, b) =>
    b.date.localeCompare(a.date) || (b.startTime || '').localeCompare(a.startTime || ''),
  )
  const pageCount = Math.ceil(sortedSessions.length / PAGE_SIZE)
  const currentPage = Math.min(page, Math.max(pageCount - 1, 0))
  const visibleSessions = sortedSessions.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE)

  return (
    <section className="page-section">
      <PageHeading eyebrow="YOUR PROGRESS" title="Workout history" description="Every session is a step forward." action={<button className="primary-button" onClick={onStartWorkout}><Icon name="plus" size={18} /> Log workout</button>} />
      <div className="history-summary">
        <div><span className="history-summary-label">TOTAL WORKOUTS</span><strong>{sessions.length}</strong><span>sessions logged</span></div>
        <div><span className="history-summary-label">TOTAL SETS</span><strong>{totalSets}</strong><span>sets completed</span></div>
        <div><span className="history-summary-label">EXERCISES TRACKED</span><strong>{trackedExerciseCount}</strong><span>movements trained</span></div>
      </div>
      {sessions.length ? (
        <>
          <div className="history-list">
            {visibleSessions.map((session) => {
              const exerciseCount = session.entries.length
              const setCount = session.entries.reduce((total, entry) => total + entry.sets.length, 0)
              return (
                <article className="history-card history-session-card" key={session.id}>
                  <button type="button" className="history-session-open" onClick={() => onSelectSession(session.id)}>
                    <span className="history-date"><strong>{new Date(`${session.date}T12:00:00`).toLocaleDateString('en', { day: '2-digit' })}</strong><span>{new Date(`${session.date}T12:00:00`).toLocaleDateString('en', { month: 'short', year: 'numeric' })}</span><small>{formatWorkoutTime(session.startTime)}</small></span>
                    <span className="history-session-info">
                      <strong>{session.description || (session.isActive ? 'Current workout' : 'Workout session')}</strong>
                      <span>{exerciseCount} {exerciseCount === 1 ? 'exercise' : 'exercises'} · {setCount} {setCount === 1 ? 'set' : 'sets'} · {session.isActive ? 'In progress' : formatWorkoutDuration(session.startTime, session.endTime)}</span>
                    </span>
                    <Icon name="arrow" size={17} />
                  </button>
                  <button className="remove-set history-delete" onClick={() => onRemoveSession(session.id)} aria-label="Delete workout"><Icon name="trash" size={17} /></button>
                </article>
              )
            })}
          </div>
          {pageCount > 1 && (
            <nav className="history-pagination" aria-label="Workout history pages">
              <button type="button" className="secondary-button" disabled={currentPage === 0} onClick={() => setPage((current) => Math.max(0, current - 1))}>Previous</button>
              <span>Page {currentPage + 1} of {pageCount} · {PAGE_SIZE} sessions per page</span>
              <button type="button" className="secondary-button" disabled={currentPage + 1 >= pageCount} onClick={() => setPage((current) => Math.min(pageCount - 1, current + 1))}>Next</button>
            </nav>
          )}
        </>
      ) : (
        <EmptyState icon="clock" title="Your next workout goes here." description="Start tracking sets and reps to see your progress build over time." action={<button className="primary-button" onClick={onStartWorkout}><Icon name="plus" size={17} /> Log your first workout</button>} />
      )}
    </section>
  )
}

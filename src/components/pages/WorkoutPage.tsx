import type { DraftSet, Exercise, WorkoutSession } from '../../types'
import { Icon } from '../atoms/Icon'
import { EmptyState } from '../molecules/EmptyState'
import { PageHeading } from '../molecules/PageHeading'
import { formatWorkoutTime } from '../../utils/date'
import { formatWorkoutSet } from '../../utils/records'

interface WorkoutPageProps {
  exercises: Exercise[]
  session: WorkoutSession | null
  date: string
  startTime: string
  description: string
  exerciseId: string
  sets: DraftSet[]
  saving: boolean
  onDateChange: (date: string) => void
  onStartTimeChange: (time: string) => void
  onDescriptionChange: (description: string) => void
  onExerciseChange: (exerciseId: string) => void
  onSetsChange: (sets: DraftSet[]) => void
  onStart: () => void
  onSaveDescription: () => void
  onSaveExercise: () => void
  onFinish: () => void
  onViewHistory: (exerciseId: string) => void
  onAddExercise: () => void
}

export function WorkoutPage({
  exercises,
  session,
  date,
  startTime,
  description,
  exerciseId,
  sets,
  saving,
  onDateChange,
  onStartTimeChange,
  onDescriptionChange,
  onExerciseChange,
  onSetsChange,
  onStart,
  onSaveDescription,
  onSaveExercise,
  onFinish,
  onViewHistory,
  onAddExercise,
}: WorkoutPageProps) {
  const exercise = exercises.find((item) => item.id === exerciseId)
  const trackingType = exercise?.trackingType || 'weighted'
  const canStart = Boolean(date && startTime)

  return (
    <section className="page-section workout-page">
      <PageHeading
        eyebrow={session ? 'CURRENT SESSION' : 'YOUR SESSION'}
        title={session ? 'Workout in progress' : 'Start a workout'}
        description={session ? 'Your session is saved as you go. You can leave and return any time.' : 'Save an empty session now, then log each exercise as you complete it.'}
        action={session ? <span className="today-pill">SESSION ACTIVE</span> : undefined}
      />
      {session ? (
        <div className="workout-form">
          <div className="workout-session-fields">
            <label className="field-label">WORKOUT DATE<input type="date" value={session.date} readOnly /></label>
            <label className="field-label">START TIME<input type="time" value={session.startTime || ''} readOnly /></label>
          </div>
          <div className="session-description">
            <label className="field-label" htmlFor="session-description">SESSION DESCRIPTION</label>
            <input id="session-description" type="text" maxLength={200} placeholder="e.g. Back and chest day" value={description} onChange={(event) => onDescriptionChange(event.target.value)} />
            <button type="button" className="secondary-button" disabled={saving || description === session.description} onClick={onSaveDescription}>
              {saving ? 'Saving...' : 'Save description'}
            </button>
          </div>

          <h2 className="workout-subheading">Logged exercises <span>{session.entries.length}</span></h2>
          {session.entries.length ? (
            <div className="workout-entry-list">
              {session.entries.map((entry, index) => (
                <article className="logged-exercise" key={entry.entryId || `${entry.exerciseId}-${index}`}>
                  <div className="logged-exercise-top"><strong>{entry.exerciseName}</strong><button type="button" className="text-button" onClick={() => onViewHistory(entry.exerciseId)}>History <Icon name="arrow" size={14} /></button></div>
                  <span>{entry.sets.map((set) => formatWorkoutSet(set, entry.trackingType)).join('  ·  ')}</span>
                </article>
              ))}
            </div>
          ) : (
            <p className="session-empty-copy">No exercises logged yet. Add your first exercise below.</p>
          )}

          {exercises.length ? (
            <div className="workout-entry-card add-exercise-card">
              <div className="workout-entry-heading"><span className="field-label">LOG AN EXERCISE</span></div>
              <label className="field-label" htmlFor="workout-exercise">EXERCISE</label>
              <select id="workout-exercise" value={exerciseId} onChange={(event) => onExerciseChange(event.target.value)} className="exercise-select">
                {exercises.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
              </select>
              {exercise && (
                <>
                  <div className="workout-exercise-preview">
                    <span className="exercise-thumb"><Icon name="body" size={21} /></span>
                    <div><strong>{exercise.name}</strong><span>{exercise.muscles.join(', ')} · {exercise.equipment}</span></div>
                    <button type="button" className="text-button" onClick={() => onViewHistory(exercise.id)}>History <Icon name="arrow" size={14} /></button>
                  </div>
                  <div className={`set-list-heading ${trackingType === 'weighted' ? '' : 'set-list-heading-single'}`}>
                    <span className="field-label">SETS</span>
                    <div>{trackingType === 'weighted' ? <><span>REPS</span><span>WEIGHT (KG)</span><span /><span /></> : <><span>{trackingType === 'time' ? 'TIME (SECONDS)' : 'REPS'}</span><span /><span /></>}</div>
                  </div>
                  <div className="workout-sets">
                    {sets.map((set, setIndex) => (
                      <div className={`set-row ${trackingType === 'weighted' ? '' : 'single-measurement-row'}`} key={setIndex}>
                        <span className="set-number">{String(setIndex + 1).padStart(2, '0')}</span>
                        {trackingType !== 'time' && <input type="number" min="1" step="1" inputMode="numeric" placeholder="Reps" aria-label={`${exercise.name} set ${setIndex + 1} reps`} value={set.reps} onChange={(event) => onSetsChange(sets.map((item, index) => index === setIndex ? { ...item, reps: event.target.value } : item))} />}
                        {trackingType === 'weighted' && <input type="number" min="0" step="0.5" inputMode="decimal" placeholder="Weight" aria-label={`${exercise.name} set ${setIndex + 1} weight in kilograms`} value={set.weight} onChange={(event) => onSetsChange(sets.map((item, index) => index === setIndex ? { ...item, weight: event.target.value } : item))} />}
                        {trackingType === 'time' && <input type="number" min="1" step="1" inputMode="numeric" placeholder="Seconds" aria-label={`${exercise.name} set ${setIndex + 1} time in seconds`} value={set.timeSeconds} onChange={(event) => onSetsChange(sets.map((item, index) => index === setIndex ? { ...item, timeSeconds: event.target.value } : item))} />}
                        <button type="button" className="copy-set" aria-label={`Copy ${exercise.name} set ${setIndex + 1}`} onClick={() => onSetsChange([...sets, { ...set }])}><Icon name="copy" size={16} /></button>
                        <button type="button" className="remove-set" aria-label={`Remove ${exercise.name} set ${setIndex + 1}`} disabled={sets.length === 1} onClick={() => onSetsChange(sets.length > 1 ? sets.filter((_, index) => index !== setIndex) : sets)}><Icon name="trash" size={17} /></button>
                      </div>
                    ))}
                  </div>
                  <button type="button" className="add-set-button" onClick={() => onSetsChange([...sets, { reps: '', weight: '', timeSeconds: '' }])}><Icon name="plus" size={17} /> Add another set</button>
                  <div className="workout-form-bottom"><p>Save all sets for this exercise to the current session.</p><button className="primary-button" type="button" disabled={saving} onClick={onSaveExercise}><Icon name="check" size={18} /> {saving ? 'Saving...' : 'Save exercise'}</button></div>
                </>
              )}
            </div>
          ) : (
            <EmptyState title="Your library is empty" description="Add an exercise before logging one in this session." action={<button className="primary-button" onClick={onAddExercise}><Icon name="plus" /> Add exercise</button>} />
          )}
          <div className="finish-session-row">
            <span>Started at {formatWorkoutTime(session.startTime)}</span>
            <button type="button" className="secondary-button" disabled={saving} onClick={onFinish}><Icon name="check" size={16} /> Finish workout</button>
          </div>
        </div>
      ) : (
        <div className="workout-form">
          <div className="workout-session-fields">
            <label className="field-label">WORKOUT DATE<input type="date" required value={date} onChange={(event) => onDateChange(event.target.value)} /></label>
            <label className="field-label">START TIME<input type="time" required value={startTime} onChange={(event) => onStartTimeChange(event.target.value)} /></label>
          </div>
          <label className="field-label start-description-label" htmlFor="new-session-description">SESSION DESCRIPTION</label>
          <input id="new-session-description" className="session-description-input" type="text" maxLength={200} placeholder="e.g. Back and chest day" value={description} onChange={(event) => onDescriptionChange(event.target.value)} />
          <div className="workout-form-bottom"><p>You can add exercises after the session is saved.</p><button className="primary-button" type="button" disabled={saving || !canStart} onClick={onStart}><Icon name="play" size={18} /> {saving ? 'Starting...' : 'Start workout'}</button></div>
        </div>
      )}
    </section>
  )
}

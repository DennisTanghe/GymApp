import type { FormEvent } from 'react'
import type { DraftSet, DraftWorkoutEntry, Exercise } from '../../types'
import { Icon } from '../atoms/Icon'
import { EmptyState } from '../molecules/EmptyState'
import { PageHeading } from '../molecules/PageHeading'

interface WorkoutPageProps {
  exercises: Exercise[]
  entries: DraftWorkoutEntry[]
  date: string
  startTime: string
  saving: boolean
  onDateChange: (date: string) => void
  onStartTimeChange: (time: string) => void
  onAddEntry: () => void
  onRemoveEntry: (entryId: string) => void
  onExerciseChange: (entryId: string, exerciseId: string) => void
  onSetsChange: (entryId: string, update: (current: DraftSet[]) => DraftSet[]) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void | Promise<void>
  onViewHistory: (exerciseId: string) => void
  onAddExercise: () => void
}

export function WorkoutPage({
  exercises,
  entries,
  date,
  startTime,
  saving,
  onDateChange,
  onStartTimeChange,
  onAddEntry,
  onRemoveEntry,
  onExerciseChange,
  onSetsChange,
  onSubmit,
  onViewHistory,
  onAddExercise,
}: WorkoutPageProps) {
  return (
    <section className="page-section workout-page">
      <PageHeading eyebrow="YOUR SESSION" title="Log a workout" description="Start a session, then add every exercise you completed." action={<span className="today-pill">{entries.length} {entries.length === 1 ? 'exercise' : 'exercises'}</span>} />
      {exercises.length ? (
        <form className="workout-form" onSubmit={onSubmit}>
          <div className="workout-session-fields">
            <label className="field-label">WORKOUT DATE<input type="date" required value={date} onChange={(event) => onDateChange(event.target.value)} /></label>
            <label className="field-label">START TIME<input type="time" required value={startTime} onChange={(event) => onStartTimeChange(event.target.value)} /></label>
          </div>

          <div className="workout-entry-list">
            {entries.map((entry, entryIndex) => {
              const exercise = exercises.find((item) => item.id === entry.exerciseId)
              const trackingType = exercise?.trackingType || 'weighted'
              return (
                <section className="workout-entry-card" key={entry.id} aria-label={`Exercise ${entryIndex + 1}`}>
                  <div className="workout-entry-heading">
                    <span className="field-label">EXERCISE {String(entryIndex + 1).padStart(2, '0')}</span>
                    <button type="button" className="text-button workout-remove-entry" disabled={entries.length === 1} onClick={() => onRemoveEntry(entry.id)}>Remove exercise</button>
                  </div>
                  <label className="field-label" htmlFor={`workout-exercise-${entry.id}`}>EXERCISE</label>
                  <select
                    id={`workout-exercise-${entry.id}`}
                    required
                    value={entry.exerciseId}
                    onChange={(event) => onExerciseChange(entry.id, event.target.value)}
                    className="exercise-select"
                  >
                    {exercises.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
                  </select>
                  {exercise && (
                    <div className="workout-exercise-preview">
                      <span className="exercise-thumb"><Icon name="body" size={21} /></span>
                      <div><strong>{exercise.name}</strong><span>{exercise.muscles.join(', ')} · {exercise.equipment}</span></div>
                      <button type="button" className="text-button" onClick={() => onViewHistory(exercise.id)}>History <Icon name="arrow" size={14} /></button>
                    </div>
                  )}
                  <div className={`set-list-heading ${trackingType === 'weighted' ? '' : 'set-list-heading-single'}`}>
                    <span className="field-label">SETS</span>
                    <div>
                      {trackingType === 'weighted'
                        ? <><span>REPS</span><span>WEIGHT (KG)</span><span /><span /></>
                        : <><span>{trackingType === 'time' ? 'TIME (SECONDS)' : 'REPS'}</span><span /><span /></>}
                    </div>
                  </div>
                  <div className="workout-sets">
                    {entry.sets.map((set, setIndex) => (
                      <div className={`set-row ${trackingType === 'weighted' ? '' : 'single-measurement-row'}`} key={setIndex}>
                        <span className="set-number">{String(setIndex + 1).padStart(2, '0')}</span>
                        {trackingType !== 'time' && (
                          <input
                            type="number"
                            min="1"
                            step="1"
                            inputMode="numeric"
                            placeholder="0"
                            required
                            aria-label={`${exercise?.name || 'Exercise'} set ${setIndex + 1} reps`}
                            value={set.reps}
                            onChange={(event) => onSetsChange(entry.id, (current) => current.map((item, index) => index === setIndex ? { ...item, reps: event.target.value } : item))}
                          />
                        )}
                        {trackingType === 'weighted' && (
                          <input
                            type="number"
                            min="0"
                            step="0.5"
                            inputMode="decimal"
                            placeholder="0"
                            required
                            aria-label={`${exercise?.name || 'Exercise'} set ${setIndex + 1} weight in kilograms`}
                            value={set.weight}
                            onChange={(event) => onSetsChange(entry.id, (current) => current.map((item, index) => index === setIndex ? { ...item, weight: event.target.value } : item))}
                          />
                        )}
                        {trackingType === 'time' && (
                          <input
                            type="number"
                            min="1"
                            step="1"
                            inputMode="numeric"
                            placeholder="Seconds"
                            required
                            aria-label={`${exercise?.name || 'Exercise'} set ${setIndex + 1} time in seconds`}
                            value={set.timeSeconds}
                            onChange={(event) => onSetsChange(entry.id, (current) => current.map((item, index) => index === setIndex ? { ...item, timeSeconds: event.target.value } : item))}
                          />
                        )}
                        <button
                          type="button"
                          className="copy-set"
                          aria-label={`Copy ${exercise?.name || 'exercise'} set ${setIndex + 1}`}
                          onClick={() => onSetsChange(entry.id, (current) => {
                            const source = current[setIndex]
                            return source ? [...current, { ...source }] : current
                          })}
                        >
                          <Icon name="copy" size={16} />
                        </button>
                        <button
                          type="button"
                          className="remove-set"
                          aria-label={`Remove ${exercise?.name || 'exercise'} set ${setIndex + 1}`}
                          disabled={entry.sets.length === 1}
                          onClick={() => onSetsChange(entry.id, (current) => current.length > 1 ? current.filter((_, index) => index !== setIndex) : current)}
                        >
                          <Icon name="trash" size={17} />
                        </button>
                      </div>
                    ))}
                  </div>
                  <button type="button" className="add-set-button" onClick={() => onSetsChange(entry.id, (current) => [...current, { reps: '', weight: '', timeSeconds: '' }])}>
                    <Icon name="plus" size={17} /> Add another set
                  </button>
                </section>
              )
            })}
          </div>

          {entries.length ? (
            <button type="button" className="add-workout-entry" onClick={onAddEntry}><Icon name="plus" size={17} /> Add another exercise</button>
          ) : (
            <div className="empty-workout-exercises">
              <p>Add at least one exercise to this workout session.</p>
              <button type="button" className="primary-button" onClick={onAddEntry}><Icon name="plus" size={17} /> Add an exercise to this session</button>
            </div>
          )}

          <div className="workout-form-bottom"><p>Weighted sets need reps and weight; reps-only sets need reps; timed sets need seconds.</p><button className="primary-button" type="submit" disabled={saving || !entries.length}><Icon name="check" size={18} /> {saving ? 'Saving...' : 'Save workout session'}</button></div>
        </form>
      ) : (
        <EmptyState title="Your library is empty" description="Add an exercise before logging a workout." action={<button className="primary-button" onClick={onAddExercise}><Icon name="plus" /> Add exercise</button>} />
      )}
    </section>
  )
}

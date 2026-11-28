import type { Dispatch, FormEvent, SetStateAction } from 'react'
import type { DraftSet, Exercise } from '../../types'
import { Icon } from '../atoms/Icon'
import { EmptyState } from '../molecules/EmptyState'
import { PageHeading } from '../molecules/PageHeading'

interface WorkoutPageProps {
  exercises: Exercise[]
  currentExercise: Exercise | undefined
  draftSets: DraftSet[]
  saving: boolean
  onExerciseChange: (exerciseId: string) => void
  setDraftSets: Dispatch<SetStateAction<DraftSet[]>>
  onSubmit: (event: FormEvent<HTMLFormElement>) => void | Promise<void>
  onViewHistory: (exerciseId: string) => void
  onAddExercise: () => void
}

export function WorkoutPage({
  exercises,
  currentExercise,
  draftSets,
  saving,
  onExerciseChange,
  setDraftSets,
  onSubmit,
  onViewHistory,
  onAddExercise,
}: WorkoutPageProps) {
  return (
    <section className="page-section workout-page">
      <PageHeading eyebrow="YOUR SESSION" title="Log a workout" description="Keep a record of what you did today." action={<span className="today-pill">{new Date().toLocaleDateString('en', { month: 'short', day: 'numeric' })}</span>} />
      {exercises.length ? (
        <form className="workout-form" onSubmit={onSubmit}>
          <label className="field-label" htmlFor="workout-exercise">EXERCISE</label>
          <select id="workout-exercise" value={currentExercise?.id || ''} onChange={(event) => onExerciseChange(event.target.value)} className="exercise-select">
            {exercises.map((exercise) => <option value={exercise.id} key={exercise.id}>{exercise.name}</option>)}
          </select>
          {currentExercise && (
            <div className="workout-exercise-preview">
              <span className="exercise-thumb"><Icon name="body" size={21} /></span>
              <div><strong>{currentExercise.name}</strong><span>{currentExercise.muscles.join(', ')} · {currentExercise.equipment}</span></div>
              <button type="button" className="text-button" onClick={() => onViewHistory(currentExercise.id)}>History <Icon name="arrow" size={14} /></button>
            </div>
          )}
          <div className="set-list-heading"><span className="field-label">YOUR SETS</span><div><span>REPS</span><span>WEIGHT (KG)</span><span /></div></div>
          <div className="workout-sets">
            {draftSets.map((set, index) => (
              <div className="set-row" key={index}>
                <span className="set-number">{String(index + 1).padStart(2, '0')}</span>
                <input type="number" min="1" inputMode="numeric" placeholder="0" aria-label={`Set ${index + 1} reps`} value={set.reps} onChange={(event) => setDraftSets((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, reps: event.target.value } : item))} />
                <input type="number" min="0" step="0.5" inputMode="decimal" placeholder="0" aria-label={`Set ${index + 1} weight in kilograms`} value={set.weight} onChange={(event) => setDraftSets((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, weight: event.target.value } : item))} />
                <button type="button" className="remove-set" aria-label={`Remove set ${index + 1}`} onClick={() => setDraftSets((current) => current.length > 1 ? current.filter((_, itemIndex) => itemIndex !== index) : current)}><Icon name="trash" size={17} /></button>
              </div>
            ))}
          </div>
          <button type="button" className="add-set-button" onClick={() => setDraftSets((current) => [...current, { reps: '', weight: '' }])}><Icon name="plus" size={17} /> Add another set</button>
          <div className="workout-form-bottom"><p>Leave weight at 0 for bodyweight exercises.</p><button className="primary-button" type="submit" disabled={saving}><Icon name="check" size={18} /> {saving ? 'Saving...' : 'Save workout'}</button></div>
        </form>
      ) : (
        <EmptyState title="Your library is empty" description="Add an exercise before logging a workout." action={<button className="primary-button" onClick={onAddExercise}><Icon name="plus" /> Add exercise</button>} />
      )}
    </section>
  )
}

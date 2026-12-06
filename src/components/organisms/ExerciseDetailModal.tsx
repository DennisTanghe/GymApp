import { formatWorkoutSet, getExerciseRecords, trackingTypeLabel } from '../../utils/records'
import type { Exercise, ExerciseImageField, WorkoutSession } from '../../types'
import { Icon } from '../atoms/Icon'
import { ExerciseImageUpload } from '../molecules/ExerciseImageUpload'

interface ExerciseDetailModalProps {
  exercise: Exercise
  sessions: WorkoutSession[]
  onClose: () => void
  onEdit: () => void
  onLog: (exerciseId: string) => void
  onImageChange: (exerciseId: string, field: ExerciseImageField, file: File | undefined) => void
}

export function ExerciseDetailModal({ exercise, sessions, onClose, onEdit, onLog, onImageChange }: ExerciseDetailModalProps) {
  const record = getExerciseRecords(sessions, exercise.id)
  const previous = [...sessions]
    .sort((a, b) => b.date.localeCompare(a.date) || (b.startTime || '').localeCompare(a.startTime || ''))
    .flatMap((session) => session.entries.filter((entry) => entry.exerciseId === exercise.id).map((entry) => ({
      date: session.date,
      trackingType: entry.trackingType,
      sets: entry.sets,
    })))[0]

  function updateImage(field: ExerciseImageField, file: File | undefined) {
    onImageChange(exercise.id, field, file)
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="detail-modal" role="dialog" aria-modal="true" aria-labelledby="detail-title">
        <button className="modal-close" onClick={onClose} aria-label="Close exercise details"><Icon name="close" /></button>
        <div className="detail-heading-row">
          <div className="detail-top">
            <p className="eyebrow"><span className="eyebrow-line" /> {exercise.muscles.join(' · ').toUpperCase()} · {exercise.equipment.toUpperCase()} · {trackingTypeLabel(exercise.trackingType).toUpperCase()}</p>
            <h2 id="detail-title">{exercise.name}<span className="title-period">.</span></h2>
          </div>
          <button className="secondary-button" onClick={onEdit}><Icon name="edit" size={16} /> Edit exercise</button>
        </div>
        <div className="detail-image-grid">
          <ExerciseImageUpload image={exercise.startPhoto} field="startPhoto" label="Start position photo" description="Upload a photo of the starting position." onChange={updateImage} />
          <ExerciseImageUpload image={exercise.endPhoto} field="endPhoto" label="End position photo" description="Upload a photo of the finishing position." onChange={updateImage} />
          <ExerciseImageUpload image={exercise.muscleImage} field="muscleImage" label="Muscle diagram" description={`Show the muscles worked: ${exercise.muscles.join(', ')}`} muscles={exercise.muscles} onChange={updateImage} />
        </div>
        <div className="detail-copy-grid">
          <div><p className="field-label">HOW TO DO IT</p><ul>{exercise.instructions.map((bullet, index) => <li key={index}>{bullet}</li>)}</ul></div>
          <div><p className="field-label">KEY TIPS</p><ul>{exercise.keyTips.map((bullet, index) => <li key={index}>{bullet}</li>)}</ul></div>
          <div><p className="field-label">WHAT TO AVOID</p>{exercise.avoid.length ? <ul>{exercise.avoid.map((bullet, index) => <li key={index}>{bullet}</li>)}</ul> : <p className="detail-empty-list">No avoid notes added yet.</p>}</div>
        </div>
        <div className="record-panel">
          <div className="section-heading">
            <div><p className="eyebrow">YOUR PROGRESS</p><h3>Personal records</h3></div>
            <button className="text-button" onClick={() => onLog(exercise.id)}>Log this exercise <Icon name="arrow" size={15} /></button>
          </div>
          <div className={`record-stats ${exercise.trackingType !== 'weighted' ? 'record-stats-two' : ''}`}>
            {exercise.trackingType === 'weighted' && <div><span>HEAVIEST SET</span><strong>{record.bestWeight ? <>{record.bestWeight} <small>kg</small></> : '—'}</strong></div>}
            {exercise.trackingType === 'time'
              ? <div><span>LONGEST HOLD</span><strong>{record.bestTimeSeconds ? <>{record.bestTimeSeconds} <small>sec</small></> : '—'}</strong></div>
              : <div><span>HIGHEST REPS</span><strong>{record.bestReps || '—'}{record.bestReps ? <small> reps</small> : ''}</strong></div>}
            <div><span>SETS LOGGED</span><strong>{record.totalSets}</strong></div>
          </div>
          {previous
            ? <div className="previous-sets"><span className="field-label">MOST RECENT SETS · {new Date(`${previous.date}T12:00:00`).toLocaleDateString('en', { month: 'short', day: 'numeric' })}</span><div>{previous.sets.map((set, index) => <span key={index}>Set {index + 1} <strong>{formatWorkoutSet(set, previous.trackingType)}</strong></span>)}</div></div>
            : <p className="previous-empty">Log this exercise to start your history.</p>}
        </div>
      </section>
    </div>
  )
}

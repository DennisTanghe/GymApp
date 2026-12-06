import { getExerciseRecords, trackingTypeLabel } from '../../utils/records'
import type { Exercise, WorkoutSession } from '../../types'
import { Icon } from '../atoms/Icon'

const muscleColors: Record<string, string> = {
  Chest: 'coral',
  Quads: 'green',
  Hamstrings: 'purple',
  Back: 'blue',
  Shoulders: 'yellow',
  Biceps: 'pink',
  Triceps: 'purple',
  Core: 'orange',
  Arms: 'pink',
  Glutes: 'green',
  Calves: 'yellow',
  'Full body': 'green',
  Other: 'blue',
}

interface ExerciseCardProps {
  exercise: Exercise
  sessions: WorkoutSession[]
  onSelect: (exerciseId: string) => void
  onToggleFavorite: (exerciseId: string) => void
}

export function ExerciseCard({ exercise, sessions, onSelect, onToggleFavorite }: ExerciseCardProps) {
  const record = getExerciseRecords(sessions, exercise.id)
  return (
    <article className="exercise-card">
      <button className="exercise-art" onClick={() => onSelect(exercise.id)} aria-label={`View ${exercise.name} details`}>
        <span className={`art-wash ${muscleColors[exercise.muscles[0]] || 'blue'}`} />
        {exercise.muscleImage
          ? <img className="exercise-art-image" src={exercise.muscleImage} alt={`Muscles worked: ${exercise.muscles.join(', ')}`} />
          : <span className="exercise-art-empty"><Icon name="body" size={39} /><small>Upload muscle image in details</small></span>}
        <span className="art-tag">{exercise.muscles.map((muscle) => <span key={muscle}>{muscle}</span>)}</span>
      </button>
      <div className="exercise-card-body">
        <div className="exercise-card-top">
          <div><h3>{exercise.name}</h3><span className="equipment">{exercise.equipment} · {trackingTypeLabel(exercise.trackingType)}</span></div>
          <button className={`favorite-button ${exercise.favorite ? 'favorited' : ''}`} aria-label={exercise.favorite ? 'Remove from favorites' : 'Add to favorites'} onClick={() => onToggleFavorite(exercise.id)}>
            <Icon name="heart" size={18} />
          </button>
        </div>
        <div className="exercise-record">
          <span>{record.totalSets && record.latestDate ? `Last trained ${new Date(`${record.latestDate}T12:00:00`).toLocaleDateString('en', { month: 'short', day: 'numeric' })}` : 'Not logged yet'}</span>
          <span>{exercise.trackingType === 'weighted'
            ? record.bestWeight ? `Best ${record.bestWeight} kg · ${record.bestReps} reps` : record.bestReps ? `Best ${record.bestReps} reps` : 'Build your first record'
            : exercise.trackingType === 'reps'
              ? record.bestReps ? `Best ${record.bestReps} reps` : 'Build your first record'
              : record.bestTimeSeconds ? `Longest hold ${record.bestTimeSeconds} sec` : 'Build your first record'}</span>
        </div>
        <button className="card-link" onClick={() => onSelect(exercise.id)}>View exercise <Icon name="arrow" size={15} /></button>
      </div>
    </article>
  )
}

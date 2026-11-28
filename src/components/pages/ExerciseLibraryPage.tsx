import type { Exercise, WorkoutSession } from '../../types'
import { muscleGroups } from '../../data/exercises'
import { Icon } from '../atoms/Icon'
import { PageHeading } from '../molecules/PageHeading'
import { ExerciseCard } from '../organisms/ExerciseCard'

interface ExerciseLibraryPageProps {
  exercises: Exercise[]
  sessions: WorkoutSession[]
  query: string
  selectedMuscle: string
  selectedEquipment: string
  onQueryChange: (query: string) => void
  onMuscleChange: (muscle: string) => void
  onEquipmentChange: (equipment: string) => void
  onAddExercise: () => void
  onSelectExercise: (exerciseId: string) => void
  onToggleFavorite: (exerciseId: string) => void
}

export function ExerciseLibraryPage({
  exercises,
  sessions,
  query,
  selectedMuscle,
  selectedEquipment,
  onQueryChange,
  onMuscleChange,
  onEquipmentChange,
  onAddExercise,
  onSelectExercise,
  onToggleFavorite,
}: ExerciseLibraryPageProps) {
  const equipmentOptions = [...new Set(exercises.map((exercise) => exercise.equipment).filter(Boolean))]
  if (selectedEquipment !== 'all' && !equipmentOptions.includes(selectedEquipment)) equipmentOptions.push(selectedEquipment)
  equipmentOptions.sort()

  const filteredExercises = exercises.filter((exercise) =>
    `${exercise.name} ${exercise.muscles.join(' ')} ${exercise.equipment}`.toLowerCase().includes(query.trim().toLowerCase()) &&
    (selectedMuscle === 'all' || exercise.muscles.includes(selectedMuscle)) &&
    (selectedEquipment === 'all' || exercise.equipment === selectedEquipment),
  )

  return (
    <section className="page-section">
      <PageHeading eyebrow="YOUR MOVEMENT MENU" title="Exercise library" description="Your go-to moves, all in one place." action={<button className="primary-button" onClick={onAddExercise}><Icon name="plus" size={18} /> Add exercise</button>} />
      <div className="library-toolbar">
        <div className="search-box"><Icon name="search" size={18} /><input value={query} onChange={(event) => onQueryChange(event.target.value)} placeholder="Search exercises or muscle groups" aria-label="Search exercises" /></div>
        <select className="library-filter" aria-label="Filter by muscle group" value={selectedMuscle} onChange={(event) => onMuscleChange(event.target.value)}>
          <option value="all">All muscle groups</option>{muscleGroups.map((muscle) => <option key={muscle} value={muscle}>{muscle}</option>)}
        </select>
        <select className="library-filter" aria-label="Filter by equipment" value={selectedEquipment} onChange={(event) => onEquipmentChange(event.target.value)}>
          <option value="all">All equipment</option>{equipmentOptions.map((equipment) => <option key={equipment} value={equipment}>{equipment}</option>)}
        </select>
        <span className="result-count">{filteredExercises.length} {filteredExercises.length === 1 ? 'exercise' : 'exercises'}</span>
      </div>
      {filteredExercises.length ? (
        <div className="exercise-grid">
          {filteredExercises.map((exercise) => <ExerciseCard key={exercise.id} exercise={exercise} sessions={sessions} onSelect={onSelectExercise} onToggleFavorite={onToggleFavorite} />)}
        </div>
      ) : (
        <div className="empty-state"><Icon name="search" size={25} /><h3>No matching exercises</h3><p>Try a different search, or add a new exercise to your library.</p></div>
      )}
    </section>
  )
}

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { DATA_SCHEMA_VERSION, STORAGE_KEY } from './data/exercises'
import { isValidWorkoutData, normalizeWorkoutData, readStoredData } from './data/storage'
import { AppShell } from './components/organisms/AppShell'
import { BackupModal } from './components/organisms/BackupModal'
import { ExerciseDetailModal } from './components/organisms/ExerciseDetailModal'
import { ExerciseEditorModal } from './components/organisms/ExerciseEditorModal'
import { DashboardPage } from './components/pages/DashboardPage'
import { ExerciseLibraryPage } from './components/pages/ExerciseLibraryPage'
import { HistoryPage } from './components/pages/HistoryPage'
import { WorkoutPage } from './components/pages/WorkoutPage'
import { Toast } from './components/molecules/Toast'
import { localDateISO } from './utils/date'
import { resizeImage } from './utils/images'
import type { DraftSet, Exercise, ExerciseDetails, ExerciseImageField, ModalId, PageId, WorkoutData } from './types'

export default function App() {
  const [data, setData] = useState<WorkoutData>(readStoredData)
  const [page, setPage] = useState<PageId>('home')
  const [query, setQuery] = useState('')
  const [selectedMuscle, setSelectedMuscle] = useState('all')
  const [selectedEquipment, setSelectedEquipment] = useState('all')
  const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(null)
  const [modal, setModal] = useState<ModalId>(null)
  const [notice, setNotice] = useState('')
  const [draftSets, setDraftSets] = useState<DraftSet[]>([{ reps: '', weight: '' }])
  const [workoutExerciseId, setWorkoutExerciseId] = useState('')

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch (error) {
      console.error('Could not save your workout data.', error)
      setNotice('Storage is full. Export a backup and remove a few photos to continue.')
    }
  }, [data])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 4000)
    return () => window.clearTimeout(timer)
  }, [notice])

  const exercises = data.exercises
  const sessions = data.sessions
  const totalSets = sessions.reduce((total, session) => total + session.entries.reduce((sum, entry) => sum + entry.sets.length, 0), 0)
  const currentExercise = exercises.find((exercise) => exercise.id === workoutExerciseId) || exercises[0]
  const selectedExercise = exercises.find((exercise) => exercise.id === selectedExerciseId)
  const editingExercise = modal === 'edit-exercise' ? selectedExercise || null : null
  const workoutDays = useMemo(() => [...Array(7)].map((_, index) => {
    const date = new Date()
    date.setDate(date.getDate() - (6 - index))
    const day = localDateISO(date)
    return {
      day: date.toLocaleDateString('en', { weekday: 'short' }).slice(0, 1),
      active: sessions.some((session) => session.date === day),
    }
  }), [sessions])

  function openWorkout(exerciseId = '') {
    setWorkoutExerciseId(exerciseId || exercises[0]?.id || '')
    setDraftSets([{ reps: '', weight: '' }])
    setSelectedExerciseId(null)
    setPage('workout')
  }

  function navigateTo(pageId: PageId) {
    if (pageId === 'workout') {
      openWorkout()
      return
    }
    setPage(pageId)
    setSelectedExerciseId(null)
  }

  function openExercise(exerciseId: string) {
    setSelectedExerciseId(exerciseId)
    setPage('library')
  }

  async function updateExerciseImage(exerciseId: string, field: ExerciseImageField, file: File | undefined) {
    try {
      const image = await resizeImage(file)
      if (!image) return
      setData((current) => ({
        ...current,
        exercises: current.exercises.map((exercise) => exercise.id === exerciseId ? { ...exercise, [field]: image } : exercise),
      }))
    } catch (error) {
      console.error('Could not process the selected photo.', error)
      setNotice(error instanceof Error ? error.message : 'This image could not be processed.')
    }
  }

  function exportData() {
    const blob = new Blob([JSON.stringify({ version: DATA_SCHEMA_VERSION, ...data }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `gymbook-backup-${localDateISO()}.json`
    link.click()
    URL.revokeObjectURL(url)
    setNotice('Backup downloaded. Keep it somewhere safe to sync with another device.')
  }

  async function importData(file: File | undefined) {
    if (!file) return
    try {
      const backup: unknown = JSON.parse(await file.text())
      const normalized = normalizeWorkoutData(backup)
      if (!normalized || !isValidWorkoutData(normalized)) {
        throw new Error('This file is not a valid Gymbook backup.')
      }
      setData(normalized)
      setSelectedExerciseId(null)
      setModal(null)
      setNotice('Backup restored on this device.')
    } catch (error) {
      console.error('Could not import the selected backup.', error)
      setNotice(error instanceof SyntaxError ? 'This file is not valid JSON.' : error instanceof Error ? error.message : 'Could not import this backup.')
    } finally {
    }
  }

  function saveWorkout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const sets = draftSets
      .map((set) => ({ reps: Number(set.reps), weight: Number(set.weight) || 0 }))
      .filter((set) => set.reps > 0)

    if (!currentExercise || !sets.length) {
      setNotice('Add at least one set with a rep count.')
      return
    }

    const entry = { exerciseId: currentExercise.id, exerciseName: currentExercise.name, sets }
    setData((current) => ({
      ...current,
      sessions: [{ id: crypto.randomUUID(), date: localDateISO(), entries: [entry] }, ...current.sessions],
    }))
    setDraftSets([{ reps: '', weight: '' }])
    setPage('history')
    setNotice('Workout saved. Nice work!')
  }

  function saveExerciseDetails(details: ExerciseDetails) {
    const isEditing = modal === 'edit-exercise'
    let exercise: Exercise

    if (isEditing) {
      if (!selectedExercise) return
      exercise = { ...selectedExercise, ...details }
      setData((current) => ({
        ...current,
        exercises: current.exercises.map((item) => item.id === exercise.id ? exercise : item),
      }))
    } else {
      exercise = {
        id: crypto.randomUUID(),
        ...details,
        startPhoto: '',
        endPhoto: '',
        muscleImage: '',
        favorite: false,
      }
      setData((current) => ({ ...current, exercises: [exercise, ...current.exercises] }))
    }

    setModal(null)
    setSelectedExerciseId(exercise.id)
    setNotice(isEditing ? 'Exercise updated.' : 'Exercise added to your library.')
  }

  function toggleFavorite(exerciseId: string) {
    setData((current) => ({
      ...current,
      exercises: current.exercises.map((exercise) => exercise.id === exerciseId ? { ...exercise, favorite: !exercise.favorite } : exercise),
    }))
  }

  function removeSession(sessionId: string) {
    setData((current) => ({ ...current, sessions: current.sessions.filter((session) => session.id !== sessionId) }))
    setNotice('Workout removed from history.')
  }

  function viewExerciseHistory(exerciseId: string) {
    setSelectedExerciseId(exerciseId)
    setPage('library')
  }

  function renderPage() {
    switch (page) {
      case 'home':
        return <DashboardPage exercises={exercises} sessions={sessions} totalSets={totalSets} workoutDays={workoutDays} onNavigate={navigateTo} onStartWorkout={() => openWorkout()} onSelectExercise={openExercise} />
      case 'library':
        return <ExerciseLibraryPage
          exercises={exercises}
          sessions={sessions}
          query={query}
          selectedMuscle={selectedMuscle}
          selectedEquipment={selectedEquipment}
          onQueryChange={setQuery}
          onMuscleChange={setSelectedMuscle}
          onEquipmentChange={setSelectedEquipment}
          onAddExercise={() => setModal('add-exercise')}
          onSelectExercise={setSelectedExerciseId}
          onToggleFavorite={toggleFavorite}
        />
      case 'workout':
        return <WorkoutPage
          exercises={exercises}
          currentExercise={currentExercise}
          draftSets={draftSets}
          onExerciseChange={setWorkoutExerciseId}
          setDraftSets={setDraftSets}
          onSubmit={saveWorkout}
          onViewHistory={viewExerciseHistory}
          onAddExercise={() => setModal('add-exercise')}
        />
      case 'history':
        return <HistoryPage sessions={sessions} totalSets={totalSets} onStartWorkout={() => openWorkout()} onRemoveSession={removeSession} />
    }
  }

  return (
    <AppShell page={page} onNavigate={navigateTo} onOpenBackup={() => setModal('backup')}>
      {renderPage()}
      {selectedExercise && (
        <ExerciseDetailModal
          exercise={selectedExercise}
          sessions={sessions}
          onClose={() => setSelectedExerciseId(null)}
          onEdit={() => setModal('edit-exercise')}
          onLog={openWorkout}
          onImageChange={(exerciseId, field, file) => { void updateExerciseImage(exerciseId, field, file) }}
        />
      )}
      {(modal === 'add-exercise' || modal === 'edit-exercise') && (
        <ExerciseEditorModal
          key={`${modal}-${editingExercise?.id || 'new'}`}
          exercise={editingExercise}
          onClose={() => setModal(null)}
          onSave={saveExerciseDetails}
        />
      )}
      {modal === 'backup' && (
        <BackupModal onClose={() => setModal(null)} onExport={exportData} onImport={(file) => { void importData(file) }} />
      )}
      {notice && <Toast message={notice} onDismiss={() => setNotice('')} />}
    </AppShell>
  )
}

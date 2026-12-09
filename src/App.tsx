import { useEffect, useMemo, useState } from 'react'
import { DATA_SCHEMA_VERSION } from './data/exercises'
import { isValidWorkoutData, normalizeWorkoutData } from './data/storage'
import { AppShell } from './components/organisms/AppShell'
import { Icon } from './components/atoms/Icon'
import { BackupModal } from './components/organisms/BackupModal'
import { ExerciseDetailModal } from './components/organisms/ExerciseDetailModal'
import { ExerciseEditorModal } from './components/organisms/ExerciseEditorModal'
import { AuthPage } from './components/pages/AuthPage'
import { DashboardPage } from './components/pages/DashboardPage'
import { ExerciseLibraryPage } from './components/pages/ExerciseLibraryPage'
import { HistoryPage } from './components/pages/HistoryPage'
import { WorkoutPage } from './components/pages/WorkoutPage'
import { WorkoutSessionDetailPage } from './components/pages/WorkoutSessionDetailPage'
import { Toast } from './components/molecules/Toast'
import { localDateISO, localTimeHHMM } from './utils/date'
import { supabase } from './data/supabase'
import {
  createExercise,
  addWorkoutEntry,
  copyWorkoutSession,
  deleteWorkoutSession,
  exportWorkoutData,
  finishWorkoutSession,
  loadWorkoutData,
  replaceWorkoutData,
  setExerciseFavorite,
  startWorkoutSession,
  updateExercise,
  updateWorkoutEntrySets,
  updateWorkoutSessionDescription,
  uploadExerciseImage,
} from './data/supabaseRepository'
import type { User } from '@supabase/supabase-js'
import type { DraftSet, Exercise, ExerciseDetails, ExerciseImageField, ModalId, PageId, TrackingType, WorkoutData, WorkoutSet } from './types'

const emptyWorkoutData: WorkoutData = { schemaVersion: DATA_SCHEMA_VERSION, exercises: [], sessions: [] }

function blankDraftSet(): DraftSet {
  return { reps: '', weight: '', timeSeconds: '' }
}

function parseDraftSet(set: DraftSet, trackingType: TrackingType): WorkoutSet | null {
  if (trackingType === 'weighted') {
    if (!set.reps.trim() || !set.weight.trim()) return null
    const reps = Number(set.reps)
    const weight = Number(set.weight)
    return Number.isInteger(reps) && reps > 0 && Number.isFinite(weight) && weight >= 0
      ? { reps, weight, timeSeconds: null }
      : null
  }
  if (trackingType === 'reps') {
    if (!set.reps.trim()) return null
    const reps = Number(set.reps)
    return Number.isInteger(reps) && reps > 0
      ? { reps, weight: null, timeSeconds: null }
      : null
  }
  if (!set.timeSeconds.trim()) return null
  const timeSeconds = Number(set.timeSeconds)
  return Number.isInteger(timeSeconds) && timeSeconds > 0
    ? { reps: null, weight: null, timeSeconds }
    : null
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  if (typeof error === 'object' && error !== null && 'message' in error && typeof error.message === 'string') {
    return error.message
  }
  return 'An unexpected error occurred.'
}

export default function App() {
  const [data, setData] = useState<WorkoutData>(emptyWorkoutData)
  const [user, setUser] = useState<User | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [authError, setAuthError] = useState('')
  const [dataLoading, setDataLoading] = useState(false)
  const [dataError, setDataError] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [page, setPage] = useState<PageId>('home')
  const [query, setQuery] = useState('')
  const [selectedMuscle, setSelectedMuscle] = useState('all')
  const [selectedEquipment, setSelectedEquipment] = useState('all')
  const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(null)
  const [modal, setModal] = useState<ModalId>(null)
  const [notice, setNotice] = useState('')
  const [workoutDate, setWorkoutDate] = useState(localDateISO())
  const [workoutStartTime, setWorkoutStartTime] = useState(localTimeHHMM())
  const [workoutDescription, setWorkoutDescription] = useState('')
  const [draftExerciseId, setDraftExerciseId] = useState('')
  const [draftSets, setDraftSets] = useState<DraftSet[]>([blankDraftSet()])
  const [workoutSaving, setWorkoutSaving] = useState(false)
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null)
  const [historySaving, setHistorySaving] = useState(false)

  useEffect(() => {
    if (!supabase) {
      setAuthReady(true)
      return
    }

    let active = true
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return
      setUser(session?.user || null)
      setAuthError('')
      setAuthReady(true)
    })

    supabase.auth.getSession().then(({ data: sessionData, error }) => {
      if (!active) return
      if (error) {
        console.error('Could not restore the Supabase session.', error)
        setAuthError(error.message)
      }
      setUser(sessionData.session?.user || null)
      setAuthReady(true)
    }).catch((error: unknown) => {
      if (!active) return
      console.error('Could not restore the Supabase session.', error)
      setAuthError(getErrorMessage(error))
      setAuthReady(true)
    })

    return () => {
      active = false
      authListener.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!supabase || !user) {
      setData(emptyWorkoutData)
      setDataLoading(false)
      setDataError('')
      return
    }

    let active = true
    setDataLoading(true)
    setDataError('')
    loadWorkoutData(supabase, user.id).then((loadedData) => {
      if (active) setData(loadedData)
    }).catch((error: unknown) => {
      if (!active) return
      console.error('Could not load your Supabase workout data.', error)
      setDataError(getErrorMessage(error))
    }).finally(() => {
      if (active) setDataLoading(false)
    })

    return () => {
      active = false
    }
  }, [user, loadAttempt])

  useEffect(() => {
    if (!supabase || !user) return
    const client = supabase
    const accountId = user.id

    async function refreshFromSupabase() {
      if (document.visibilityState !== 'visible') return
      try {
        const refreshedData = await loadWorkoutData(client, accountId)
        setData(refreshedData)
        setDataError('')
      } catch (error) {
        console.error('Could not refresh your Supabase workout data.', error)
        setNotice(`Could not sync your latest data: ${getErrorMessage(error)}`)
      }
    }

    document.addEventListener('visibilitychange', refreshFromSupabase)
    return () => {
      document.removeEventListener('visibilitychange', refreshFromSupabase)
    }
  }, [user])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 4000)
    return () => window.clearTimeout(timer)
  }, [notice])

  const exercises = data.exercises
  const sessions = data.sessions
  const activeSession = sessions.find((session) => session.isActive) || null
  const selectedSession = sessions.find((session) => session.id === selectedSessionId) || null
  const totalSets = sessions.reduce((total, session) => total + session.entries.reduce((sum, entry) => sum + entry.sets.length, 0), 0)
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

  useEffect(() => {
    if (!activeSession) return
    setWorkoutDate(activeSession.date)
    setWorkoutStartTime(activeSession.startTime || localTimeHHMM())
    setWorkoutDescription(activeSession.description)
  }, [activeSession?.id])

  async function signIn(email: string, password: string) {
    if (!supabase) throw new Error('Supabase is not configured.')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
  }

  async function signOut() {
    if (!supabase) return
    try {
      const { error } = await supabase.auth.signOut()
      if (error) setNotice(`Could not sign out: ${error.message}`)
    } catch (error) {
      setNotice(`Could not sign out: ${getErrorMessage(error)}`)
    }
  }

  function openWorkout(exerciseId = '') {
    if (exerciseId) setDraftExerciseId(exerciseId)
    else if (!draftExerciseId && exercises.length) setDraftExerciseId(exercises[0].id)
    setSelectedExerciseId(null)
    setPage('workout')
    if (exerciseId && !activeSession) void startWorkoutForExercise()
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
      if (!supabase || !user) return
      const image = await uploadExerciseImage(supabase, user.id, exerciseId, field, file)
      if (!image) return
      setData((current) => ({
        ...current,
        exercises: current.exercises.map((exercise) => exercise.id === exerciseId ? { ...exercise, [field]: image } : exercise),
      }))
    } catch (error) {
      console.error('Could not process the selected photo.', error)
      setNotice(`Could not save the selected photo: ${getErrorMessage(error)}`)
    }
  }

  async function exportData() {
    try {
      if (!supabase || !user) throw new Error('Sign in before exporting your data.')
      const backupData = await exportWorkoutData(supabase, user.id)
      const blob = new Blob([JSON.stringify({ version: DATA_SCHEMA_VERSION, ...backupData }, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `gymbook-backup-${localDateISO()}.json`
      link.click()
      URL.revokeObjectURL(url)
      setNotice('Backup downloaded.')
    } catch (error) {
      console.error('Could not export your workout data.', error)
      setNotice(`Could not export your backup: ${getErrorMessage(error)}`)
    }
  }

  async function importData(file: File | undefined) {
    if (!file) return
    if (!window.confirm('Importing this backup replaces all exercises and workout history in your Supabase account. Continue?')) return
    try {
      const backup: unknown = JSON.parse(await file.text())
      const normalized = normalizeWorkoutData(backup)
      if (!normalized || !isValidWorkoutData(normalized)) {
        throw new Error('This file is not a valid Gymbook backup.')
      }
      if (!supabase || !user) throw new Error('Sign in before importing a backup.')
      const restored = await replaceWorkoutData(supabase, user.id, normalized)
      setData(restored)
      setSelectedExerciseId(null)
      setModal(null)
      setNotice('Backup restored to your Supabase account.')
    } catch (error) {
      console.error('Could not import the selected backup.', error)
      setNotice(error instanceof SyntaxError ? 'This file is not valid JSON.' : `Could not import this backup: ${getErrorMessage(error)}`)
    }
  }

  async function startWorkout() {
    if (workoutSaving || activeSession) return
    setWorkoutSaving(true)
    try {
      if (!supabase || !user) throw new Error('Sign in to start workouts.')
      const session = await startWorkoutSession(supabase, user.id, workoutDate, workoutStartTime, workoutDescription)
      setData((current) => ({ ...current, sessions: [session, ...current.sessions] }))
      setPage('workout')
      setNotice('Workout started. Your session is saved.')
    } catch (error) {
      console.error('Could not start the workout session.', error)
      setNotice(`Could not start workout: ${getErrorMessage(error)}`)
    } finally {
      setWorkoutSaving(false)
    }
  }

  async function startWorkoutForExercise() {
    if (workoutSaving || activeSession) return
    setWorkoutSaving(true)
    try {
      if (!supabase || !user) throw new Error('Sign in to start workouts.')
      const now = new Date()
      const date = localDateISO(now)
      const startTime = localTimeHHMM(now)
      const session = await startWorkoutSession(supabase, user.id, date, startTime, workoutDescription)
      setWorkoutDate(date)
      setWorkoutStartTime(startTime)
      setData((current) => ({ ...current, sessions: [session, ...current.sessions] }))
      setNotice('Workout started. Log your exercise and sets.')
    } catch (error) {
      console.error('Could not automatically start the workout session.', error)
      setNotice(`Could not start workout: ${getErrorMessage(error)}`)
    } finally {
      setWorkoutSaving(false)
    }
  }

  async function saveWorkoutExercise() {
    if (workoutSaving) return
    const exercise = exercises.find((item) => item.id === draftExerciseId)
    if (!exercise) {
      setNotice('Choose an exercise to log.')
      return
    }
    const sets = draftSets.map((set) => parseDraftSet(set, exercise.trackingType))
    if (!sets.length || sets.some((set) => set === null)) {
      setNotice('Complete every set using the measurements required for this exercise.')
      return
    }
    setWorkoutSaving(true)
    try {
      if (!supabase || !user) throw new Error('Sign in to save workout exercises.')
      let session = activeSession
      if (!session) {
        const startedSession = await startWorkoutSession(supabase, user.id, localDateISO(), localTimeHHMM(), '')
        session = startedSession
        setData((current) => ({ ...current, sessions: [startedSession, ...current.sessions] }))
        setPage('workout')
      }
      const currentSession = session
      const savedEntry = await addWorkoutEntry(
        supabase,
        user.id,
        currentSession.id,
        exercise,
        sets.filter((set): set is WorkoutSet => set !== null),
        currentSession.entries.length,
      )
      setData((current) => ({
        ...current,
        sessions: current.sessions.some((item) => item.id === currentSession.id)
          ? current.sessions.map((item) => item.id === currentSession.id ? { ...item, entries: [...item.entries, savedEntry] } : item)
          : [{ ...currentSession, entries: [savedEntry] }, ...current.sessions],
      }))
      setWorkoutDescription(currentSession.description)
      setDraftSets([blankDraftSet()])
      setNotice('Exercise saved to your workout.')
    } catch (error) {
      console.error('Could not save the workout exercise.', error)
      setNotice(`Could not save exercise: ${getErrorMessage(error)}`)
    } finally {
      setWorkoutSaving(false)
    }
  }

  async function saveWorkoutDescription() {
    if (!activeSession || workoutSaving || workoutDescription === activeSession.description) return
    setWorkoutSaving(true)
    try {
      if (!supabase || !user) throw new Error('Sign in to update workout details.')
      await updateWorkoutSessionDescription(supabase, user.id, activeSession.id, workoutDescription)
      setData((current) => ({
        ...current,
        sessions: current.sessions.map((session) => session.id === activeSession.id ? { ...session, description: workoutDescription } : session),
      }))
      setNotice('Session description saved.')
    } catch (error) {
      console.error('Could not update the workout description.', error)
      setNotice(`Could not save description: ${getErrorMessage(error)}`)
    } finally {
      setWorkoutSaving(false)
    }
  }

  async function finishWorkout() {
    if (!activeSession || workoutSaving) return
    setWorkoutSaving(true)
    try {
      if (!supabase || !user) throw new Error('Sign in to finish workouts.')
      if (workoutDescription !== activeSession.description) {
        await updateWorkoutSessionDescription(supabase, user.id, activeSession.id, workoutDescription)
        setData((current) => ({
          ...current,
          sessions: current.sessions.map((session) => session.id === activeSession.id ? { ...session, description: workoutDescription } : session),
        }))
      }
      const endTime = localTimeHHMM()
      await finishWorkoutSession(supabase, user.id, activeSession.id, endTime)
      setData((current) => ({
        ...current,
        sessions: current.sessions.map((session) => session.id === activeSession.id ? { ...session, description: workoutDescription, endTime, isActive: false } : session),
      }))
      setWorkoutDescription('')
      setPage('history')
      setNotice('Workout finished. Your session duration is saved.')
    } catch (error) {
      console.error('Could not finish the workout session.', error)
      setNotice(`Could not finish workout: ${getErrorMessage(error)}`)
    } finally {
      setWorkoutSaving(false)
    }
  }

  async function updateSessionEntry(entryId: string, sets: WorkoutSet[]) {
    if (!selectedSession || historySaving) return
    setHistorySaving(true)
    try {
      if (!supabase || !user) throw new Error('Sign in to update workout sets.')
      await updateWorkoutEntrySets(supabase, user.id, entryId, sets)
      setData((current) => ({
        ...current,
        sessions: current.sessions.map((session) => session.id !== selectedSession.id ? session : {
          ...session,
          entries: session.entries.map((entry) => entry.entryId === entryId ? { ...entry, sets } : entry),
        }),
      }))
      setNotice('Exercise sets updated.')
    } catch (error) {
      console.error('Could not update workout sets.', error)
      setNotice(`Could not update sets: ${getErrorMessage(error)}`)
    } finally {
      setHistorySaving(false)
    }
  }

  async function copySession() {
    if (!selectedSession || historySaving) return
    if (activeSession) {
      setNotice('Finish your current workout before copying another session.')
      return
    }
    setHistorySaving(true)
    try {
      if (!supabase || !user) throw new Error('Sign in to copy workout sessions.')
      const copied = await copyWorkoutSession(supabase, user.id, selectedSession, localDateISO(), localTimeHHMM())
      setData((current) => ({ ...current, sessions: [copied, ...current.sessions] }))
      setWorkoutDescription(copied.description)
      setSelectedSessionId(null)
      setPage('workout')
      setNotice('Session copied. You can update its sets as you go.')
    } catch (error) {
      console.error('Could not copy the workout session.', error)
      setNotice(`Could not copy session: ${getErrorMessage(error)}`)
    } finally {
      setHistorySaving(false)
    }
  }

  async function saveExerciseDetails(details: ExerciseDetails) {
    const isEditing = modal === 'edit-exercise'
    if (!supabase || !user) throw new Error('Sign in to edit your exercise library.')
    let exercise: Exercise
    if (isEditing) {
      if (!selectedExercise) return
      await updateExercise(supabase, user.id, selectedExercise.id, details)
      exercise = { ...selectedExercise, ...details }
      setData((current) => ({
        ...current,
        exercises: current.exercises.map((item) => item.id === exercise.id ? exercise : item),
      }))
    } else {
      exercise = await createExercise(supabase, user.id, details)
      setData((current) => ({ ...current, exercises: [exercise, ...current.exercises] }))
      if (page === 'workout') setDraftExerciseId(exercise.id)
    }

    setModal(null)
    setSelectedExerciseId(exercise.id)
    setNotice(isEditing ? 'Exercise updated.' : 'Exercise added to your library.')
  }

  async function toggleFavorite(exerciseId: string) {
    try {
      if (!supabase || !user) throw new Error('Sign in to update your exercise library.')
      const exercise = exercises.find((item) => item.id === exerciseId)
      if (!exercise) return
      await setExerciseFavorite(supabase, user.id, exerciseId, !exercise.favorite)
      setData((current) => ({
        ...current,
        exercises: current.exercises.map((item) => item.id === exerciseId ? { ...item, favorite: !item.favorite } : item),
      }))
    } catch (error) {
      console.error('Could not update the exercise favorite.', error)
      setNotice(`Could not update favorite: ${getErrorMessage(error)}`)
    }
  }

  async function removeSession(sessionId: string) {
    try {
      if (!supabase || !user) throw new Error('Sign in to update workout history.')
      await deleteWorkoutSession(supabase, user.id, sessionId)
      setData((current) => ({ ...current, sessions: current.sessions.filter((session) => session.id !== sessionId) }))
      if (selectedSessionId === sessionId) {
        setSelectedSessionId(null)
        setPage('history')
      }
      setNotice('Workout removed from history.')
    } catch (error) {
      console.error('Could not remove workout history.', error)
      setNotice(`Could not remove workout: ${getErrorMessage(error)}`)
    }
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
          session={activeSession}
          date={workoutDate}
          startTime={workoutStartTime}
          description={workoutDescription}
          exerciseId={draftExerciseId || exercises[0]?.id || ''}
          sets={draftSets}
          saving={workoutSaving}
          onDateChange={setWorkoutDate}
          onStartTimeChange={setWorkoutStartTime}
          onDescriptionChange={setWorkoutDescription}
          onExerciseChange={(exerciseId) => {
            setDraftExerciseId(exerciseId)
            setDraftSets([blankDraftSet()])
          }}
          onSetsChange={setDraftSets}
          onStart={startWorkout}
          onSaveDescription={saveWorkoutDescription}
          onSaveExercise={saveWorkoutExercise}
          onFinish={finishWorkout}
          onViewHistory={viewExerciseHistory}
          onAddExercise={() => setModal('add-exercise')}
        />
      case 'history':
        return <HistoryPage sessions={sessions} totalSets={totalSets} onStartWorkout={() => openWorkout()} onRemoveSession={removeSession} onSelectSession={(sessionId) => {
          setSelectedSessionId(sessionId)
          setPage('session-detail')
        }} />
      case 'session-detail':
        return selectedSession
          ? <WorkoutSessionDetailPage
              key={selectedSession.id}
              session={selectedSession}
              saving={historySaving}
              onBack={() => setPage('history')}
              onCopy={() => { void copySession() }}
              onOpenCurrent={() => openWorkout()}
              onUpdateEntry={(entryId, sets) => { void updateSessionEntry(entryId, sets) }}
            />
          : <HistoryPage sessions={sessions} totalSets={totalSets} onStartWorkout={() => openWorkout()} onRemoveSession={removeSession} onSelectSession={(sessionId) => {
              setSelectedSessionId(sessionId)
              setPage('session-detail')
            }} />
    }
  }

  if (!authReady) {
    return <main className="auth-page"><section className="auth-card"><p className="auth-copy">Connecting to your Gymbook account…</p></section></main>
  }

  if (!supabase || !user) {
    return <AuthPage configured={Boolean(supabase)} initialError={authError} onSignIn={signIn} />
  }

  if (dataLoading) {
    return <main className="auth-page"><section className="auth-card"><p className="auth-copy">Loading your exercise library and workouts…</p></section></main>
  }

  if (dataError) {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <div className="auth-brand"><span className="brand-mark"><Icon name="dumbbell" size={22} /></span><strong>gymbook<span className="brand-dot">.</span></strong></div>
          <h1>Could not load your data.</h1>
          <p className="form-error" role="alert">{dataError}</p>
          <button className="primary-button auth-submit" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>Retry</button>
          <button className="text-button auth-signout" onClick={() => { void signOut() }}>Sign out</button>
        </section>
      </main>
    )
  }

  return (
    <AppShell
      page={page}
      accountEmail={user.email || ''}
      onNavigate={navigateTo}
      onOpenBackup={() => setModal('backup')}
      onSignOut={() => { void signOut() }}
    >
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

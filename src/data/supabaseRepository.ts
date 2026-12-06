import type { SupabaseClient } from '@supabase/supabase-js'
import type { Exercise, ExerciseDetails, ExerciseImageField, WorkoutData, WorkoutSession, WorkoutSet } from '../types'
import { DATA_SCHEMA_VERSION } from './exercises'
import type { Database } from './supabase'
import { resizeImage } from '../utils/images'

const IMAGE_BUCKET = 'exercise-images'
const SIGNED_URL_TTL_SECONDS = 60 * 60 * 24

type Client = SupabaseClient<Database>
type ExerciseRow = Database['public']['Tables']['exercises']['Row']

function throwIfError(error: { message: string } | null): void {
  if (error) throw new Error(error.message)
}

function requireData<T>(data: T | null, error: { message: string } | null): T {
  throwIfError(error)
  if (data === null) throw new Error('Supabase returned no data.')
  return data
}

async function getSignedImageUrl(client: Client, path: string | null): Promise<string> {
  if (!path) return ''
  const { data, error } = await client.storage.from(IMAGE_BUCKET).createSignedUrl(path, SIGNED_URL_TTL_SECONDS)
  return requireData(data, error).signedUrl
}

async function mapExercise(client: Client, row: ExerciseRow): Promise<Exercise> {
  const [startPhoto, endPhoto, muscleImage] = await Promise.all([
    getSignedImageUrl(client, row.start_photo_path),
    getSignedImageUrl(client, row.end_photo_path),
    getSignedImageUrl(client, row.muscle_image_path),
  ])
  return {
    id: row.id,
    name: row.name,
    trackingType: row.tracking_type,
    muscles: row.muscles,
    equipment: row.equipment,
    startPhoto,
    endPhoto,
    muscleImage,
    instructions: row.instructions,
    keyTips: row.key_tips,
    avoid: row.avoid,
    favorite: row.favorite,
  }
}

export async function loadWorkoutData(client: Client, userId: string): Promise<WorkoutData> {
  const [exerciseResult, sessionResult, entryResult, setResult] = await Promise.all([
    client.from('exercises').select('*').eq('user_id', userId).order('name'),
    client.from('workout_sessions').select('*').eq('user_id', userId)
      .order('performed_on', { ascending: false })
      .order('start_time', { ascending: false, nullsFirst: false }),
    client.from('workout_entries').select('*').eq('user_id', userId).order('position'),
    client.from('workout_sets').select('*').eq('user_id', userId).order('set_number'),
  ])
  const exerciseRows = requireData(exerciseResult.data, exerciseResult.error)
  const sessionRows = requireData(sessionResult.data, sessionResult.error)
  const entryRows = requireData(entryResult.data, entryResult.error)
  const setRows = requireData(setResult.data, setResult.error)

  const exercises = await Promise.all(exerciseRows.map((row) => mapExercise(client, row)))
  const setsByEntry = new Map<string, WorkoutSet[]>()
  for (const row of setRows) {
    const sets = setsByEntry.get(row.entry_id) || []
    sets.push({
      reps: row.reps,
      weight: row.weight === null ? null : Number(row.weight),
      timeSeconds: row.time_seconds,
    })
    setsByEntry.set(row.entry_id, sets)
  }

  const entriesBySession = new Map<string, WorkoutSession['entries']>()
  for (const row of entryRows) {
    const entries = entriesBySession.get(row.session_id) || []
    entries.push({
      exerciseId: row.exercise_id,
      exerciseName: row.exercise_name,
      trackingType: row.tracking_type,
      sets: setsByEntry.get(row.id) || [],
    })
    entriesBySession.set(row.session_id, entries)
  }

  return {
    schemaVersion: DATA_SCHEMA_VERSION,
    exercises,
    sessions: sessionRows.map((row) => ({
      id: row.id,
      date: row.performed_on,
      startTime: row.start_time?.slice(0, 5) || null,
      entries: entriesBySession.get(row.id) || [],
    })),
  }
}

function exerciseColumns(details: ExerciseDetails) {
  return {
    name: details.name,
    tracking_type: details.trackingType,
    muscles: details.muscles,
    equipment: details.equipment,
    instructions: details.instructions,
    key_tips: details.keyTips,
    avoid: details.avoid,
  }
}

export async function createExercise(client: Client, userId: string, details: ExerciseDetails): Promise<Exercise> {
  const { data, error } = await client
    .from('exercises')
    .insert({ user_id: userId, ...exerciseColumns(details) })
    .select('*')
    .single()
  return mapExercise(client, requireData(data, error))
}

export async function updateExercise(
  client: Client,
  userId: string,
  exerciseId: string,
  details: ExerciseDetails,
): Promise<void> {
  const { data, error } = await client
    .from('exercises')
    .update(exerciseColumns(details))
    .eq('user_id', userId)
    .eq('id', exerciseId)
    .select('id')
    .single()
  requireData(data, error)
}

export async function setExerciseFavorite(
  client: Client,
  userId: string,
  exerciseId: string,
  favorite: boolean,
): Promise<void> {
  const { data, error } = await client
    .from('exercises')
    .update({ favorite })
    .eq('user_id', userId)
    .eq('id', exerciseId)
    .select('id')
    .single()
  requireData(data, error)
}

export async function uploadExerciseImage(
  client: Client,
  userId: string,
  exerciseId: string,
  field: ExerciseImageField,
  file: File | undefined,
): Promise<string> {
  const resizedDataUrl = await resizeImage(file)
  if (!resizedDataUrl) return ''
  const imageBlob = await fetch(resizedDataUrl).then((response) => response.blob())
  const path = `${userId}/${exerciseId}/${field}.jpg`
  const { error: uploadError } = await client.storage.from(IMAGE_BUCKET).upload(path, imageBlob, {
    contentType: 'image/jpeg',
    upsert: true,
  })
  throwIfError(uploadError)

  const imageUpdate: Database['public']['Tables']['exercises']['Update'] = {}
  switch (field) {
    case 'startPhoto':
      imageUpdate.start_photo_path = path
      break
    case 'endPhoto':
      imageUpdate.end_photo_path = path
      break
    case 'muscleImage':
      imageUpdate.muscle_image_path = path
      break
  }
  const { data: updatedExercise, error: updateError } = await client
    .from('exercises')
    .update(imageUpdate)
    .eq('user_id', userId)
    .eq('id', exerciseId)
    .select('id')
    .single()
  requireData(updatedExercise, updateError)
  return getSignedImageUrl(client, path)
}

export async function createWorkoutSession(
  client: Client,
  userId: string,
  entries: Array<{ exercise: Exercise; sets: WorkoutSet[] }>,
  date: string,
  startTime: string,
): Promise<WorkoutSession> {
  let sessionId: string | undefined
  try {
    const { data: session, error: sessionError } = await client
      .from('workout_sessions')
      .insert({ user_id: userId, performed_on: date, start_time: startTime })
      .select('id, performed_on, start_time')
      .single()
    const savedSession = requireData(session, sessionError)
    sessionId = savedSession.id

    const { data: savedEntries, error: entriesError } = await client
      .from('workout_entries')
      .insert(entries.map(({ exercise }, position) => ({
        user_id: userId,
        session_id: savedSession.id,
        exercise_id: exercise.id,
        exercise_name: exercise.name,
        tracking_type: exercise.trackingType,
        position,
      })))
      .select('id, position')
    const persistedEntries = requireData(savedEntries, entriesError)
    const setsToInsert = persistedEntries.flatMap((persistedEntry) => {
      const workoutEntry = entries[persistedEntry.position]
      if (!workoutEntry) throw new Error('Supabase returned an invalid workout entry order.')
      return workoutEntry.sets.map((set, index) => ({
        user_id: userId,
        entry_id: persistedEntry.id,
        set_number: index + 1,
        reps: set.reps,
        weight: set.weight,
        time_seconds: set.timeSeconds,
      }))
    })

    if (setsToInsert.length) {
      const { error: setsError } = await client.from('workout_sets').insert(setsToInsert)
      throwIfError(setsError)
    }
    return {
      id: savedSession.id,
      date: savedSession.performed_on,
      startTime: savedSession.start_time?.slice(0, 5) || null,
      entries: entries.map(({ exercise, sets }) => ({
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        trackingType: exercise.trackingType,
        sets,
      })),
    }
  } catch (error) {
    if (sessionId) {
      const { error: cleanupError } = await client
        .from('workout_sessions')
        .delete()
        .eq('user_id', userId)
        .eq('id', sessionId)
      if (cleanupError) {
        throw new Error(`${error instanceof Error ? error.message : 'Could not save workout.'} Cleanup failed: ${cleanupError.message}`)
      }
    }
    throw error
  }
}

export async function deleteWorkoutSession(client: Client, userId: string, sessionId: string): Promise<void> {
  const { error } = await client
    .from('workout_sessions')
    .delete()
    .eq('user_id', userId)
    .eq('id', sessionId)
  throwIfError(error)
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read an image for the backup.'))
    reader.onload = () => resolve(String(reader.result))
    reader.readAsDataURL(blob)
  })
}

async function imageToBlob(image: string): Promise<Blob> {
  const response = await fetch(image)
  if (!response.ok) throw new Error('Could not read an exercise image from the backup.')
  return response.blob()
}

export async function exportWorkoutData(client: Client, userId: string): Promise<WorkoutData> {
  const workoutData = await loadWorkoutData(client, userId)
  const exercises = await Promise.all(workoutData.exercises.map(async (exercise) => ({
    ...exercise,
    startPhoto: exercise.startPhoto ? await blobToDataUrl(await imageToBlob(exercise.startPhoto)) : '',
    endPhoto: exercise.endPhoto ? await blobToDataUrl(await imageToBlob(exercise.endPhoto)) : '',
    muscleImage: exercise.muscleImage ? await blobToDataUrl(await imageToBlob(exercise.muscleImage)) : '',
  })))
  return { ...workoutData, exercises }
}

export async function replaceWorkoutData(client: Client, userId: string, backup: WorkoutData): Promise<WorkoutData> {
  const { data: oldExercises, error: oldExercisesError } = await client
    .from('exercises')
    .select('id, start_photo_path, end_photo_path, muscle_image_path')
    .eq('user_id', userId)
  const { data: oldSessions, error: oldSessionsError } = await client
    .from('workout_sessions')
    .select('id')
    .eq('user_id', userId)
  const existingExercises = requireData(oldExercises, oldExercisesError)
  const existingSessions = requireData(oldSessions, oldSessionsError)
  const newExerciseIds: string[] = []
  const newSessionIds: string[] = []
  const newImagePaths: string[] = []
  let replacementStarted = false

  try {
    const exerciseIds = new Map<string, string>()
    for (const exercise of backup.exercises) {
      const newId = crypto.randomUUID()
      exerciseIds.set(exercise.id, newId)
      const imagePaths: Record<ExerciseImageField, string | null> = {
        startPhoto: null,
        endPhoto: null,
        muscleImage: null,
      }
      const images: Array<[ExerciseImageField, string]> = [
        ['startPhoto', exercise.startPhoto],
        ['endPhoto', exercise.endPhoto],
        ['muscleImage', exercise.muscleImage],
      ]
      for (const [field, image] of images) {
        if (!image) continue
        const path = `${userId}/${newId}/${field}.jpg`
        const blob = await imageToBlob(image)
        const { error } = await client.storage.from(IMAGE_BUCKET).upload(path, blob, {
          contentType: blob.type || 'image/jpeg',
          upsert: true,
        })
        throwIfError(error)
        imagePaths[field] = path
        newImagePaths.push(path)
      }

      const { error } = await client.from('exercises').insert({
        id: newId,
        user_id: userId,
        name: exercise.name,
        tracking_type: exercise.trackingType,
        muscles: exercise.muscles,
        equipment: exercise.equipment,
        start_photo_path: imagePaths.startPhoto,
        end_photo_path: imagePaths.endPhoto,
        muscle_image_path: imagePaths.muscleImage,
        instructions: exercise.instructions,
        key_tips: exercise.keyTips,
        avoid: exercise.avoid,
        favorite: exercise.favorite,
      })
      throwIfError(error)
      newExerciseIds.push(newId)
    }

    for (const session of backup.sessions) {
      const { data: createdSession, error: sessionError } = await client
        .from('workout_sessions')
        .insert({ user_id: userId, performed_on: session.date, start_time: session.startTime })
        .select('id')
        .single()
      const savedSession = requireData(createdSession, sessionError)
      newSessionIds.push(savedSession.id)

      for (const [position, entry] of session.entries.entries()) {
        const exerciseId = exerciseIds.get(entry.exerciseId)
        if (!exerciseId) throw new Error(`The backup references a missing exercise: ${entry.exerciseName}.`)
        const { data: createdEntry, error: entryError } = await client
          .from('workout_entries')
          .insert({
            user_id: userId,
            session_id: savedSession.id,
            exercise_id: exerciseId,
            exercise_name: entry.exerciseName,
            tracking_type: entry.trackingType,
            position,
          })
          .select('id')
          .single()
        const savedEntry = requireData(createdEntry, entryError)
        if (entry.sets.length) {
          const { error: setsError } = await client.from('workout_sets').insert(
            entry.sets.map((set, index) => ({
              user_id: userId,
              entry_id: savedEntry.id,
              set_number: index + 1,
              reps: set.reps,
              weight: set.weight,
              time_seconds: set.timeSeconds,
            })),
          )
          throwIfError(setsError)
        }
      }
    }

    if (existingSessions.length) {
      const { error } = await client.from('workout_sessions').delete().eq('user_id', userId).in('id', existingSessions.map(({ id }) => id))
      throwIfError(error)
    }
    replacementStarted = true
    if (existingExercises.length) {
      const { error } = await client.from('exercises').delete().eq('user_id', userId).in('id', existingExercises.map(({ id }) => id))
      throwIfError(error)
    }

    const oldImagePaths = existingExercises.flatMap((exercise) => [
      exercise.start_photo_path,
      exercise.end_photo_path,
      exercise.muscle_image_path,
    ]).filter((path): path is string => Boolean(path))
    if (oldImagePaths.length) {
      const { error } = await client.storage.from(IMAGE_BUCKET).remove(oldImagePaths)
      if (error) throw new Error(`Backup restored, but old exercise images could not be removed: ${error.message}`)
    }
    return loadWorkoutData(client, userId)
  } catch (error) {
    if (!replacementStarted) {
      const cleanupErrors: string[] = []
      if (newSessionIds.length) {
        const { error: cleanupError } = await client.from('workout_sessions').delete().eq('user_id', userId).in('id', newSessionIds)
        if (cleanupError) cleanupErrors.push(cleanupError.message)
      }
      if (newExerciseIds.length) {
        const { error: cleanupError } = await client.from('exercises').delete().eq('user_id', userId).in('id', newExerciseIds)
        if (cleanupError) cleanupErrors.push(cleanupError.message)
      }
      if (newImagePaths.length) {
        const { error: cleanupError } = await client.storage.from(IMAGE_BUCKET).remove(newImagePaths)
        if (cleanupError) cleanupErrors.push(cleanupError.message)
      }
      if (cleanupErrors.length) {
        const reason = error instanceof Error ? error.message : 'Backup restore failed.'
        throw new Error(`${reason} Cleanup also failed: ${cleanupErrors.join('; ')}`)
      }
    }
    throw error
  }
}

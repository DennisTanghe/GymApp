import { DATA_SCHEMA_VERSION, starterExercises, STORAGE_KEY } from './exercises'
import type { Exercise, WorkoutData, WorkoutEntry, WorkoutSession, WorkoutSet } from '../types'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string' && item.trim().length > 0)
}

function isExercise(value: unknown): value is Exercise {
  return isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    isStringArray(value.muscles) &&
    typeof value.equipment === 'string' &&
    typeof value.startPhoto === 'string' &&
    typeof value.endPhoto === 'string' &&
    typeof value.muscleImage === 'string' &&
    isStringArray(value.instructions) &&
    isStringArray(value.keyTips) &&
    Array.isArray(value.avoid) &&
    value.avoid.every((bullet) => typeof bullet === 'string' && bullet.trim().length > 0) &&
    typeof value.favorite === 'boolean'
}

function isWorkoutSet(value: unknown): value is WorkoutSet {
  return isRecord(value) &&
    typeof value.reps === 'number' &&
    Number.isFinite(value.reps) &&
    value.reps > 0 &&
    typeof value.weight === 'number' &&
    Number.isFinite(value.weight) &&
    value.weight >= 0
}

function isWorkoutEntry(value: unknown): value is WorkoutEntry {
  return isRecord(value) &&
    typeof value.exerciseId === 'string' &&
    typeof value.exerciseName === 'string' &&
    Array.isArray(value.sets) &&
    value.sets.every(isWorkoutSet)
}

function isWorkoutSession(value: unknown): value is WorkoutSession {
  return isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value.date) &&
    Array.isArray(value.entries) &&
    value.entries.every(isWorkoutEntry)
}

export function isValidWorkoutData(value: unknown): value is WorkoutData {
  return isRecord(value) &&
    typeof value.schemaVersion === 'number' &&
    Array.isArray(value.exercises) &&
    value.exercises.every(isExercise) &&
    Array.isArray(value.sessions) &&
    value.sessions.every(isWorkoutSession)
}

export function normalizeWorkoutData(value: unknown): WorkoutData | null {
  if (!isRecord(value) || !Array.isArray(value.exercises) || !Array.isArray(value.sessions)) return null

  const legacy = value.schemaVersion !== DATA_SCHEMA_VERSION
  const exercises: unknown[] = value.exercises.map((item) => {
    if (!isRecord(item)) return item
    const starter = starterExercises.find((exercise) => exercise.id === item.id)
    const startPhoto = typeof item.startPhoto === 'string' ? item.startPhoto : ''
    const endPhoto = typeof item.endPhoto === 'string' ? item.endPhoto : ''
    const oldImageIsPositionPhoto = legacy && Boolean(startPhoto || endPhoto) &&
      (item.muscleImage === startPhoto || item.muscleImage === endPhoto)

    return {
      ...item,
      muscles: Array.isArray(item.muscles)
        ? [...new Set(item.muscles.filter((muscle): muscle is string => typeof muscle === 'string' && muscle.trim().length > 0).map((muscle) => muscle.trim()))]
        : starter?.muscles || [typeof item.muscle === 'string' && item.muscle.trim() ? item.muscle.trim() : 'Other'],
      equipment: typeof item.equipment === 'string' ? item.equipment : '',
      startPhoto,
      endPhoto,
      muscleImage: typeof item.muscleImage === 'string' && !oldImageIsPositionPhoto ? item.muscleImage : '',
      instructions: Array.isArray(item.instructions)
        ? item.instructions
        : starter?.instructions || (typeof item.instructions === 'string' && item.instructions.trim() ? [item.instructions.trim()] : []),
      keyTips: Array.isArray(item.keyTips)
        ? item.keyTips
        : Array.isArray(item.focus)
          ? item.focus
          : starter?.keyTips || (typeof item.focus === 'string' && item.focus.trim() ? [item.focus.trim()] : []),
      avoid: Array.isArray(item.avoid) ? item.avoid : starter?.avoid || [],
      favorite: typeof item.favorite === 'boolean' ? item.favorite : false,
    }
  })

  const normalized: unknown = {
    schemaVersion: DATA_SCHEMA_VERSION,
    exercises,
    sessions: value.sessions,
  }
  return isValidWorkoutData(normalized) ? normalized : null
}

export function readStoredData(): WorkoutData {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) return { schemaVersion: DATA_SCHEMA_VERSION, exercises: starterExercises, sessions: [] }
    const normalized = normalizeWorkoutData(JSON.parse(stored) as unknown)
    if (normalized) return normalized
    console.error('The saved workout data has an invalid format. Starting with the starter exercise library.')
  } catch (error) {
    console.error('Could not read the saved workout data.', error)
  }
  return { schemaVersion: DATA_SCHEMA_VERSION, exercises: starterExercises, sessions: [] }
}


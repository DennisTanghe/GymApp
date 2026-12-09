import { DATA_SCHEMA_VERSION, starterExercises } from './exercises'
import type { Exercise, TrackingType, WorkoutData, WorkoutEntry, WorkoutSession, WorkoutSet } from '../types'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string' && item.trim().length > 0)
}

function isTrackingType(value: unknown): value is TrackingType {
  return value === 'weighted' || value === 'reps' || value === 'time'
}

function isSetForTrackingType(value: unknown, trackingType: TrackingType): value is WorkoutSet {
  if (!isWorkoutSet(value)) return false
  if (trackingType === 'weighted') return value.reps !== null && value.weight !== null && value.timeSeconds === null
  if (trackingType === 'reps') return value.reps !== null && value.weight === null && value.timeSeconds === null
  return value.reps === null && value.weight === null && value.timeSeconds !== null
}

function isExercise(value: unknown): value is Exercise {
  return isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    isTrackingType(value.trackingType) &&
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
  if (!isRecord(value)) return false
  const validReps = value.reps === null || (typeof value.reps === 'number' && Number.isInteger(value.reps) && value.reps > 0)
  const validWeight = value.weight === null || (typeof value.weight === 'number' && Number.isFinite(value.weight) && value.weight >= 0)
  const validTime = value.timeSeconds === null || (typeof value.timeSeconds === 'number' && Number.isInteger(value.timeSeconds) && value.timeSeconds > 0)
  if (!validReps || !validWeight || !validTime) return false
  return (value.reps !== null && value.weight !== null && value.timeSeconds === null) ||
    (value.reps !== null && value.weight === null && value.timeSeconds === null) ||
    (value.reps === null && value.weight === null && value.timeSeconds !== null)
}

function isWorkoutEntry(value: unknown): value is WorkoutEntry {
  if (!isRecord(value) || typeof value.exerciseId !== 'string' || typeof value.exerciseName !== 'string') return false
  const trackingType = value.trackingType
  const sets = value.sets
  if (!isTrackingType(trackingType) || !Array.isArray(sets)) return false
  return sets.every((set) => isSetForTrackingType(set, trackingType))
}

function isWorkoutSession(value: unknown): value is WorkoutSession {
  return isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value.date) &&
    (value.startTime === null || (typeof value.startTime === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(value.startTime))) &&
    (value.endTime === null || (typeof value.endTime === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(value.endTime))) &&
    typeof value.isActive === 'boolean' &&
    typeof value.description === 'string' &&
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

  const legacy = typeof value.schemaVersion !== 'number' || value.schemaVersion < 2
  const exercises: unknown[] = value.exercises.map((item) => {
    if (!isRecord(item)) return item
    const starter = starterExercises.find((exercise) => exercise.id === item.id)
    const startPhoto = typeof item.startPhoto === 'string' ? item.startPhoto : ''
    const endPhoto = typeof item.endPhoto === 'string' ? item.endPhoto : ''
    const oldImageIsPositionPhoto = legacy && Boolean(startPhoto || endPhoto) &&
      (item.muscleImage === startPhoto || item.muscleImage === endPhoto)

    return {
      ...item,
      trackingType: isTrackingType(item.trackingType) ? item.trackingType : 'weighted',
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
    sessions: value.sessions.map((session) => {
      if (!isRecord(session)) return session
      return {
        ...session,
        startTime: typeof session.startTime === 'string' ? session.startTime : null,
        endTime: typeof session.endTime === 'string' ? session.endTime : null,
        isActive: session.isActive === true,
        description: typeof session.description === 'string' ? session.description : '',
        entries: Array.isArray(session.entries) ? session.entries.map((entry) => {
          if (!isRecord(entry)) return entry
          return {
            ...entry,
            trackingType: isTrackingType(entry.trackingType) ? entry.trackingType : 'weighted',
            sets: Array.isArray(entry.sets) ? entry.sets.map((set) => isRecord(set)
              ? { ...set, timeSeconds: typeof set.timeSeconds === 'number' ? set.timeSeconds : null }
              : set) : entry.sets,
          }
        }) : session.entries,
      }
    }),
  }
  return isValidWorkoutData(normalized) ? normalized : null
}


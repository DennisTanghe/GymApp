import type { ExerciseRecord, TrackingType, WorkoutSet, WorkoutSession } from '../types'

export function getExerciseRecords(sessions: WorkoutSession[], exerciseId: string): ExerciseRecord {
  const entries = sessions.flatMap((session) =>
    session.entries
      .filter((entry) => entry.exerciseId === exerciseId)
      .flatMap((entry) => entry.sets.map((set) => ({ ...set, date: session.date }))),
  )
  const bestWeight = entries.reduce((best, set) => Math.max(best, set.weight ?? 0), 0)
  const bestReps = entries.reduce((best, set) => Math.max(best, set.reps ?? 0), 0)
  const bestTimeSeconds = entries.reduce((best, set) => Math.max(best, set.timeSeconds ?? 0), 0)
  const latestDate = entries.length ? entries.reduce((latest, set) => (set.date > latest ? set.date : latest), '') : null
  return { bestWeight, bestReps, bestTimeSeconds, latestDate, totalSets: entries.length }
}

export function trackingTypeLabel(trackingType: TrackingType): string {
  switch (trackingType) {
    case 'weighted':
      return 'Reps and weight'
    case 'reps':
      return 'Reps only'
    case 'time':
      return 'Hold time in seconds'
  }
}

export function formatWorkoutSet(set: WorkoutSet, trackingType: TrackingType): string {
  switch (trackingType) {
    case 'weighted':
      return `${set.reps ?? 0} reps${set.weight ? ` × ${set.weight} kg` : ''}`
    case 'reps':
      return `${set.reps ?? 0} reps`
    case 'time':
      return `${set.timeSeconds ?? 0} sec`
  }
}


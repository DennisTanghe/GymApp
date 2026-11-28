import type { ExerciseRecord, WorkoutSession } from '../types'

export function getExerciseRecords(sessions: WorkoutSession[], exerciseId: string): ExerciseRecord {
  const entries = sessions.flatMap((session) =>
    session.entries
      .filter((entry) => entry.exerciseId === exerciseId)
      .flatMap((entry) => entry.sets.map((set) => ({ ...set, date: session.date }))),
  )
  const bestWeight = entries.reduce((best, set) => Math.max(best, set.weight), 0)
  const bestReps = entries.reduce((best, set) => Math.max(best, set.reps), 0)
  const latestDate = entries.length ? entries.reduce((latest, set) => (set.date > latest ? set.date : latest), '') : null
  return { bestWeight, bestReps, latestDate, totalSets: entries.length }
}


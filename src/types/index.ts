export interface Exercise {
  id: string
  name: string
  muscles: string[]
  equipment: string
  startPhoto: string
  endPhoto: string
  muscleImage: string
  instructions: string[]
  keyTips: string[]
  avoid: string[]
  favorite: boolean
}

export type ExerciseDetails = Pick<
  Exercise,
  'name' | 'muscles' | 'equipment' | 'instructions' | 'keyTips' | 'avoid'
>

export type ExerciseImageField = 'startPhoto' | 'endPhoto' | 'muscleImage'

export interface WorkoutSet {
  reps: number
  weight: number
}

export interface WorkoutEntry {
  exerciseId: string
  exerciseName: string
  sets: WorkoutSet[]
}

export interface WorkoutSession {
  id: string
  date: string
  entries: WorkoutEntry[]
}

export interface WorkoutData {
  schemaVersion: number
  exercises: Exercise[]
  sessions: WorkoutSession[]
}

export interface ExerciseRecord {
  bestWeight: number
  bestReps: number
  latestDate: string | null
  totalSets: number
}

export type PageId = 'home' | 'library' | 'workout' | 'history'
export type ModalId = 'add-exercise' | 'edit-exercise' | 'backup' | null

export interface DraftSet {
  reps: string
  weight: string
}

export interface WeekDay {
  day: string
  active: boolean
}

export interface NavItem {
  id: PageId
  label: string
  icon: string
}

export type MuscleGroup =
  | 'Chest'
  | 'Back'
  | 'Shoulders'
  | 'Biceps'
  | 'Triceps'
  | 'Arms'
  | 'Quads'
  | 'Hamstrings'
  | 'Glutes'
  | 'Calves'
  | 'Core'
  | 'Full body'
  | 'Other'


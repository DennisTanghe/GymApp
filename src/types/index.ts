export interface Exercise {
  id: string
  name: string
  trackingType: TrackingType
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
  'name' | 'trackingType' | 'muscles' | 'equipment' | 'instructions' | 'keyTips' | 'avoid'
>

export type ExerciseImageField = 'startPhoto' | 'endPhoto' | 'muscleImage'
export type TrackingType = 'weighted' | 'reps' | 'time'

export interface WorkoutSet {
  reps: number | null
  weight: number | null
  timeSeconds: number | null
}

export interface WorkoutEntry {
  entryId?: string
  exerciseId: string
  exerciseName: string
  trackingType: TrackingType
  sets: WorkoutSet[]
}

export interface WorkoutSession {
  id: string
  date: string
  startTime: string | null
  endTime: string | null
  isActive: boolean
  description: string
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
  bestTimeSeconds: number
  latestDate: string | null
  totalSets: number
}

export type PageId = 'home' | 'library' | 'workout' | 'history' | 'session-detail'
export type ModalId = 'add-exercise' | 'edit-exercise' | 'backup' | null

export interface DraftSet {
  reps: string
  weight: string
  timeSeconds: string
}

export interface DraftWorkoutEntry {
  id: string
  exerciseId: string
  sets: DraftSet[]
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


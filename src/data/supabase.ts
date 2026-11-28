import { createClient } from '@supabase/supabase-js'

type ExerciseRow = {
  id: string
  user_id: string
  name: string
  muscles: string[]
  equipment: string
  start_photo_path: string | null
  end_photo_path: string | null
  muscle_image_path: string | null
  instructions: string[]
  key_tips: string[]
  avoid: string[]
  favorite: boolean
  created_at: string
}

type WorkoutSessionRow = {
  id: string
  user_id: string
  performed_on: string
  created_at: string
}

type WorkoutEntryRow = {
  id: string
  user_id: string
  session_id: string
  exercise_id: string
  exercise_name: string
  position: number
}

type WorkoutSetRow = {
  id: string
  user_id: string
  entry_id: string
  set_number: number
  reps: number
  weight: number
}

type Table<Row, Insert, Update> = {
  Row: Row
  Insert: Insert
  Update: Update
  Relationships: []
}

export interface Database {
  public: {
    Tables: {
      exercises: Table<
        ExerciseRow,
        Omit<ExerciseRow, 'id' | 'created_at' | 'start_photo_path' | 'end_photo_path' | 'muscle_image_path' | 'favorite'> &
          Partial<Pick<ExerciseRow, 'id' | 'created_at' | 'start_photo_path' | 'end_photo_path' | 'muscle_image_path' | 'favorite'>>,
        Partial<Omit<ExerciseRow, 'id' | 'user_id' | 'created_at'>>
      >
      workout_sessions: Table<
        WorkoutSessionRow,
        Omit<WorkoutSessionRow, 'id' | 'created_at'> & Partial<Pick<WorkoutSessionRow, 'id' | 'created_at'>>,
        Partial<Omit<WorkoutSessionRow, 'id' | 'user_id' | 'created_at'>>
      >
      workout_entries: Table<
        WorkoutEntryRow,
        Omit<WorkoutEntryRow, 'id'> & Partial<Pick<WorkoutEntryRow, 'id'>>,
        Partial<Omit<WorkoutEntryRow, 'id' | 'user_id'>>
      >
      workout_sets: Table<
        WorkoutSetRow,
        Omit<WorkoutSetRow, 'id'> & Partial<Pick<WorkoutSetRow, 'id'>>,
        Partial<Omit<WorkoutSetRow, 'id' | 'user_id'>>
      >
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? ''

export const supabase = supabaseUrl && supabaseAnonKey
  ? createClient<Database>(supabaseUrl, supabaseAnonKey)
  : null

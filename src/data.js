export const STORAGE_KEY = 'gymbook-data-v1'
export const DATA_SCHEMA_VERSION = 2
export const muscleGroups = ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Arms', 'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Core', 'Full body', 'Other']

export const starterExercises = [
  {
    id: 'barbell-squat',
    name: 'Barbell squat',
    muscles: ['Quads', 'Glutes'],
    equipment: 'Barbell',
    startPhoto: '',
    endPhoto: '',
    muscleImage: '',
    instructions: ['Rest the bar across your upper back.', 'Sit your hips down and back while keeping your chest lifted.', 'Drive through your whole foot to stand.'],
    keyTips: ['Brace your core before each rep.', 'Keep your knees tracking in line with your toes.', 'Stop at a depth you can control.'],
    avoid: ['Do not let your knees collapse inward.', 'Avoid rounding your back or bouncing out of the bottom.'],
    favorite: true,
  },
  {
    id: 'dumbbell-bench-press',
    name: 'Dumbbell bench press',
    muscles: ['Chest', 'Shoulders', 'Triceps'],
    equipment: 'Dumbbells',
    startPhoto: '',
    endPhoto: '',
    muscleImage: '',
    instructions: ['Lie on a flat bench with a dumbbell in each hand.', 'Lower the weights beside your chest.', 'Press up until your arms are extended.'],
    keyTips: ['Keep your wrists stacked over your elbows.', 'Lower slowly and avoid bouncing the weights at the bottom.'],
    avoid: ['Do not flare your elbows straight out to the sides.', 'Avoid arching excessively or letting the weights drift over your face.'],
    favorite: true,
  },
  {
    id: 'romanian-deadlift',
    name: 'Romanian deadlift',
    muscles: ['Hamstrings', 'Glutes', 'Back'],
    equipment: 'Barbell',
    startPhoto: '',
    endPhoto: '',
    muscleImage: '',
    instructions: ['Stand tall with the bar against your thighs.', 'Push your hips back with a soft bend in your knees, lowering the bar along your legs.', 'Squeeze your glutes to return.'],
    keyTips: ['Keep your back neutral and the bar close.', 'Stop when you feel a hamstring stretch without rounding your back.'],
    avoid: ['Do not turn the movement into a squat.', 'Avoid rounding your lower back or letting the bar drift away.'],
    favorite: false,
  },
  {
    id: 'lat-pulldown',
    name: 'Lat pulldown',
    muscles: ['Back', 'Biceps'],
    equipment: 'Cable machine',
    startPhoto: '',
    endPhoto: '',
    muscleImage: '',
    instructions: ['Sit facing the machine and grip the bar just wider than shoulder-width.', 'Pull your elbows down toward your sides.', 'Return the bar with control.'],
    keyTips: ['Keep your torso steady and shoulders away from your ears.', 'Pull with your elbows and control the return.'],
    avoid: ['Do not pull the bar behind your neck.', 'Avoid leaning back to swing the weight.'],
    favorite: false,
  },
  {
    id: 'overhead-press',
    name: 'Dumbbell shoulder press',
    muscles: ['Shoulders', 'Triceps'],
    equipment: 'Dumbbells',
    startPhoto: '',
    endPhoto: '',
    muscleImage: '',
    instructions: ['Start with dumbbells at shoulder height.', 'Press overhead until your arms are comfortably extended.', 'Lower back to the start.'],
    keyTips: ['Keep your ribs down and wrists straight.', 'Use a range of motion that feels comfortable for your shoulders.'],
    avoid: ['Do not arch your lower back to finish the press.', 'Avoid locking your elbows forcefully.'],
    favorite: false,
  },
  {
    id: 'plank',
    name: 'Forearm plank',
    muscles: ['Core', 'Shoulders', 'Glutes'],
    equipment: 'Bodyweight',
    startPhoto: '',
    endPhoto: '',
    muscleImage: '',
    instructions: ['Place your forearms on the floor with elbows below shoulders.', 'Extend your legs and hold a straight line from head to heels.'],
    keyTips: ['Squeeze your glutes and brace as if preparing for a gentle tap.', 'Stop if your lower back starts to sag.'],
    avoid: ['Do not let your hips sag or pike up.', 'Avoid holding your breath.'],
    favorite: false,
  },
]

export function normalizeWorkoutData(data) {
  if (!data || !Array.isArray(data.exercises) || !Array.isArray(data.sessions)) return data
  return {
    exercises: data.exercises.map((exercise) => {
      if (!exercise || typeof exercise !== 'object') return exercise
      const starter = starterExercises.find((item) => item.id === exercise.id)
      const hasLegacyPositionPhotos = data.schemaVersion !== DATA_SCHEMA_VERSION && Boolean(exercise.startPhoto || exercise.endPhoto)
      const legacyPhotoUsedAsMuscleImage = hasLegacyPositionPhotos &&
        (exercise.muscleImage === exercise.startPhoto || exercise.muscleImage === exercise.endPhoto)
      return {
        ...exercise,
        muscles: Array.isArray(exercise.muscles)
          ? [...new Set(exercise.muscles.filter((muscle) => typeof muscle === 'string' && muscle.trim()).map((muscle) => muscle.trim()))]
          : starter?.muscles || [typeof exercise.muscle === 'string' && exercise.muscle.trim() ? exercise.muscle.trim() : 'Other'],
        startPhoto: typeof exercise.startPhoto === 'string' ? exercise.startPhoto : '',
        endPhoto: typeof exercise.endPhoto === 'string' ? exercise.endPhoto : '',
        muscleImage: typeof exercise.muscleImage === 'string' && !legacyPhotoUsedAsMuscleImage
          ? exercise.muscleImage
          : '',
        instructions: Array.isArray(exercise.instructions)
          ? exercise.instructions
          : starter?.instructions || (typeof exercise.instructions === 'string' && exercise.instructions.trim() ? [exercise.instructions.trim()] : []),
        keyTips: Array.isArray(exercise.keyTips)
          ? exercise.keyTips
          : Array.isArray(exercise.focus)
            ? exercise.focus
            : starter?.keyTips || (typeof exercise.focus === 'string' && exercise.focus.trim() ? [exercise.focus.trim()] : []),
        avoid: Array.isArray(exercise.avoid)
          ? exercise.avoid
          : starter?.avoid || [],
      }
    }),
    schemaVersion: DATA_SCHEMA_VERSION,
    sessions: data.sessions,
  }
}

function isValidExercise(exercise) {
  return exercise &&
    typeof exercise.id === 'string' &&
    typeof exercise.name === 'string' &&
    Array.isArray(exercise.muscles) &&
    exercise.muscles.length > 0 &&
    exercise.muscles.every((muscle) => typeof muscle === 'string' && muscle.trim()) &&
    typeof exercise.equipment === 'string' &&
    typeof exercise.startPhoto === 'string' &&
    typeof exercise.endPhoto === 'string' &&
    typeof exercise.muscleImage === 'string' &&
    Array.isArray(exercise.instructions) &&
    exercise.instructions.length > 0 &&
    exercise.instructions.every((bullet) => typeof bullet === 'string' && bullet.trim()) &&
    Array.isArray(exercise.keyTips) &&
    exercise.keyTips.length > 0 &&
    exercise.keyTips.every((bullet) => typeof bullet === 'string' && bullet.trim()) &&
    Array.isArray(exercise.avoid) &&
    exercise.avoid.every((bullet) => typeof bullet === 'string' && bullet.trim())
}

function isValidSession(session) {
  return session &&
    typeof session.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(session.date) &&
    Array.isArray(session.entries) &&
    session.entries.every((entry) =>
      entry &&
      typeof entry.exerciseId === 'string' &&
      typeof entry.exerciseName === 'string' &&
      Array.isArray(entry.sets) &&
      entry.sets.every((set) =>
        set &&
        Number.isFinite(set.reps) &&
        set.reps > 0 &&
        Number.isFinite(set.weight) &&
        set.weight >= 0,
      ),
    )
}

export function isValidWorkoutData(data) {
  return data &&
    Array.isArray(data.exercises) &&
    data.exercises.every(isValidExercise) &&
    Array.isArray(data.sessions) &&
    data.sessions.every(isValidSession)
}

export function readStoredData() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) return { schemaVersion: DATA_SCHEMA_VERSION, exercises: starterExercises, sessions: [] }
    const parsed = normalizeWorkoutData(JSON.parse(stored))
    if (isValidWorkoutData(parsed)) return parsed
    console.error('The saved workout data has an invalid format. Starting with the starter exercise library.')
  } catch (error) {
    console.error('Could not read the saved workout data.', error)
  }
  return { schemaVersion: DATA_SCHEMA_VERSION, exercises: starterExercises, sessions: [] }
}

export function getExerciseRecords(sessions, exerciseId) {
  const entries = sessions.flatMap((session) =>
    session.entries
      .filter((entry) => entry.exerciseId === exerciseId)
      .flatMap((entry) => entry.sets.map((set) => ({ ...set, date: session.date }))),
  )
  const bestWeight = entries.reduce((best, set) => Math.max(best, Number(set.weight) || 0), 0)
  const bestReps = entries.reduce((best, set) => Math.max(best, Number(set.reps) || 0), 0)
  const latestDate = entries.length ? entries.reduce((latest, set) => (set.date > latest ? set.date : latest), '') : null
  return { bestWeight, bestReps, latestDate, totalSets: entries.length }
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { DATA_SCHEMA_VERSION, getExerciseRecords, isValidWorkoutData, muscleGroups, normalizeWorkoutData, readStoredData, STORAGE_KEY } from './data.js'

const navItems = [
  { id: 'home', label: 'Overview', icon: 'grid' },
  { id: 'library', label: 'Exercises', icon: 'dumbbell' },
  { id: 'workout', label: 'Log workout', icon: 'plus' },
  { id: 'history', label: 'History', icon: 'clock' },
]

const muscleColors = {
  Chest: 'coral',
  Quads: 'green',
  Hamstrings: 'purple',
  Back: 'blue',
  Shoulders: 'yellow',
  Biceps: 'pink',
  Triceps: 'purple',
  Core: 'orange',
  Arms: 'pink',
  Glutes: 'green',
  Calves: 'yellow',
  'Full body': 'green',
  Other: 'blue',
}

function localDateISO(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function Icon({ name, size = 20 }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
    dumbbell: <><path d="M6.5 6.5v11M3.5 9v6M17.5 6.5v11M20.5 9v6M6.5 12h11" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    download: <><path d="M12 3v12m-5-5 5 5 5-5M4 20h16" /></>,
    upload: <><path d="M12 16V4m-5 5 5-5 5 5M4 20h16" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    body: <><circle cx="12" cy="4.5" r="2.2" /><path d="M8.2 9c0-1.1.9-2 2-2h3.6c1.1 0 2 .9 2 2l1.5 6.5M8.2 9l-1.5 6.5M12 7v7m-3 0-1 7m7-7 1 7m-4-7v7" /></>,
    edit: <><path d="m15 5 4 4M4 20l4-.8L19 8a2.8 2.8 0 0 0-4-4L4 15l-.8 4.2Z" /></>,
    heart: <path d="M20.8 8.7c0 5.2-8.8 10-8.8 10s-8.8-4.8-8.8-10a4.7 4.7 0 0 1 8.8-2.2 4.7 4.7 0 0 1 8.8 2.2Z" />,
    photo: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8.5" cy="9" r="1.5" /><path d="m21 15-5-5L5 20" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    trash: <><path d="M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3" /></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
    spark: <><path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z" /><path d="m19 16 .7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7L19 16Z" /></>,
  }
  return <svg {...common}>{paths[name] || paths.spark}</svg>
}

function ExerciseImageUpload({ image, label, description, onChange, muscles = [] }) {
  const inputRef = useRef(null)
  const isMuscleDiagram = label === 'Muscle diagram'
  return (
    <article className="exercise-image-card">
      <div className="exercise-image-heading">{label.toUpperCase()}</div>
      <div className={`exercise-image-upload ${isMuscleDiagram ? 'muscle-diagram' : ''}`}>
        {image ? <img src={image} alt={`${label}${isMuscleDiagram && muscles.length ? ` for ${muscles.join(', ')}` : ''}`} /> : (
          <div className="exercise-image-empty">
            <Icon name={isMuscleDiagram ? 'body' : 'photo'} size={32} />
            <strong>No {label.toLowerCase()} uploaded</strong>
            <span>{description}</span>
          </div>
        )}
        <button className="photo-edit" type="button" onClick={() => inputRef.current?.click()} aria-label={`${image ? 'Replace' : 'Upload'} ${label.toLowerCase()}`}>
          <Icon name={image ? 'edit' : 'plus'} size={16} />
        </button>
        <input ref={inputRef} type="file" accept="image/*" hidden onChange={(event) => { onChange(event.target.files?.[0]); event.target.value = '' }} />
      </div>
    </article>
  )
}

function BulletListEditor({ title, values, onChange, placeholder }) {
  function updateBullet(index, value) {
    onChange((current) => current.map((bullet, bulletIndex) => bulletIndex === index ? value : bullet))
  }

  return (
    <div className="bullet-editor">
      <span className="field-label">{title}</span>
      {values.map((bullet, index) => (
        <div className="bullet-input-row" key={index}>
          <span className="bullet-input-dot" aria-hidden="true">•</span>
          <input aria-label={`${title} bullet ${index + 1}`} required maxLength="240" value={bullet} placeholder={placeholder} onChange={(event) => updateBullet(index, event.target.value)} />
          <button type="button" className="remove-set" aria-label={`Remove ${title.toLowerCase()} bullet ${index + 1}`} disabled={values.length === 1} onClick={() => onChange((current) => current.filter((_, bulletIndex) => bulletIndex !== index))}><Icon name="trash" size={16} /></button>
        </div>
      ))}
      <button type="button" className="add-bullet-button" onClick={() => onChange((current) => [...current, ''])}><Icon name="plus" size={15} /> Add bullet</button>
    </div>
  )
}

function ExerciseEditorModal({ exercise, onClose, onSave }) {
  const [muscles, setMuscles] = useState(exercise?.muscles || ['Chest'])
  const [instructions, setInstructions] = useState(exercise?.instructions || [''])
  const [keyTips, setKeyTips] = useState(exercise?.keyTips || [''])
  const [avoid, setAvoid] = useState(exercise?.avoid?.length ? exercise.avoid : [''])
  const [error, setError] = useState('')

  function toggleMuscle(muscle) {
    setMuscles((current) => current.includes(muscle) ? current.filter((item) => item !== muscle) : [...current, muscle])
  }

  function submit(event) {
    event.preventDefault()
    if (!muscles.length) {
      setError('Select at least one muscle group.')
      return
    }
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name')).trim()
    const instructionBullets = instructions.map((bullet) => bullet.trim())
    const tipBullets = keyTips.map((bullet) => bullet.trim())
    const avoidBullets = avoid.map((bullet) => bullet.trim())
    if (!name || instructionBullets.some((bullet) => !bullet) || tipBullets.some((bullet) => !bullet) || avoidBullets.some((bullet) => !bullet)) {
      setError('Fill in the exercise name and every bullet point.')
      return
    }
    onSave({
      name,
      muscles,
      equipment: String(form.get('equipment')).trim() || 'Bodyweight',
      instructions: instructionBullets,
      keyTips: tipBullets,
      avoid: avoidBullets,
    })
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="form-modal" role="dialog" aria-modal="true" aria-labelledby="exercise-form-title">
        <button className="modal-close" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
        <p className="eyebrow"><span className="eyebrow-line" /> {exercise ? 'UPDATE YOUR LIBRARY' : 'GROW YOUR LIBRARY'}</p>
        <h2 id="exercise-form-title">{exercise ? 'Edit exercise' : 'Add an exercise'}<span className="title-period">.</span></h2>
        <p className="modal-intro">{exercise ? 'Update the details and coaching points for this movement.' : 'Add a movement and its coaching points to your library.'} Upload its three reference images from the exercise details.</p>
        <form onSubmit={submit} className="exercise-form">
          <label>EXERCISE NAME<input name="name" required maxLength="70" placeholder="e.g. Goblet squat" defaultValue={exercise?.name || ''} autoFocus /></label>
          <fieldset className="muscle-selector">
            <legend>MUSCLE GROUPS</legend>
            <div className="muscle-options">{muscleGroups.map((muscle) => <label className={`muscle-option ${muscles.includes(muscle) ? 'selected' : ''}`} key={muscle}><input type="checkbox" checked={muscles.includes(muscle)} onChange={() => toggleMuscle(muscle)} /><span>{muscle}</span></label>)}</div>
          </fieldset>
          <label>EQUIPMENT<input name="equipment" maxLength="50" placeholder="e.g. Dumbbells" defaultValue={exercise?.equipment || ''} /></label>
          <BulletListEditor title="HOW TO DO IT" values={instructions} onChange={setInstructions} placeholder="One step or instruction" />
          <BulletListEditor title="KEY TIPS" values={keyTips} onChange={setKeyTips} placeholder="One form cue or safety note" />
          <BulletListEditor title="WHAT TO AVOID" values={avoid} onChange={setAvoid} placeholder="One mistake or movement to avoid" />
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button modal-submit" type="submit"><Icon name={exercise ? 'check' : 'plus'} size={17} /> {exercise ? 'Save changes' : 'Add to my library'}</button>
        </form>
      </section>
    </div>
  )
}

function App() {
  const [data, setData] = useState(readStoredData)
  const [page, setPage] = useState('home')
  const [query, setQuery] = useState('')
  const [selectedMuscle, setSelectedMuscle] = useState('all')
  const [selectedEquipment, setSelectedEquipment] = useState('all')
  const [selectedExercise, setSelectedExercise] = useState(null)
  const [modal, setModal] = useState(null)
  const [notice, setNotice] = useState('')
  const importRef = useRef(null)
  const [draftSets, setDraftSets] = useState([{ reps: '', weight: '' }])
  const [workoutExercise, setWorkoutExercise] = useState('')

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch (error) {
      console.error('Could not save your workout data.', error)
      setNotice('Storage is full. Export a backup and remove a few photos to continue.')
    }
  }, [data])

  useEffect(() => {
    if (!notice) return undefined
    const timer = window.setTimeout(() => setNotice(''), 4000)
    return () => window.clearTimeout(timer)
  }, [notice])

  const exercises = data.exercises
  const sessions = data.sessions
  const equipmentOptions = useMemo(() => [...new Set([...exercises.map((exercise) => exercise.equipment).filter(Boolean), ...(selectedEquipment === 'all' ? [] : [selectedEquipment])])].sort(), [exercises, selectedEquipment])
  const filteredExercises = useMemo(() => exercises.filter((exercise) =>
    `${exercise.name} ${exercise.muscles.join(' ')} ${exercise.equipment}`.toLowerCase().includes(query.trim().toLowerCase()) &&
    (selectedMuscle === 'all' || exercise.muscles.includes(selectedMuscle)) &&
    (selectedEquipment === 'all' || exercise.equipment === selectedEquipment),
  ), [exercises, query, selectedMuscle, selectedEquipment])
  const recentSessions = [...sessions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4)
  const totalSets = sessions.reduce((total, session) => total + session.entries.reduce((sum, entry) => sum + entry.sets.length, 0), 0)
  const currentExercise = exercises.find((exercise) => exercise.id === workoutExercise) || exercises[0]

  function updateData(updater) {
    setData((current) => typeof updater === 'function' ? updater(current) : updater)
  }

  function openWorkout(exerciseId = '') {
    setWorkoutExercise(exerciseId || exercises[0]?.id || '')
    setDraftSets([{ reps: '', weight: '' }])
    setPage('workout')
  }

  function resizePhoto(file) {
    return new Promise((resolve, reject) => {
      if (!file) return resolve('')
      if (!file.type.startsWith('image/')) return reject(new Error('Choose an image file.'))
      const reader = new FileReader()
      reader.onerror = () => reject(new Error('This image could not be opened.'))
      reader.onload = () => {
        const image = new Image()
        image.onerror = () => reject(new Error('This image could not be opened.'))
        image.onload = () => {
          const scale = Math.min(1, 1200 / Math.max(image.width, image.height))
          const canvas = document.createElement('canvas')
          canvas.width = Math.max(1, Math.round(image.width * scale))
          canvas.height = Math.max(1, Math.round(image.height * scale))
          canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
          resolve(canvas.toDataURL('image/jpeg', 0.78))
        }
        image.src = reader.result
      }
      reader.readAsDataURL(file)
    })
  }

  async function setExercisePhoto(exerciseId, field, file) {
    try {
      const photo = await resizePhoto(file)
      if (!photo) return
      updateData((current) => ({ ...current, exercises: current.exercises.map((exercise) => exercise.id === exerciseId ? { ...exercise, [field]: photo } : exercise) }))
    } catch (error) {
      console.error('Could not process the selected photo.', error)
      setNotice(error.message)
    }
  }

  function exportData() {
    const blob = new Blob([JSON.stringify({ version: DATA_SCHEMA_VERSION, ...data }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `gymbook-backup-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
    setNotice('Backup downloaded. Keep it somewhere safe to sync with another device.')
  }

  async function importData(file) {
    if (!file) return
    try {
      const backup = normalizeWorkoutData(JSON.parse(await file.text()))
      if (!isValidWorkoutData(backup)) {
        throw new Error('This file is not a valid Gymbook backup.')
      }
      updateData(backup)
      setNotice('Backup restored on this device.')
    } catch (error) {
      console.error('Could not import the selected backup.', error)
      setNotice(error instanceof SyntaxError ? 'This file is not valid JSON.' : error.message)
    } finally {
      if (importRef.current) importRef.current.value = ''
    }
  }

  function saveWorkout(event) {
    event.preventDefault()
    const sets = draftSets.map((set) => ({ reps: Number(set.reps), weight: Number(set.weight) || 0 })).filter((set) => set.reps > 0)
    if (!currentExercise || !sets.length) {
      setNotice('Add at least one set with a rep count.')
      return
    }
    const entry = { exerciseId: currentExercise.id, exerciseName: currentExercise.name, sets }
    updateData((current) => ({ ...current, sessions: [{ id: crypto.randomUUID(), date: localDateISO(), entries: [entry] }, ...current.sessions] }))
    setDraftSets([{ reps: '', weight: '' }])
    setPage('history')
    setNotice('Workout saved. Nice work!')
  }

  function saveExerciseDetails(details) {
    const editing = modal === 'edit-exercise'
    const exercise = editing
      ? { ...selected, ...details }
      : { id: crypto.randomUUID(), ...details, startPhoto: '', endPhoto: '', muscleImage: '', favorite: false }
    updateData((current) => ({
      ...current,
      exercises: editing
        ? current.exercises.map((item) => item.id === exercise.id ? exercise : item)
        : [exercise, ...current.exercises],
    }))
    setModal(null)
    setSelectedExercise(exercise.id)
    setNotice(editing ? 'Exercise updated.' : 'Exercise added to your library.')
  }

  function toggleFavorite(exerciseId) {
    updateData((current) => ({ ...current, exercises: current.exercises.map((exercise) => exercise.id === exerciseId ? { ...exercise, favorite: !exercise.favorite } : exercise) }))
  }

  function removeSession(sessionId) {
    updateData((current) => ({ ...current, sessions: current.sessions.filter((session) => session.id !== sessionId) }))
    setNotice('Workout removed from history.')
  }

  function selectPage(id) {
    setPage(id)
    setSelectedExercise(null)
  }

  const selected = exercises.find((exercise) => exercise.id === selectedExercise)
  const editingExercise = modal === 'edit-exercise' ? selected : null
  const workoutDays = [...Array(7)].map((_, index) => {
    const date = new Date()
    date.setDate(date.getDate() - (6 - index))
    const day = localDateISO(date)
    return { day: date.toLocaleDateString('en', { weekday: 'short' }).slice(0, 1), active: sessions.some((session) => session.date === day) }
  })

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button className="brand" onClick={() => selectPage('home')} aria-label="Gymbook overview">
          <span className="brand-mark"><Icon name="dumbbell" size={22} /></span>
          <span>gymbook<span className="brand-dot">.</span></span>
        </button>
        <div className="side-label">YOUR SPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {navItems.map((item) => <button key={item.id} className={`nav-item ${page === item.id ? 'active' : ''}`} onClick={() => selectPage(item.id)}><Icon name={item.icon} size={19} /><span>{item.label}</span>{item.id === 'workout' && <span className="nav-plus">+</span>}</button>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="quote-card"><span className="quote-icon"><Icon name="spark" size={17} /></span><p>Small steps.<br />Strong habits.</p><span className="quote-caption">YOUR OWN PACE, EVERY DAY</span></div>
          <button className="nav-item settings-nav" onClick={() => setModal('backup')}><Icon name="download" size={19} /><span>Backup & sync</span></button>
          <div className="privacy-note"><span className="privacy-dot" /> Stored privately on this device</div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="mobile-brand"><span className="brand-mark"><Icon name="dumbbell" size={19} /></span><b>gymbook<span className="brand-dot">.</span></b></div>
          <div className="topbar-date">{new Date().toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' })}</div>
          <button className="backup-top" onClick={() => setModal('backup')}><Icon name="download" size={17} /><span>Backup & sync</span></button>
        </header>

        <div className="content">
          {page === 'home' && <section className="page-section">
            <div className="welcome-row">
              <div><p className="eyebrow"><span className="eyebrow-line" /> YOUR TRAINING JOURNAL</p><h1>A little stronger,<br /><span>every session.</span></h1><p className="welcome-copy">Your progress is built one rep at a time. Ready to get moving?</p>
                <button className="primary-button" onClick={() => openWorkout()}><Icon name="plus" size={18} /> Log a workout <Icon name="arrow" size={17} /></button>
              </div>
              <div className="hero-illustration" aria-hidden="true"><div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" /><div className="hero-sun" /><svg viewBox="0 0 210 235"><path d="M104 49c-9 0-15-7-15-16s6-16 15-16 15 7 15 16-6 16-15 16Z" /><path d="m104 51-6 48 30 26M99 65l-35 22-21 1M105 99l-27 44-5 54M128 125l31 33 7 43M63 87 49 71M160 158l-12 8" /><path d="M68 73h22M140 107l18 5" /><path d="M62 205h27m57 0h27" /></svg><span className="hero-label">SHOW UP<br />FOR YOURSELF</span></div>
            </div>

            <div className="stats-grid">
              <div className="stat-card"><span className="stat-icon mint"><Icon name="dumbbell" size={18} /></span><div className="stat-label">EXERCISES</div><div className="stat-value">{exercises.length}<span> movements</span></div><div className="stat-note">In your personal library</div></div>
              <div className="stat-card"><span className="stat-icon peach"><Icon name="check" size={18} /></span><div className="stat-label">WORKOUTS LOGGED</div><div className="stat-value">{sessions.length}<span> sessions</span></div><div className="stat-note">Your effort adds up</div></div>
              <div className="stat-card"><span className="stat-icon lilac"><Icon name="spark" size={18} /></span><div className="stat-label">SETS COMPLETED</div><div className="stat-value">{totalSets}<span> total sets</span></div><div className="stat-note">Every rep counts</div></div>
              <div className="stat-card week-stat"><div className="stat-label">THIS WEEK</div><div className="week-dots">{workoutDays.map((day, index) => <div key={index}><span className={`week-dot ${day.active ? 'done' : ''}`}>{day.active && <Icon name="check" size={13} />}</span><small>{day.day}</small></div>)}</div><div className="stat-note">{workoutDays.filter((day) => day.active).length} active {workoutDays.filter((day) => day.active).length === 1 ? 'day' : 'days'} this week</div></div>
            </div>

            <div className="home-columns">
              <section className="panel recent-panel"><div className="section-heading"><div><p className="eyebrow">KEEP THE MOMENTUM</p><h2>Recent workouts</h2></div><button className="text-button" onClick={() => selectPage('history')}>View all <Icon name="arrow" size={15} /></button></div>
                {recentSessions.length ? <div className="recent-list">{recentSessions.map((session) => {
                  const sets = session.entries.reduce((sum, entry) => sum + entry.sets.length, 0)
                  return <div className="recent-row" key={session.id}><span className="recent-icon"><Icon name="dumbbell" size={17} /></span><div className="recent-info"><strong>{session.entries.map((entry) => entry.exerciseName).join(', ')}</strong><span>{new Date(`${session.date}T12:00:00`).toLocaleDateString('en', { month: 'short', day: 'numeric' })} · {sets} sets</span></div><span className="recent-arrow"><Icon name="arrow" size={16} /></span></div>
                })}</div> : <div className="empty-mini"><span className="empty-icon"><Icon name="spark" /></span><div><strong>Your story starts here.</strong><p>Log a workout to see it show up here.</p></div></div>}
              </section>
              <section className="panel quick-panel"><div className="section-heading"><div><p className="eyebrow">PICK UP WHERE YOU LEFT OFF</p><h2>Explore exercises</h2></div><button className="icon-button" aria-label="View exercise library" onClick={() => selectPage('library')}><Icon name="arrow" size={17} /></button></div>
                <div className="quick-exercises">{exercises.filter((exercise) => exercise.favorite).slice(0, 3).map((exercise) => <button className="quick-exercise" key={exercise.id} onClick={() => { setSelectedExercise(exercise.id); setPage('library') }}><span className={`exercise-thumb ${muscleColors[exercise.muscles[0]] || 'blue'}`}><Icon name="body" size={21} /></span><span className="quick-name">{exercise.name}</span><span className="quick-muscle">{exercise.muscles.join(', ')}</span><Icon name="arrow" size={15} /></button>)}
                {!exercises.some((exercise) => exercise.favorite) && <p className="soft-copy">Favorite exercises to pin them here.</p>}</div>
              </section>
            </div>
          </section>}

          {page === 'library' && <section className="page-section">
            <div className="page-heading-row"><div><p className="eyebrow"><span className="eyebrow-line" /> YOUR MOVEMENT MENU</p><h1>Exercise library<span className="title-period">.</span></h1><p className="welcome-copy">Your go-to moves, all in one place.</p></div><button className="primary-button" onClick={() => setModal('add-exercise')}><Icon name="plus" size={18} /> Add exercise</button></div>
            <div className="library-toolbar">
              <div className="search-box"><Icon name="search" size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search exercises or muscle groups" aria-label="Search exercises" /></div>
              <select className="library-filter" aria-label="Filter by muscle group" value={selectedMuscle} onChange={(event) => setSelectedMuscle(event.target.value)}><option value="all">All muscle groups</option>{muscleGroups.map((muscle) => <option key={muscle} value={muscle}>{muscle}</option>)}</select>
              <select className="library-filter" aria-label="Filter by equipment" value={selectedEquipment} onChange={(event) => setSelectedEquipment(event.target.value)}><option value="all">All equipment</option>{equipmentOptions.map((equipment) => <option key={equipment} value={equipment}>{equipment}</option>)}</select>
              <span className="result-count">{filteredExercises.length} {filteredExercises.length === 1 ? 'exercise' : 'exercises'}</span>
            </div>
            <div className="exercise-grid">{filteredExercises.map((exercise) => {
              const record = getExerciseRecords(sessions, exercise.id)
              return <article className="exercise-card" key={exercise.id}>
                <button className="exercise-art" onClick={() => setSelectedExercise(exercise.id)} aria-label={`View ${exercise.name} details`}>
                  <span className={`art-wash ${muscleColors[exercise.muscles[0]] || 'blue'}`} />
                  {exercise.muscleImage ? <img className="exercise-art-image" src={exercise.muscleImage} alt={`Muscles worked: ${exercise.muscles.join(', ')}`} /> : <span className="exercise-art-empty"><Icon name="body" size={39} /><small>Upload muscle image in details</small></span>}
                  <span className="art-tag">{exercise.muscles.map((muscle) => <span key={muscle}>{muscle}</span>)}</span>
                </button>
                <div className="exercise-card-body"><div className="exercise-card-top"><div><h3>{exercise.name}</h3><span className="equipment">{exercise.equipment}</span></div><button className={`favorite-button ${exercise.favorite ? 'favorited' : ''}`} aria-label={exercise.favorite ? 'Remove from favorites' : 'Add to favorites'} onClick={() => toggleFavorite(exercise.id)}><Icon name="heart" size={18} /></button></div>
                  <div className="exercise-record"><span>{record.totalSets ? `Last trained ${new Date(`${record.latestDate}T12:00:00`).toLocaleDateString('en', { month: 'short', day: 'numeric' })}` : 'Not logged yet'}</span><span>{record.bestWeight ? `Best ${record.bestWeight} kg · ${record.bestReps} reps` : record.bestReps ? `Best ${record.bestReps} reps` : 'Build your first record'}</span></div>
                  <button className="card-link" onClick={() => setSelectedExercise(exercise.id)}>View exercise <Icon name="arrow" size={15} /></button>
                </div>
              </article>
            })}</div>
            {!filteredExercises.length && <div className="empty-state"><Icon name="search" size={25} /><h3>No matching exercises</h3><p>Try a different search, or add a new exercise to your library.</p></div>}
          </section>}

          {page === 'workout' && <section className="page-section workout-page">
            <div className="page-heading-row"><div><p className="eyebrow"><span className="eyebrow-line" /> YOUR SESSION</p><h1>Log a workout<span className="title-period">.</span></h1><p className="welcome-copy">Keep a record of what you did today.</p></div><span className="today-pill">{new Date().toLocaleDateString('en', { month: 'short', day: 'numeric' })}</span></div>
            {exercises.length ? <form className="workout-form" onSubmit={saveWorkout}>
              <label className="field-label" htmlFor="workout-exercise">EXERCISE</label>
              <select id="workout-exercise" value={currentExercise?.id || ''} onChange={(event) => setWorkoutExercise(event.target.value)} className="exercise-select">{exercises.map((exercise) => <option value={exercise.id} key={exercise.id}>{exercise.name}</option>)}</select>
              {currentExercise && <div className="workout-exercise-preview"><span className={`exercise-thumb ${muscleColors[currentExercise.muscles[0]] || 'blue'}`}><Icon name="body" size={21} /></span><div><strong>{currentExercise.name}</strong><span>{currentExercise.muscles.join(', ')} · {currentExercise.equipment}</span></div><button type="button" className="text-button" onClick={() => { setSelectedExercise(currentExercise.id); setPage('library') }}>History <Icon name="arrow" size={14} /></button></div>}
              <div className="set-list-heading"><span className="field-label">YOUR SETS</span><div><span>REPS</span><span>WEIGHT (KG)</span><span /></div></div>
              <div className="workout-sets">{draftSets.map((set, index) => <div className="set-row" key={index}><span className="set-number">{String(index + 1).padStart(2, '0')}</span><input type="number" min="1" inputMode="numeric" placeholder="0" aria-label={`Set ${index + 1} reps`} value={set.reps} onChange={(event) => setDraftSets((current) => current.map((item, i) => i === index ? { ...item, reps: event.target.value } : item))} /><input type="number" min="0" step="0.5" inputMode="decimal" placeholder="0" aria-label={`Set ${index + 1} weight in kilograms`} value={set.weight} onChange={(event) => setDraftSets((current) => current.map((item, i) => i === index ? { ...item, weight: event.target.value } : item))} /><button type="button" className="remove-set" aria-label={`Remove set ${index + 1}`} onClick={() => setDraftSets((current) => current.length > 1 ? current.filter((_, i) => i !== index) : current)}><Icon name="trash" size={17} /></button></div>)}</div>
              <button type="button" className="add-set-button" onClick={() => setDraftSets((current) => [...current, { reps: '', weight: '' }])}><Icon name="plus" size={17} /> Add another set</button>
              <div className="workout-form-bottom"><p>Leave weight at 0 for bodyweight exercises.</p><button className="primary-button" type="submit"><Icon name="check" size={18} /> Save workout</button></div>
            </form> : <div className="empty-state"><h3>Your library is empty</h3><p>Add an exercise before logging a workout.</p><button className="primary-button" onClick={() => setModal('add-exercise')}><Icon name="plus" /> Add exercise</button></div>}
          </section>}

          {page === 'history' && <section className="page-section">
            <div className="page-heading-row"><div><p className="eyebrow"><span className="eyebrow-line" /> YOUR PROGRESS</p><h1>Workout history<span className="title-period">.</span></h1><p className="welcome-copy">Every session is a step forward.</p></div><button className="primary-button" onClick={() => openWorkout()}><Icon name="plus" size={18} /> Log workout</button></div>
            <div className="history-summary"><div><span className="history-summary-label">TOTAL WORKOUTS</span><strong>{sessions.length}</strong><span>sessions logged</span></div><div><span className="history-summary-label">TOTAL SETS</span><strong>{totalSets}</strong><span>sets completed</span></div><div><span className="history-summary-label">EXERCISES TRACKED</span><strong>{new Set(sessions.flatMap((session) => session.entries.map((entry) => entry.exerciseId))).size}</strong><span>movements trained</span></div></div>
            {sessions.length ? <div className="history-list">{[...sessions].sort((a, b) => b.date.localeCompare(a.date)).map((session) => <article className="history-card" key={session.id}><div className="history-date"><strong>{new Date(`${session.date}T12:00:00`).toLocaleDateString('en', { day: '2-digit' })}</strong><span>{new Date(`${session.date}T12:00:00`).toLocaleDateString('en', { month: 'short', year: 'numeric' })}</span></div><div className="history-details">{session.entries.map((entry, index) => <div key={`${entry.exerciseId}-${index}`} className="history-exercise"><strong>{entry.exerciseName}</strong><span>{entry.sets.map((set) => `${set.reps} reps${set.weight ? ` × ${set.weight} kg` : ''}`).join('  ·  ')}</span></div>)}</div><button className="remove-set history-delete" onClick={() => removeSession(session.id)} aria-label="Delete workout"><Icon name="trash" size={17} /></button></article>)}</div> : <div className="empty-state"><span className="empty-icon"><Icon name="clock" size={23} /></span><h3>Your next workout goes here.</h3><p>Start tracking sets and reps to see your progress build over time.</p><button className="primary-button" onClick={() => openWorkout()}><Icon name="plus" size={17} /> Log your first workout</button></div>}
          </section>}
        </div>

        <footer className="footer-note"><span>Made for your progress.</span><span><span className="privacy-dot" /> Private by design · your data stays on your device</span></footer>
      </main>

      <nav className="mobile-nav" aria-label="Mobile navigation">{navItems.map((item) => <button key={item.id} className={page === item.id ? 'active' : ''} onClick={() => item.id === 'workout' ? openWorkout() : selectPage(item.id)}><Icon name={item.icon} size={20} /><span>{item.id === 'home' ? 'Home' : item.id === 'library' ? 'Exercises' : item.id === 'workout' ? 'Log' : 'History'}</span></button>)}</nav>

      {selected && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedExercise(null) }}>
        <section className="detail-modal" role="dialog" aria-modal="true" aria-labelledby="detail-title">
          <button className="modal-close" onClick={() => setSelectedExercise(null)} aria-label="Close exercise details"><Icon name="close" /></button>
          <div className="detail-heading-row"><div className="detail-top"><p className="eyebrow"><span className="eyebrow-line" /> {selected.muscles.join(' · ').toUpperCase()} · {selected.equipment.toUpperCase()}</p><h2 id="detail-title">{selected.name}<span className="title-period">.</span></h2></div><button className="secondary-button" onClick={() => setModal('edit-exercise')}><Icon name="edit" size={16} /> Edit exercise</button></div>
          <div className="detail-image-grid">
            <ExerciseImageUpload image={selected.startPhoto} label="Start position photo" description="Upload a photo of the starting position." onChange={(file) => setExercisePhoto(selected.id, 'startPhoto', file)} />
            <ExerciseImageUpload image={selected.endPhoto} label="End position photo" description="Upload a photo of the finishing position." onChange={(file) => setExercisePhoto(selected.id, 'endPhoto', file)} />
            <ExerciseImageUpload image={selected.muscleImage} label="Muscle diagram" description={`Show the muscles worked${selected.muscles.length ? `: ${selected.muscles.join(', ')}` : '.'}`} muscles={selected.muscles} onChange={(file) => setExercisePhoto(selected.id, 'muscleImage', file)} />
          </div>
          <div className="detail-copy-grid">
            <div><p className="field-label">HOW TO DO IT</p><ul>{selected.instructions.map((bullet, index) => <li key={index}>{bullet}</li>)}</ul></div>
            <div><p className="field-label">KEY TIPS</p><ul>{selected.keyTips.map((bullet, index) => <li key={index}>{bullet}</li>)}</ul></div>
            <div><p className="field-label">WHAT TO AVOID</p>{selected.avoid.length ? <ul>{selected.avoid.map((bullet, index) => <li key={index}>{bullet}</li>)}</ul> : <p className="detail-empty-list">No avoid notes added yet.</p>}</div>
          </div>
          <div className="record-panel"><div className="section-heading"><div><p className="eyebrow">YOUR PROGRESS</p><h3>Personal records</h3></div><button className="text-button" onClick={() => openWorkout(selected.id)}>Log this exercise <Icon name="arrow" size={15} /></button></div>
            {(() => { const record = getExerciseRecords(sessions, selected.id); return <div className="record-stats"><div><span>HEAVIEST SET</span><strong>{record.bestWeight ? <>{record.bestWeight} <small>kg</small></> : '—'}</strong></div><div><span>HIGHEST REPS</span><strong>{record.bestReps || '—'}{record.bestReps ? <small> reps</small> : ''}</strong></div><div><span>SETS LOGGED</span><strong>{record.totalSets}</strong></div></div> })()}
            {(() => {
              const previous = [...sessions].sort((a, b) => b.date.localeCompare(a.date)).flatMap((session) => session.entries.filter((entry) => entry.exerciseId === selected.id).map((entry) => ({ date: session.date, sets: entry.sets })))[0]
              return previous ? <div className="previous-sets"><span className="field-label">MOST RECENT SETS · {new Date(`${previous.date}T12:00:00`).toLocaleDateString('en', { month: 'short', day: 'numeric' })}</span><div>{previous.sets.map((set, index) => <span key={index}>Set {index + 1} <strong>{set.reps} reps{set.weight ? ` · ${set.weight} kg` : ''}</strong></span>)}</div></div> : <p className="previous-empty">Log this exercise to start your history.</p>
            })()}
          </div>
        </section>
      </div>}

      {(modal === 'add-exercise' || modal === 'edit-exercise') && <ExerciseEditorModal key={`${modal}-${editingExercise?.id || 'new'}`} exercise={editingExercise} onClose={() => setModal(null)} onSave={saveExerciseDetails} />}

      {modal === 'backup' && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null) }}><section className="form-modal backup-modal" role="dialog" aria-modal="true" aria-labelledby="backup-title"><button className="modal-close" onClick={() => setModal(null)} aria-label="Close"><Icon name="close" /></button><p className="eyebrow"><span className="eyebrow-line" /> YOUR DATA, YOUR DEVICES</p><h2 id="backup-title">Backup & sync<span className="title-period">.</span></h2><p className="modal-intro">Gymbook saves everything in this browser on this device. Move your library and workout history between devices with a backup file.</p><div className="backup-actions"><button className="backup-action" onClick={exportData}><span className="backup-action-icon"><Icon name="download" /></span><span><strong>Export a backup</strong><small>Download your exercises, photos, and workout history as a JSON file.</small></span><Icon name="arrow" size={18} /></button><button className="backup-action" onClick={() => importRef.current?.click()}><span className="backup-action-icon"><Icon name="upload" /></span><span><strong>Import a backup</strong><small>Restore a Gymbook backup. This replaces the data on this device.</small></span><Icon name="arrow" size={18} /></button><input ref={importRef} hidden type="file" accept=".json,application/json" onChange={(event) => { importData(event.target.files?.[0]); setModal(null) }} /></div><div className="privacy-box"><span className="privacy-dot" /><span>No account. No server. Your data never leaves your device unless you export it.</span></div></section></div>}

      {notice && <div className="toast" role="status"><span className="toast-check"><Icon name={notice.includes('full') || notice.includes('valid') || notice.includes('could not') ? 'close' : 'check'} size={15} /></span>{notice}<button onClick={() => setNotice('')} aria-label="Dismiss notification"><Icon name="close" size={15} /></button></div>}
    </div>
  )
}

export default App

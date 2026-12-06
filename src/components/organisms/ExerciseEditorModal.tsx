import { useState, type FormEvent } from 'react'
import { muscleGroups } from '../../data/exercises'
import type { Exercise, ExerciseDetails, TrackingType } from '../../types'
import { Icon } from '../atoms/Icon'
import { BulletListEditor } from '../molecules/BulletListEditor'

interface ExerciseEditorModalProps {
  exercise: Exercise | null
  onClose: () => void
  onSave: (details: ExerciseDetails) => Promise<void>
}

export function ExerciseEditorModal({ exercise, onClose, onSave }: ExerciseEditorModalProps) {
  const [trackingType, setTrackingType] = useState<TrackingType>(exercise?.trackingType || 'weighted')
  const [muscles, setMuscles] = useState(exercise?.muscles || ['Chest'])
  const [instructions, setInstructions] = useState(exercise?.instructions || [''])
  const [keyTips, setKeyTips] = useState(exercise?.keyTips || [''])
  const [avoid, setAvoid] = useState(exercise?.avoid.length ? exercise.avoid : [''])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function toggleMuscle(muscle: string) {
    setMuscles((current) => current.includes(muscle) ? current.filter((item) => item !== muscle) : [...current, muscle])
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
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

    setSaving(true)
    try {
      await onSave({
        name,
        trackingType,
        muscles,
        equipment: String(form.get('equipment')).trim() || 'Bodyweight',
        instructions: instructionBullets,
        keyTips: tipBullets,
        avoid: avoidBullets,
      })
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save this exercise.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="form-modal" role="dialog" aria-modal="true" aria-labelledby="exercise-form-title">
        <button className="modal-close" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
        <p className="eyebrow"><span className="eyebrow-line" /> {exercise ? 'UPDATE YOUR LIBRARY' : 'GROW YOUR LIBRARY'}</p>
        <h2 id="exercise-form-title">{exercise ? 'Edit exercise' : 'Add an exercise'}<span className="title-period">.</span></h2>
        <p className="modal-intro">
          {exercise ? 'Update the details, coaching points, and set tracking for this movement.' : 'Add a movement, coaching points, and set tracking to your library.'}
          {' '}Upload its three reference images from the exercise details.
        </p>
        <form onSubmit={(event) => { void submit(event) }} className="exercise-form">
          <label>EXERCISE NAME<input name="name" required maxLength={70} placeholder="e.g. Goblet squat" defaultValue={exercise?.name || ''} autoFocus /></label>
          <fieldset className="muscle-selector">
            <legend>MUSCLE GROUPS</legend>
            <div className="muscle-options">
              {muscleGroups.map((muscle) => (
                <label className={`muscle-option ${muscles.includes(muscle) ? 'selected' : ''}`} key={muscle}>
                  <input type="checkbox" checked={muscles.includes(muscle)} onChange={() => toggleMuscle(muscle)} />
                  <span>{muscle}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label>EQUIPMENT<input name="equipment" maxLength={50} placeholder="e.g. Dumbbells" defaultValue={exercise?.equipment || ''} /></label>
          <label>TRACKING TYPE
            <select name="trackingType" value={trackingType} onChange={(event) => {
              const value = event.target.value
              if (value === 'weighted' || value === 'reps' || value === 'time') setTrackingType(value)
            }}>
              <option value="weighted">Reps and weight</option>
              <option value="reps">Reps only</option>
              <option value="time">Hold time (seconds)</option>
            </select>
          </label>
          <BulletListEditor title="HOW TO DO IT" values={instructions} onChange={setInstructions} placeholder="One step or instruction" />
          <BulletListEditor title="KEY TIPS" values={keyTips} onChange={setKeyTips} placeholder="One form cue or safety note" />
          <BulletListEditor title="WHAT TO AVOID" values={avoid} onChange={setAvoid} placeholder="One mistake or movement to avoid" />
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button modal-submit" type="submit" disabled={saving}>
            <Icon name={exercise ? 'check' : 'plus'} size={17} /> {saving ? 'Saving…' : exercise ? 'Save changes' : 'Add to my library'}
          </button>
        </form>
      </section>
    </div>
  )
}


import { useState } from 'react'
import type { DraftSet, WorkoutSession, WorkoutSet } from '../../types'
import { Icon } from '../atoms/Icon'
import { PageHeading } from '../molecules/PageHeading'
import { formatWorkoutDuration, formatWorkoutTime } from '../../utils/date'

interface WorkoutSessionDetailPageProps {
  session: WorkoutSession
  saving: boolean
  onBack: () => void
  onCopy: () => void
  onOpenCurrent: () => void
  onUpdateEntry: (entryId: string, sets: WorkoutSet[]) => void
}

function draftSet(set: WorkoutSet): DraftSet {
  return {
    reps: set.reps === null ? '' : String(set.reps),
    weight: set.weight === null ? '' : String(set.weight),
    timeSeconds: set.timeSeconds === null ? '' : String(set.timeSeconds),
  }
}

function parseSets(sets: DraftSet[], trackingType: WorkoutSession['entries'][number]['trackingType']): WorkoutSet[] | null {
  if (!sets.length) return null
  const parsed = sets.map((set): WorkoutSet | null => {
    if (trackingType === 'weighted') {
      const reps = Number(set.reps)
      const weight = Number(set.weight)
      return set.reps.trim() && set.weight.trim() && Number.isInteger(reps) && reps > 0 && Number.isFinite(weight) && weight >= 0
        ? { reps, weight, timeSeconds: null }
        : null
    }
    if (trackingType === 'reps') {
      const reps = Number(set.reps)
      return set.reps.trim() && Number.isInteger(reps) && reps > 0
        ? { reps, weight: null, timeSeconds: null }
        : null
    }
    const timeSeconds = Number(set.timeSeconds)
    return set.timeSeconds.trim() && Number.isInteger(timeSeconds) && timeSeconds > 0
      ? { reps: null, weight: null, timeSeconds }
      : null
  })
  return parsed.some((set) => set === null) ? null : parsed.filter((set): set is WorkoutSet => set !== null)
}

export function WorkoutSessionDetailPage({
  session,
  saving,
  onBack,
  onCopy,
  onOpenCurrent,
  onUpdateEntry,
}: WorkoutSessionDetailPageProps) {
  const [edits, setEdits] = useState(() => session.entries.map((entry) => entry.sets.map(draftSet)))

  return (
    <section className="page-section">
      <PageHeading
        eyebrow={session.isActive ? 'CURRENT SESSION' : 'WORKOUT HISTORY'}
        title={session.description || 'Workout session'}
        description={`${new Date(`${session.date}T12:00:00`).toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })} · ${formatWorkoutTime(session.startTime)} · ${session.isActive ? 'In progress' : formatWorkoutDuration(session.startTime, session.endTime)}`}
        action={<button className="secondary-button" type="button" onClick={session.isActive ? onOpenCurrent : onCopy}><Icon name={session.isActive ? 'arrow' : 'copy'} size={16} /> {session.isActive ? 'Current workout' : 'Copy session'}</button>}
      />
      <button type="button" className="text-button session-back-button" onClick={onBack}><Icon name="arrow" size={15} /> Back to history</button>
      {session.entries.length ? (
        <div className="session-detail-list">
          {session.entries.map((entry, entryIndex) => {
            const entrySets = edits[entryIndex] || []
            return (
              <section className="workout-entry-card" key={entry.entryId || `${entry.exerciseId}-${entryIndex}`}>
                <div className="workout-entry-heading">
                  <div><span className="field-label">EXERCISE {String(entryIndex + 1).padStart(2, '0')}</span><h2 className="session-exercise-title">{entry.exerciseName}</h2></div>
                  <span className="session-set-count">{entrySets.length} {entrySets.length === 1 ? 'set' : 'sets'}</span>
                </div>
                <div className={`session-set-column-heading ${entry.trackingType === 'weighted' ? 'weighted' : ''}`}>
                  <span>SETS</span><span>{entry.trackingType === 'time' ? 'TIME (SECONDS)' : 'REPS'}</span>
                  {entry.trackingType === 'weighted' && <span>WEIGHT (KG)</span>}
                  <span />
                </div>
                <div className="session-set-list">
                  {entrySets.map((set, setIndex) => (
                    <div className={`set-row session-edit-set-row ${entry.trackingType === 'weighted' ? '' : 'single-measurement-row'}`} key={setIndex}>
                      <span className="set-number">{String(setIndex + 1).padStart(2, '0')}</span>
                      {entry.trackingType !== 'time' && <input type="number" min="1" step="1" aria-label={`${entry.exerciseName} set ${setIndex + 1} reps`} value={set.reps} onChange={(event) => setEdits((current) => current.map((sets, index) => index === entryIndex ? sets.map((item, row) => row === setIndex ? { ...item, reps: event.target.value } : item) : sets))} />}
                      {entry.trackingType === 'weighted' && <input type="number" min="0" step="0.5" aria-label={`${entry.exerciseName} set ${setIndex + 1} weight in kilograms`} value={set.weight} onChange={(event) => setEdits((current) => current.map((sets, index) => index === entryIndex ? sets.map((item, row) => row === setIndex ? { ...item, weight: event.target.value } : item) : sets))} />}
                      {entry.trackingType === 'time' && <input type="number" min="1" step="1" aria-label={`${entry.exerciseName} set ${setIndex + 1} seconds`} value={set.timeSeconds} onChange={(event) => setEdits((current) => current.map((sets, index) => index === entryIndex ? sets.map((item, row) => row === setIndex ? { ...item, timeSeconds: event.target.value } : item) : sets))} />}
                      <button type="button" className="remove-set" aria-label={`Remove ${entry.exerciseName} set ${setIndex + 1}`} disabled={entrySets.length <= 1} onClick={() => setEdits((current) => current.map((sets, index) => index === entryIndex ? sets.filter((_, row) => row !== setIndex) : sets))}><Icon name="trash" size={17} /></button>
                    </div>
                  ))}
                </div>
                <button type="button" className="add-set-button" onClick={() => setEdits((current) => current.map((sets, index) => index === entryIndex ? [...sets, { reps: '', weight: '', timeSeconds: '' }] : sets))}><Icon name="plus" size={16} /> Add set</button>
                <div className="session-entry-actions">
                  <button type="button" className="secondary-button" disabled={saving || !entry.entryId || !parseSets(entrySets, entry.trackingType)} onClick={() => {
                    const parsed = parseSets(entrySets, entry.trackingType)
                    if (entry.entryId && parsed) onUpdateEntry(entry.entryId, parsed)
                  }}><Icon name="check" size={15} /> {saving ? 'Saving...' : 'Save sets'}</button>
                </div>
              </section>
            )
          })}
        </div>
      ) : (
        <div className="workout-form session-empty-detail"><p>This session has no exercises yet.</p>{session.isActive && <button className="primary-button" type="button" onClick={onOpenCurrent}>Add an exercise</button>}</div>
      )}
    </section>
  )
}

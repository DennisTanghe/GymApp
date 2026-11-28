import { useRef } from 'react'
import { Icon } from '../atoms/Icon'
import type { ExerciseImageField } from '../../types'

interface ExerciseImageUploadProps {
  image: string
  label: string
  description: string
  field: ExerciseImageField
  muscles?: string[]
  onChange: (field: ExerciseImageField, file: File | undefined) => void
}

export function ExerciseImageUpload({
  image,
  label,
  description,
  field,
  muscles = [],
  onChange,
}: ExerciseImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const isMuscleDiagram = field === 'muscleImage'

  return (
    <article className="exercise-image-card">
      <div className="exercise-image-heading">{label.toUpperCase()}</div>
      <div className={`exercise-image-upload ${isMuscleDiagram ? 'muscle-diagram' : ''}`}>
        {image ? (
          <img
            src={image}
            alt={`${label}${isMuscleDiagram && muscles.length ? ` for ${muscles.join(', ')}` : ''}`}
          />
        ) : (
          <div className="exercise-image-empty">
            <Icon name={isMuscleDiagram ? 'body' : 'photo'} size={32} />
            <strong>No {label.toLowerCase()} uploaded</strong>
            <span>{description}</span>
          </div>
        )}
        <button
          className="photo-edit"
          type="button"
          onClick={() => inputRef.current?.click()}
          aria-label={`${image ? 'Replace' : 'Upload'} ${label.toLowerCase()}`}
        >
          <Icon name={image ? 'edit' : 'plus'} size={16} />
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(event) => {
            onChange(field, event.target.files?.[0])
            event.target.value = ''
          }}
        />
      </div>
    </article>
  )
}

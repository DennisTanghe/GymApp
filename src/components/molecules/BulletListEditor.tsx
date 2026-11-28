import type { Dispatch, SetStateAction } from 'react'
import { Icon } from '../atoms/Icon'

interface BulletListEditorProps {
  title: string
  values: string[]
  onChange: Dispatch<SetStateAction<string[]>>
  placeholder: string
}

export function BulletListEditor({ title, values, onChange, placeholder }: BulletListEditorProps) {
  function updateBullet(index: number, value: string) {
    onChange((current) => current.map((bullet, bulletIndex) => bulletIndex === index ? value : bullet))
  }

  return (
    <div className="bullet-editor">
      <span className="field-label">{title}</span>
      {values.map((bullet, index) => (
        <div className="bullet-input-row" key={index}>
          <span className="bullet-input-dot" aria-hidden="true">•</span>
          <input
            aria-label={`${title} bullet ${index + 1}`}
            required
            maxLength={240}
            value={bullet}
            placeholder={placeholder}
            onChange={(event) => updateBullet(index, event.target.value)}
          />
          <button
            type="button"
            className="remove-set"
            aria-label={`Remove ${title.toLowerCase()} bullet ${index + 1}`}
            disabled={values.length === 1}
            onClick={() => onChange((current) => current.filter((_, bulletIndex) => bulletIndex !== index))}
          >
            <Icon name="trash" size={16} />
          </button>
        </div>
      ))}
      <button type="button" className="add-bullet-button" onClick={() => onChange((current) => [...current, ''])}>
        <Icon name="plus" size={15} /> Add bullet
      </button>
    </div>
  )
}

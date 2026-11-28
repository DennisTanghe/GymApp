import { useRef, type ChangeEvent } from 'react'
import { Icon } from '../atoms/Icon'

interface BackupModalProps {
  onClose: () => void
  onExport: () => void
  onImport: (file: File | undefined) => void
}

export function BackupModal({ onClose, onExport, onImport }: BackupModalProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  function handleImport(event: ChangeEvent<HTMLInputElement>) {
    onImport(event.target.files?.[0])
    event.target.value = ''
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="form-modal backup-modal" role="dialog" aria-modal="true" aria-labelledby="backup-title">
        <button className="modal-close" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
        <p className="eyebrow"><span className="eyebrow-line" /> YOUR DATA, YOUR DEVICES</p>
        <h2 id="backup-title">Backup & sync<span className="title-period">.</span></h2>
        <p className="modal-intro">Gymbook saves everything in this browser on this device. Move your library and workout history between devices with a backup file.</p>
        <div className="backup-actions">
          <button className="backup-action" onClick={onExport}>
            <span className="backup-action-icon"><Icon name="download" /></span>
            <span><strong>Export a backup</strong><small>Download your exercises, photos, and workout history as a JSON file.</small></span>
            <Icon name="arrow" size={18} />
          </button>
          <button className="backup-action" onClick={() => inputRef.current?.click()}>
            <span className="backup-action-icon"><Icon name="upload" /></span>
            <span><strong>Import a backup</strong><small>Restore a Gymbook backup. This replaces the data on this device.</small></span>
            <Icon name="arrow" size={18} />
          </button>
          <input ref={inputRef} hidden type="file" accept=".json,application/json" onChange={handleImport} />
        </div>
        <div className="privacy-box"><span className="privacy-dot" /><span>No account. No server. Your data never leaves your device unless you export it.</span></div>
      </section>
    </div>
  )
}

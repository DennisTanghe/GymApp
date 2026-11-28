import { Icon } from '../atoms/Icon'

interface ToastProps {
  message: string
  onDismiss: () => void
}

export function Toast({ message, onDismiss }: ToastProps) {
  const isError = /full|valid|could not|error/i.test(message)
  return (
    <div className="toast" role="status">
      <span className="toast-check"><Icon name={isError ? 'close' : 'check'} size={15} /></span>
      {message}
      <button onClick={onDismiss} aria-label="Dismiss notification"><Icon name="close" size={15} /></button>
    </div>
  )
}

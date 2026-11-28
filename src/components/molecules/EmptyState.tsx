import type { ReactNode } from 'react'
import { Icon, type IconName } from '../atoms/Icon'

interface EmptyStateProps {
  title: string
  description: string
  icon?: IconName
  action?: ReactNode
}

export function EmptyState({ title, description, icon, action }: EmptyStateProps) {
  return (
    <div className="empty-state">
      {icon && <span className="empty-icon"><Icon name={icon} size={23} /></span>}
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  )
}

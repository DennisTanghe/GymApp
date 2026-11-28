import { Icon, type IconName } from '../atoms/Icon'

interface StatCardProps {
  icon?: IconName
  label: string
  value: number
  suffix: string
  note: string
  tone?: 'mint' | 'peach' | 'lilac'
}

export function StatCard({ icon, label, value, suffix, note, tone = 'mint' }: StatCardProps) {
  return (
    <div className="stat-card">
      {icon && <span className={`stat-icon ${tone}`}><Icon name={icon} size={18} /></span>}
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}<span> {suffix}</span></div>
      <div className="stat-note">{note}</div>
    </div>
  )
}

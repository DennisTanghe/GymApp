import type { ReactNode } from 'react'
import type { PageId } from '../../types'
import { Icon } from '../atoms/Icon'

const navItems = [
  { id: 'home', label: 'Overview', icon: 'grid' },
  { id: 'library', label: 'Exercises', icon: 'dumbbell' },
  { id: 'workout', label: 'Log workout', icon: 'plus' },
  { id: 'history', label: 'History', icon: 'clock' },
] as const

interface AppShellProps {
  page: PageId
  children: ReactNode
  accountEmail: string
  onNavigate: (page: PageId) => void
  onOpenBackup: () => void
  onSignOut: () => void
}

export function AppShell({ page, children, accountEmail, onNavigate, onOpenBackup, onSignOut }: AppShellProps) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button className="brand" onClick={() => onNavigate('home')} aria-label="Gymbook overview">
          <span className="brand-mark"><Icon name="dumbbell" size={22} /></span>
          <span>gymbook<span className="brand-dot">.</span></span>
        </button>
        <div className="side-label">YOUR SPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {navItems.map((item) => (
            <button key={item.id} className={`nav-item ${page === item.id ? 'active' : ''}`} onClick={() => onNavigate(item.id)}>
              <Icon name={item.icon} size={19} /><span>{item.label}</span>{item.id === 'workout' && <span className="nav-plus">+</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="quote-card"><span className="quote-icon"><Icon name="spark" size={17} /></span><p>Small steps.<br />Strong habits.</p><span className="quote-caption">YOUR OWN PACE, EVERY DAY</span></div>
          <button className="nav-item settings-nav" onClick={onOpenBackup}><Icon name="download" size={19} /><span>Backup & sync</span></button>
          <div className="privacy-note"><span className="privacy-dot" /> Synced to your private account</div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="mobile-brand"><span className="brand-mark"><Icon name="dumbbell" size={19} /></span><b>gymbook<span className="brand-dot">.</span></b></div>
          <div className="topbar-date">{new Date().toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' })}</div>
          <div className="account-actions">
            <span className="account-email" title={accountEmail}>{accountEmail}</span>
            <button className="backup-top" onClick={onOpenBackup}><Icon name="download" size={17} /><span>Backup</span></button>
            <button className="signout-button" onClick={onSignOut}>Sign out</button>
          </div>
        </header>
        <div className="content">{children}</div>
        <footer className="footer-note"><span>Made for your progress.</span><span><span className="privacy-dot" /> Private by design · synced to your account</span></footer>
      </main>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        {navItems.map((item) => (
          <button key={item.id} className={page === item.id ? 'active' : ''} onClick={() => onNavigate(item.id)}>
            <Icon name={item.icon} size={20} /><span>{item.id === 'home' ? 'Home' : item.id === 'library' ? 'Exercises' : item.id === 'workout' ? 'Log' : 'History'}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}

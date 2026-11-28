import { useState, type FormEvent } from 'react'
import { Icon } from '../atoms/Icon'

interface AuthPageProps {
  configured: boolean
  initialError?: string
  onSignIn: (email: string, password: string) => Promise<void>
}

export function AuthPage({ configured, initialError = '', onSignIn }: AuthPageProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(initialError)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await onSignIn(email.trim(), password)
    } catch (signInError) {
      setError(signInError instanceof Error ? signInError.message : 'Could not sign in.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-brand"><span className="brand-mark"><Icon name="dumbbell" size={22} /></span><strong>gymbook<span className="brand-dot">.</span></strong></div>
        <p className="eyebrow"><span className="eyebrow-line" /> YOUR TRAINING JOURNAL</p>
        <h1>Welcome back.</h1>
        <p className="auth-copy">Sign in to access your exercise library and workout history.</p>
        {configured ? (
          <form className="auth-form" onSubmit={(event) => { void submit(event) }}>
            <label htmlFor="auth-email">EMAIL</label>
            <input id="auth-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
            <label htmlFor="auth-password">PASSWORD</label>
            <input id="auth-password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="primary-button auth-submit" type="submit" disabled={busy}>{busy ? 'Signing in...' : 'Sign in'}</button>
          </form>
        ) : (
          <div className="auth-config-error" role="alert">
            <strong>Supabase is not configured.</strong>
            <span>Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to your local <code>.env</code> file and your GitHub Actions secrets.</span>
          </div>
        )}
      </section>
    </main>
  )
}

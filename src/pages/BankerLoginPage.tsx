import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiLoginBanker, ApiError } from '../api/client'
import { getRoleFromToken } from '../auth/jwt'

export function BankerLoginPage() {
  const nav = useNavigate()
  const [username, setUsername] = useState('banker')
  const [password, setPassword] = useState('banker')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      const { accessToken } = await apiLoginBanker(username, password)
      if (getRoleFromToken(accessToken) !== 'BANKER') {
        setError('Unexpected token role.')
        return
      }
      localStorage.setItem('accessToken', accessToken)
      nav('/banker', { replace: true })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Login failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page auth-page">
      <Link className="back-link" to="/">
        ← Home
      </Link>
      <div className="auth-card">
        <h1>Banker sign-in</h1>
        <p className="muted">
          Mock defaults match the backend guide (<code>banker</code> /{' '}
          <code>banker</code>).
        </p>
        <form onSubmit={onSubmit} className="form">
          <label className="field">
            <span>Username</span>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
            />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </label>
          {error ? <p className="form-error">{error}</p> : null}
          <button type="submit" className="btn primary" disabled={busy}>
            {busy ? 'Signing in…' : 'Continue'}
          </button>
        </form>
      </div>
    </div>
  )
}

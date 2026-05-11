import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiLoginHouse, ApiError } from '../api/client'
import { getRoleFromToken } from '../auth/jwt'

export function HouseLoginPage() {
  const nav = useNavigate()
  const [houseId, setHouseId] = useState('1')
  const [password, setPassword] = useState('cherries')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      const id = Number.parseInt(houseId, 10)
      if (!Number.isFinite(id)) {
        setError('House id must be a number.')
        return
      }
      const { accessToken } = await apiLoginHouse(id, password)
      if (getRoleFromToken(accessToken) !== 'HOUSE_PORTAL') {
        setError('Unexpected token role.')
        return
      }
      localStorage.setItem('accessToken', accessToken)
      nav('/house', { replace: true })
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
        <h1>House portal</h1>
        <p className="muted">
          Try house <code>1</code> with <code>cherries</code> (mock seed from the
          banker guide).
        </p>
        <form onSubmit={onSubmit} className="form">
          <label className="field">
            <span>House id</span>
            <input
              inputMode="numeric"
              value={houseId}
              onChange={(e) => setHouseId(e.target.value)}
            />
          </label>
          <label className="field">
            <span>Portal password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </label>
          {error ? <p className="form-error">{error}</p> : null}
          <button type="submit" className="btn primary" disabled={busy}>
            {busy ? 'Signing in…' : 'Enter vault'}
          </button>
        </form>
      </div>
    </div>
  )
}

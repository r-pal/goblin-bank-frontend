import { Link, Navigate, Outlet } from 'react-router-dom'
import { getRoleFromToken } from '../../auth/jwt'

export function BankerLayout() {
  const token = localStorage.getItem('accessToken')
  if (!token || getRoleFromToken(token) !== 'BANKER') {
    return <Navigate to="/login/banker" replace />
  }

  function signOut() {
    localStorage.removeItem('accessToken')
    window.location.href = '/login/banker'
  }

  return (
    <div className="page app-shell banker-shell">
      <aside className="side-nav">
        <div className="brand">
          <span className="eyebrow">Goblin Bank</span>
          <strong>Banker</strong>
        </div>
        <nav>
          <Link to="/banker">Control room</Link>
          <Link to="/banker/pawn-shop">Pawn shop</Link>
          <Link to="/tv" target="_blank" rel="noreferrer">
            TV board
          </Link>
        </nav>
        <button type="button" className="btn ghost" onClick={signOut}>
          Sign out
        </button>
      </aside>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  )
}

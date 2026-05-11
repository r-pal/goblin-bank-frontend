import { Link, Navigate, Outlet } from 'react-router-dom'
import { getHouseIdFromToken, getRoleFromToken } from '../../auth/jwt'

export function HouseLayout() {
  const token = localStorage.getItem('accessToken')
  if (!token || getRoleFromToken(token) !== 'HOUSE_PORTAL') {
    return <Navigate to="/login/house" replace />
  }

  const houseId = getHouseIdFromToken(token)

  function signOut() {
    localStorage.removeItem('accessToken')
    window.location.href = '/login/house'
  }

  return (
    <div className="page app-shell house-shell">
      <aside className="side-nav">
        <div className="brand">
          <span className="eyebrow">House vault</span>
          <strong>{houseId != null ? `#${houseId}` : 'Portal'}</strong>
        </div>
        <nav>
          <Link to="/house">Overview</Link>
          <Link to="/house/trade">Trade</Link>
          <Link to="/house/positions">Positions</Link>
        </nav>
        <button type="button" className="btn ghost" onClick={signOut}>
          Leave portal
        </button>
      </aside>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  )
}

import { Link } from 'react-router-dom'

export function HomePage() {
  return (
    <div className="page home-page">
      <header className="page-header">
        <p className="eyebrow">Goblin Bank</p>
        <h1>Market hall</h1>
        <p className="lede">
          Choose a portal. Development uses mock API handlers (MSW) unless{' '}
          <code className="inline-code">VITE_USE_MOCKS=false</code>.
        </p>
      </header>
      <div className="card-grid">
        <Link className="tile" to="/login/banker">
          <h2>Banker</h2>
          <p>Game clock, vaults, pawn shop item stocks.</p>
          <span className="tile-cta">Open banker console →</span>
        </Link>
        <Link className="tile" to="/login/house">
          <h2>House investor</h2>
          <p>Portal login, trade positions, vault snapshot.</p>
          <span className="tile-cta">House login →</span>
        </Link>
        <Link className="tile tile-accent" to="/tv">
          <h2>TV board</h2>
          <p>Public scoreboard: charts, ticker, countdown, QR to house login.</p>
          <span className="tile-cta">Open display →</span>
        </Link>
      </div>
    </div>
  )
}

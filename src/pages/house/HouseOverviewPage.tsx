import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiGetHouseAccount, ApiError } from '../../api/client'
import type { PublicAccount } from '../../api/types'

export function HouseOverviewPage() {
  const [account, setAccount] = useState<PublicAccount | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const a = await apiGetHouseAccount()
        if (!cancelled) setAccount(a)
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Failed to load account')
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  if (error) {
    return <p className="banner error">{error}</p>
  }

  if (!account) {
    return <p className="muted">Loading vault…</p>
  }

  return (
    <div className="stack">
      <header className="stack-header">
        <div>
          <h1>{account.houseName}</h1>
          <p className="muted">Same fields as the public investor API, scoped to you.</p>
        </div>
        <Link className="btn secondary" to="/house/trade">
          Open market
        </Link>
      </header>

      <section className="panel metrics">
        <div>
          <p className="stat-label">Vault cash</p>
          <p className="stat-value">₲{account.balance}</p>
        </div>
        <div>
          <p className="stat-label">Share price</p>
          <p className="stat-value">₲{account.sharePrice}</p>
        </div>
        <div>
          <p className="stat-label">Holdings value</p>
          <p className="stat-value">₲{account.holdingsValue}</p>
        </div>
        <div>
          <p className="stat-label">Effective hourly rate</p>
          <p className="stat-value">{account.effectiveRatePerHour}</p>
          <p className="muted small">
            House adjustment {account.accountRateAdjustmentPerHour} per hour
          </p>
        </div>
      </section>
    </div>
  )
}

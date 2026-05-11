import { useEffect, useState } from 'react'
import { apiGetHouseInvestments, apiHouseSell, ApiError } from '../../api/client'
import type { PositionResponse } from '../../api/types'

export function HousePositionsPage() {
  const [open, setOpen] = useState<PositionResponse[]>([])
  const [closed, setClosed] = useState<PositionResponse[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)

  async function refresh() {
    try {
      const [o, c] = await Promise.all([
        apiGetHouseInvestments('OPEN'),
        apiGetHouseInvestments('CLOSED'),
      ])
      setOpen(o)
      setClosed(c)
      setError(null)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load positions')
    }
  }

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [o, c] = await Promise.all([
          apiGetHouseInvestments('OPEN'),
          apiGetHouseInvestments('CLOSED'),
        ])
        if (cancelled) return
        setOpen(o)
        setClosed(c)
        setError(null)
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError ? err.message : 'Failed to load positions',
          )
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  async function sell(id: number) {
    setBusyId(id)
    setError(null)
    try {
      await apiHouseSell(id)
      await refresh()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Sell failed')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="stack">
      <header className="stack-header">
        <div>
          <h1>Ledger</h1>
          <p className="muted">Open lots can be closed at the live mark.</p>
        </div>
        <button type="button" className="btn secondary" onClick={() => void refresh()}>
          Refresh
        </button>
      </header>

      {error ? <p className="banner error">{error}</p> : null}

      <section className="panel">
        <h2>Open</h2>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Id</th>
                <th>Instrument</th>
                <th>Principal</th>
                <th>Bought</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {open.map((p) => (
                <tr key={p.id}>
                  <td>{p.id}</td>
                  <td>
                    {p.stockDisplayName}{' '}
                    <span className="pill">{p.stockType}</span>
                  </td>
                  <td>₲{p.principalAmount.toFixed(2)}</td>
                  <td>{new Date(p.boughtAt).toLocaleString()}</td>
                  <td>
                    <button
                      type="button"
                      className="btn tiny secondary"
                      onClick={() => void sell(p.id)}
                      disabled={busyId === p.id}
                    >
                      Sell
                    </button>
                  </td>
                </tr>
              ))}
              {open.length === 0 ? (
                <tr>
                  <td colSpan={5} className="muted">
                    No open positions.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h2>Closed</h2>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Id</th>
                <th>Instrument</th>
                <th>Principal</th>
                <th>Payout</th>
                <th>Sold</th>
              </tr>
            </thead>
            <tbody>
              {closed.map((p) => (
                <tr key={p.id}>
                  <td>{p.id}</td>
                  <td>{p.stockDisplayName}</td>
                  <td>₲{p.principalAmount.toFixed(2)}</td>
                  <td>
                    {p.payoutAmount != null
                      ? `₲${p.payoutAmount.toFixed(2)}`
                      : '—'}
                  </td>
                  <td>
                    {p.soldAt ? new Date(p.soldAt).toLocaleString() : '—'}
                  </td>
                </tr>
              ))}
              {closed.length === 0 ? (
                <tr>
                  <td colSpan={5} className="muted">
                    No history yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

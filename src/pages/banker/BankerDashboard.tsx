import { useEffect, useState, type FormEvent } from 'react'
import {
  apiBankerDeposit,
  apiBankerGameConfig,
  apiBankerGameStart,
  apiBankerGameStatus,
  apiBankerWithdraw,
  apiGetPublicAccounts,
  ApiError,
} from '../../api/client'
import type { GameStatusResponse, PublicAccount } from '../../api/types'

export function BankerDashboard() {
  const [status, setStatus] = useState<GameStatusResponse | null>(null)
  const [accounts, setAccounts] = useState<PublicAccount[]>([])
  const [durationInput, setDurationInput] = useState('120')
  const [amounts, setAmounts] = useState<Record<number, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function refresh() {
    try {
      const [st, pub] = await Promise.all([
        apiBankerGameStatus(),
        apiGetPublicAccounts(),
      ])
      setStatus(st)
      setAccounts(pub.accounts)
      setDurationInput(String(st.gameDurationMinutes))
      setError(null)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load')
    }
  }

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [st, pub] = await Promise.all([
          apiBankerGameStatus(),
          apiGetPublicAccounts(),
        ])
        if (cancelled) return
        setStatus(st)
        setAccounts(pub.accounts)
        setDurationInput(String(st.gameDurationMinutes))
        setError(null)
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Failed to load')
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  async function onStart() {
    setBusy(true)
    setError(null)
    setInfo(null)
    try {
      await apiBankerGameStart()
      setInfo('Game started (idempotent on the server).')
      await refresh()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Start failed')
    } finally {
      setBusy(false)
    }
  }

  async function onSaveDuration(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setInfo(null)
    try {
      const mins = Number.parseInt(durationInput, 10)
      await apiBankerGameConfig(mins)
      setInfo('Duration updated.')
      await refresh()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Save failed')
    } finally {
      setBusy(false)
    }
  }

  function setAmount(id: number, v: string) {
    setAmounts((m) => ({ ...m, [id]: v }))
  }

  async function deposit(id: number) {
    const raw = amounts[id] ?? '0'
    setBusy(true)
    setError(null)
    try {
      await apiBankerDeposit(id, raw)
      setInfo(`Deposited ₲${raw} to house #${id}`)
      await refresh()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Deposit failed')
    } finally {
      setBusy(false)
    }
  }

  async function withdraw(id: number) {
    const raw = amounts[id] ?? '0'
    setBusy(true)
    setError(null)
    try {
      await apiBankerWithdraw(id, raw)
      setInfo(`Withdrew ₲${raw} from house #${id}`)
      await refresh()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Withdraw failed')
    } finally {
      setBusy(false)
    }
  }

  const started = Boolean(status?.gameStartAt)

  return (
    <div className="stack">
      <header className="stack-header">
        <div>
          <h1>Control room</h1>
          <p className="muted">
            Wireframe for banker flows: clock, vault movements, live balances.
          </p>
        </div>
        <button type="button" className="btn secondary" onClick={() => void refresh()}>
          Refresh
        </button>
      </header>

      {error ? <p className="banner error">{error}</p> : null}
      {info ? <p className="banner success">{info}</p> : null}

      <section className="panel">
        <h2>Game clock</h2>
        <div className="game-grid">
          <div>
            <p className="stat-label">Status</p>
            <p className="stat-value">{started ? 'Live' : 'Not started'}</p>
            <p className="muted small">
              {status?.gameStartAt
                ? `Started ${new Date(status.gameStartAt).toLocaleString()}`
                : 'Waiting for banker start'}
            </p>
          </div>
          <div>
            <p className="stat-label">Duration (minutes)</p>
            <form className="inline-form" onSubmit={onSaveDuration}>
              <input
                value={durationInput}
                onChange={(e) => setDurationInput(e.target.value)}
                disabled={started || busy}
              />
              <button
                type="submit"
                className="btn secondary"
                disabled={started || busy}
              >
                Save
              </button>
            </form>
            {started ? (
              <p className="muted small">Duration locks after start (409).</p>
            ) : null}
          </div>
          <div className="actions">
            <button
              type="button"
              className="btn primary"
              onClick={() => void onStart()}
              disabled={busy}
            >
              Start game
            </button>
          </div>
        </div>
      </section>

      <section className="panel">
        <h2>Houses</h2>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Id</th>
                <th>Name</th>
                <th>Balance</th>
                <th>Share</th>
                <th>Holdings</th>
                <th>Vault ops</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((a) => (
                <tr key={a.id}>
                  <td>{a.id}</td>
                  <td>{a.houseName}</td>
                  <td>₲{a.balance}</td>
                  <td>₲{a.sharePrice}</td>
                  <td>₲{a.holdingsValue}</td>
                  <td>
                    <div className="vault-ops">
                      <input
                        placeholder="Amount"
                        value={amounts[a.id] ?? ''}
                        onChange={(e) => setAmount(a.id, e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn tiny secondary"
                        onClick={() => void deposit(a.id)}
                        disabled={busy}
                      >
                        Deposit
                      </button>
                      <button
                        type="button"
                        className="btn tiny ghost"
                        onClick={() => void withdraw(a.id)}
                        disabled={busy}
                      >
                        Withdraw
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

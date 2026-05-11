import { useEffect, useState, type FormEvent } from 'react'
import {
  apiBankerCreateItemStock,
  apiBankerPawnStocks,
  apiBankerRepriceStock,
  ApiError,
} from '../../api/client'
import type { PublicStock } from '../../api/types'

export function PawnShopPage() {
  const [stocks, setStocks] = useState<PublicStock[]>([])
  const [name, setName] = useState('Glowfruit')
  const [price, setPrice] = useState('2.500000')
  const [reprice, setReprice] = useState<Record<number, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function refresh() {
    try {
      const list = await apiBankerPawnStocks()
      setStocks(list)
      setError(null)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load stocks')
    }
  }

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const list = await apiBankerPawnStocks()
        if (cancelled) return
        setStocks(list)
        setError(null)
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError ? err.message : 'Failed to load stocks',
          )
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  async function onCreate(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await apiBankerCreateItemStock(name, price)
      setName('Glowfruit')
      setPrice('2.500000')
      await refresh()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Create failed')
    } finally {
      setBusy(false)
    }
  }

  async function onReprice(id: number) {
    const raw = reprice[id]
    if (!raw) return
    setBusy(true)
    setError(null)
    try {
      await apiBankerRepriceStock(id, raw)
      await refresh()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Reprice failed')
    } finally {
      setBusy(false)
    }
  }

  const items = stocks.filter((s) => s.stockType === 'ITEM')

  return (
    <div className="stack">
      <header className="stack-header">
        <div>
          <h1>Pawn shop</h1>
          <p className="muted">
            Item stocks use banker-controlled prices; house stocks remain formula
            driven.
          </p>
        </div>
        <button type="button" className="btn secondary" onClick={() => void refresh()}>
          Refresh
        </button>
      </header>

      {error ? <p className="banner error">{error}</p> : null}

      <section className="panel">
        <h2>Create item stock</h2>
        <form className="form row-form" onSubmit={onCreate}>
          <label className="field">
            <span>Display name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="field">
            <span>Opening price</span>
            <input value={price} onChange={(e) => setPrice(e.target.value)} />
          </label>
          <button className="btn primary" type="submit" disabled={busy}>
            Mint listing
          </button>
        </form>
      </section>

      <section className="panel">
        <h2>Item listings</h2>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Id</th>
                <th>Name</th>
                <th>Price</th>
                <th>Reprice</th>
              </tr>
            </thead>
            <tbody>
              {items.map((s) => (
                <tr key={s.id}>
                  <td>{s.id}</td>
                  <td>{s.displayName}</td>
                  <td>₲{s.currentPrice}</td>
                  <td>
                    <div className="vault-ops">
                      <input
                        placeholder="New price"
                        value={reprice[s.id] ?? ''}
                        onChange={(e) =>
                          setReprice((m) => ({ ...m, [s.id]: e.target.value }))
                        }
                      />
                      <button
                        type="button"
                        className="btn tiny secondary"
                        onClick={() => void onReprice(s.id)}
                        disabled={busy}
                      >
                        Apply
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

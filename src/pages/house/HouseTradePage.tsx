import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { apiGetHouseStocks, apiHouseBuy, ApiError } from '../../api/client'
import type { PublicStock } from '../../api/types'
import { getHouseIdFromToken } from '../../auth/jwt'

export function HouseTradePage() {
  const houseId = getHouseIdFromToken(localStorage.getItem('accessToken'))
  const [stocks, setStocks] = useState<PublicStock[]>([])
  const [stockId, setStockId] = useState<number | ''>('')
  const [amount, setAmount] = useState('50.00')
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const tradable = useMemo(() => {
    if (houseId == null) return stocks
    return stocks.filter(
      (s) => !(s.stockType === 'HOUSE' && s.houseAccountId === houseId),
    )
  }, [stocks, houseId])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const list = await apiGetHouseStocks()
        if (!cancelled) {
          setStocks(list)
          const first = list.find(
            (s) =>
              houseId == null ||
              !(s.stockType === 'HOUSE' && s.houseAccountId === houseId),
          )
          if (first) setStockId(first.id)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Failed to load market')
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [houseId])

  async function onBuy(e: FormEvent) {
    e.preventDefault()
    if (stockId === '') return
    setBusy(true)
    setError(null)
    setInfo(null)
    try {
      const pos = await apiHouseBuy(stockId, amount)
      setInfo(
        `Opened ${pos.stockDisplayName} for ₲${pos.principalAmount.toFixed(2)}`,
      )
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Order failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="stack">
      <header className="stack-header">
        <div>
          <h1>Trade desk</h1>
          <p className="muted">
            Buys use <code>POST /api/house/investments/buy</code> with{' '}
            <code>stockId</code> (house shares or item stocks).
          </p>
        </div>
      </header>

      {error ? <p className="banner error">{error}</p> : null}
      {info ? <p className="banner success">{info}</p> : null}

      <section className="panel">
        <form className="form" onSubmit={onBuy}>
          <label className="field">
            <span>Stock</span>
            <select
              value={stockId === '' ? '' : String(stockId)}
              onChange={(e) =>
                setStockId(
                  e.target.value === '' ? '' : Number.parseInt(e.target.value, 10),
                )
              }
            >
              {tradable.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.displayName} ({s.stockType}) — ₲{s.currentPrice}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Amount (₲)</span>
            <input value={amount} onChange={(e) => setAmount(e.target.value)} />
          </label>
          <button className="btn primary" type="submit" disabled={busy || stockId === ''}>
            {busy ? 'Routing…' : 'Buy'}
          </button>
        </form>
      </section>
    </div>
  )
}

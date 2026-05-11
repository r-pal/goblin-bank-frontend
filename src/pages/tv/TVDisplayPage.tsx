import { QRCodeSVG } from 'qrcode.react'
import { useEffect, useMemo, useState } from 'react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  apiGetHistory,
  apiGetPublicAccounts,
  apiGetPublicStocks,
  apiGetTicker,
} from '../../api/client'
import type { PublicAccount, PublicStock } from '../../api/types'
import { getHouseLoginUrl, isLikelyUnreachableOnPhone } from '../../lib/houseLoginUrl'

type ChartMode = 'prices' | 'wealth'

type Snapshot = {
  minute: number
  prices: Record<string, number>
  wealth: Record<string, number>
}

const PALETTE = [
  '#f2c14e',
  '#7fdc8a',
  '#6ec8ff',
  '#c99cff',
  '#ff8f7a',
  '#5fe6d6',
  '#ffb3d0',
  '#b8f36e',
]

/** Public data poll: ticker, accounts, stocks, history (aligned with TV-friendly cadence). */
const TV_POLL_MS = 60_000

function formatClock(minutes: number) {
  const m = Math.max(0, minutes)
  const totalSec = Math.round(m * 60)
  const h = Math.floor(totalSec / 3600)
  const mm = Math.floor((totalSec % 3600) / 60)
  const ss = totalSec % 60
  if (h > 0) return `${h}h ${String(mm).padStart(2, '0')}m`
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`
}

export function TVDisplayPage() {
  const [clockMs, setClockMs] = useState(0)
  const [chartMode, setChartMode] = useState<ChartMode>('prices')
  const [snapshots, setSnapshots] = useState<Snapshot[]>([])
  const [stocks, setStocks] = useState<PublicStock[]>([])
  const [accounts, setAccounts] = useState<PublicAccount[]>([])
  const [ticker, setTicker] = useState('')
  const [remainingSync, setRemainingSync] = useState({
    remaining: 0,
    fetchedAtMs: 0,
  })
  const [gameMeta, setGameMeta] = useState({
    total: 120,
    elapsed: 0,
  })
  const [lastFetchedAtMs, setLastFetchedAtMs] = useState<number | null>(null)

  const loginUrl = useMemo(() => getHouseLoginUrl(), [])
  const loginUrlBadForPhone = useMemo(
    () => isLikelyUnreachableOnPhone(loginUrl),
    [loginUrl],
  )

  useEffect(() => {
    document.body.classList.add('tv-mode')
    return () => document.body.classList.remove('tv-mode')
  }, [])

  useEffect(() => {
    const id = window.setInterval(() => {
      setClockMs(Date.now())
    }, 1000)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    let cancelled = false

    async function poll() {
      try {
        const [hist, st, acc, tickRes] = await Promise.all([
          apiGetHistory(),
          apiGetPublicStocks(),
          apiGetPublicAccounts(),
          apiGetTicker(),
        ])
        if (cancelled) return

        const now = Date.now()
        setLastFetchedAtMs(now)
        setTicker(tickRes.message)
        setStocks(st)
        setAccounts(acc.accounts)
        setRemainingSync({
          remaining: hist.gameMinutesRemaining,
          fetchedAtMs: now,
        })
        setGameMeta({
          total: hist.gameMinutesTotal,
          elapsed: hist.gameMinutesElapsed,
        })

        if (hist.gameMinutesElapsed <= 0) {
          setSnapshots([])
        } else {
          const minute = hist.gameMinutesElapsed
          const prices: Record<string, number> = {}
          for (const s of st) {
            prices[`s${s.id}`] = Number.parseFloat(s.currentPrice)
          }
          const wealth: Record<string, number> = {}
          for (const a of acc.accounts) {
            wealth[`h${a.id}`] =
              Number.parseFloat(a.balance) + Number.parseFloat(a.holdingsValue)
          }
          setSnapshots((prev) => [...prev, { minute, prices, wealth }].slice(-96))
        }
      } catch {
        /* keep last good frame */
      }
    }

    void poll()
    const id = window.setInterval(poll, TV_POLL_MS)
    return () => {
      cancelled = true
      window.clearInterval(id)
    }
  }, [])

  const displayRemaining =
    remainingSync.fetchedAtMs === 0 || clockMs === 0
      ? remainingSync.remaining
      : Math.max(
          0,
          remainingSync.remaining -
            (clockMs - remainingSync.fetchedAtMs) / 60_000,
        )

  const live = gameMeta.elapsed > 0

  useEffect(() => {
    if (!live) return
    const reset = window.setTimeout(() => {
      setChartMode('prices')
    }, 0)
    const id = window.setInterval(() => {
      setChartMode((m) => (m === 'prices' ? 'wealth' : 'prices'))
    }, 30_000)
    return () => {
      window.clearTimeout(reset)
      window.clearInterval(id)
    }
  }, [live])

  const { chartData, lineSpecs } = useMemo(() => {
    if (chartMode === 'prices') {
      const specs = stocks.map((s, i) => ({
        dataKey: `s${s.id}`,
        name: s.displayName,
        color: PALETTE[i % PALETTE.length],
      }))
      const rows = snapshots.map((snap) => {
        const row: Record<string, string | number> = {
          minute: Math.round(snap.minute * 10) / 10,
        }
        for (const s of specs) {
          const v = snap.prices[s.dataKey]
          if (typeof v === 'number' && Number.isFinite(v)) {
            row[s.dataKey] = v
          }
        }
        return row
      })
      return { chartData: rows, lineSpecs: specs }
    }

    const specs = accounts.map((a, i) => ({
      dataKey: `h${a.id}`,
      name: a.houseName,
      color: PALETTE[i % PALETTE.length],
    }))
    const rows = snapshots.map((snap) => {
      const row: Record<string, string | number> = {
        minute: Math.round(snap.minute * 10) / 10,
      }
      for (const s of specs) {
        const v = snap.wealth[s.dataKey]
        if (typeof v === 'number' && Number.isFinite(v)) {
          row[s.dataKey] = v
        }
      }
      return row
    })
    return { chartData: rows, lineSpecs: specs }
  }, [snapshots, chartMode, stocks, accounts])

  const chartTitle =
    chartMode === 'prices'
      ? 'All stock prices (₲)'
      : 'House wealth — cash + holdings (₲)'

  const lastUpdatedLabel =
    lastFetchedAtMs != null
      ? new Date(lastFetchedAtMs).toLocaleTimeString(undefined, {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      : '—'

  const houseStocks = stocks.filter((s) => s.stockType === 'HOUSE')
  const itemStocks = stocks.filter((s) => s.stockType === 'ITEM')

  return (
    <div className="tv-root">
      {!live ? (
          <section className="tv-standby" aria-label="Pre-game stand by">
            <div className="tv-standby-backdrop" aria-hidden="true" />
            <div className="tv-standby-content">
              <p className="tv-eyebrow">Goblin Bank</p>
              <h1 className="tv-standby-title">Stand by</h1>
              <p className="tv-standby-lede">
                The session has not started yet. Live charts will appear here
                when the banker starts the game clock.
              </p>
              <ul className="tv-standby-facts">
                <li>
                  <span className="tv-standby-fact-label">Scheduled run</span>
                  <span className="tv-standby-fact-value">
                    {Math.round(gameMeta.total)} min
                  </span>
                </li>
                <li>
                  <span className="tv-standby-fact-label">Session timer</span>
                  <span className="tv-standby-fact-value">
                    {formatClock(displayRemaining)}
                  </span>
                </li>
                <li>
                  <span className="tv-standby-fact-label">Last data refresh</span>
                  <span className="tv-standby-fact-value">{lastUpdatedLabel}</span>
                </li>
                <li>
                  <span className="tv-standby-fact-label">Refresh cadence</span>
                  <span className="tv-standby-fact-value">Every 1 min</span>
                </li>
              </ul>

              <div className="tv-standby-quotes">
                <div className="tv-standby-quotes-head">
                  <h2>Snapshot quotes</h2>
                  <p className="tv-standby-quotes-hint">
                    House shares and item stocks — same source as the live board,
                    updated on each refresh.
                  </p>
                </div>
                <div className="tv-standby-columns">
                  <div>
                    <h3>Houses</h3>
                    <ul className="tv-quote-list">
                      {houseStocks.map((s, i) => (
                        <li key={s.id}>
                          <span
                            className="tv-quote-dot"
                            style={{ background: PALETTE[i % PALETTE.length] }}
                          />
                          <span className="tv-quote-name">{s.displayName}</span>
                          <span className="tv-quote-price">
                            ₲{Number.parseFloat(s.currentPrice).toFixed(4)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3>Item stocks</h3>
                    <ul className="tv-quote-list">
                      {itemStocks.length ? (
                        itemStocks.map((s, i) => (
                          <li key={s.id}>
                            <span
                              className="tv-quote-dot"
                              style={{
                                background:
                                  PALETTE[
                                    (i + houseStocks.length) % PALETTE.length
                                  ],
                              }}
                            />
                            <span className="tv-quote-name">{s.displayName}</span>
                            <span className="tv-quote-price">
                              ₲{Number.parseFloat(s.currentPrice).toFixed(4)}
                            </span>
                          </li>
                        ))
                      ) : (
                        <li className="tv-quote-empty">No item listings yet.</li>
                      )}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </section>
      ) : (
        <>
          <div className="tv-header">
            <div>
              <p className="tv-eyebrow">Goblin Bank · Live board</p>
              <h1 className="tv-title">{chartTitle}</h1>
              <p className="tv-sub">
                Chart alternates every 30s. Public data refreshes every minute;
                last sync {lastUpdatedLabel}.
              </p>
            </div>
            <div className="tv-clock" title="Time remaining in session">
              <span className="tv-clock-label">Time left</span>
              <span className="tv-clock-value">
                {formatClock(displayRemaining)}
              </span>
              <span className="tv-clock-hint">
                of {Math.round(gameMeta.total)} min · in play
              </span>
            </div>
          </div>

          <div className="tv-chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={chartData}
                margin={{ top: 16, right: 24, left: 8, bottom: 8 }}
              >
                <CartesianGrid
                  stroke="rgba(255,255,255,0.08)"
                  strokeDasharray="4 6"
                />
                <XAxis
                  dataKey="minute"
                  stroke="#9fb8a8"
                  tick={{ fill: '#cfe3d8', fontSize: 12 }}
                  label={{
                    value: 'Game minutes',
                    position: 'insideBottomRight',
                    offset: -4,
                    fill: '#9fb8a8',
                  }}
                />
                <YAxis
                  stroke="#9fb8a8"
                  tick={{ fill: '#cfe3d8', fontSize: 12 }}
                  width={56}
                />
                <Tooltip
                  contentStyle={{
                    background: '#0f1c17',
                    border: '1px solid rgba(242, 193, 78, 0.35)',
                    borderRadius: 8,
                  }}
                  labelStyle={{ color: '#f4f7f5' }}
                />
                <Legend
                  wrapperStyle={{ color: '#dfece6', fontSize: 12 }}
                  iconType="circle"
                />
                {lineSpecs.map((s) => (
                  <Line
                    key={s.dataKey}
                    type="monotone"
                    dataKey={s.dataKey}
                    name={s.name}
                    stroke={s.color}
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}

      <div className="tv-footer">
        <div className="tv-qr">
          <div>
            <p className="tv-qr-label">Scan to open house login</p>
            <p className="tv-qr-url">{loginUrl}</p>
            {loginUrlBadForPhone ? (
              <p className="tv-qr-hint">
                This URL uses <code>localhost</code>, which points at the phone
                itself, not this computer. Set{' '}
                <code className="inline-code">VITE_PUBLIC_ORIGIN</code> (e.g.{' '}
                <code className="inline-code">http://192.168.x.x:5173</code>) or{' '}
                <code className="inline-code">VITE_LOGIN_URL</code> in{' '}
                <code className="inline-code">.env.local</code>, restart{' '}
                <code className="inline-code">npm run dev</code>, and expose the
                dev server (e.g. <code className="inline-code">npm run dev -- --host</code>
                ).
              </p>
            ) : null}
          </div>
          <div className="tv-qr-box">
            <QRCodeSVG
              value={loginUrl}
              size={144}
              level="M"
              marginSize={4}
              bgColor="#ffffff"
              fgColor="#000000"
              title="House login URL"
            />
          </div>
        </div>
        <div className="tv-ticker" aria-live="polite">
          <span className="tv-ticker-label">Ticker</span>
          <div className="tv-ticker-track">
            <span className="tv-ticker-text">{ticker}</span>
            <span className="tv-ticker-text" aria-hidden="true">
              {ticker}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

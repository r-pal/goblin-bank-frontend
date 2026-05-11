import type {
  HistoryPoint,
  HistoryResponse,
  HistorySeries,
  PositionResponse,
  PublicAccount,
  PublicAccountsResponse,
  PublicStock,
  StockType,
  TickerResponse,
} from '../api/types'

export type MockAccount = {
  id: number
  houseName: string
  balance: string
  portalPassword: string
  accountRateAdjustmentPerHour: string
  deleted: boolean
  holdingsValue: string
  momentum: string
}

export type MockItemStock = {
  id: number
  displayName: string
  currentPrice: string
}

export type MockPosition = {
  id: number
  buyerHouseId: number
  targetHouseId: number | null
  stockId: number
  stockType: StockType
  stockDisplayName: string
  principalAmount: number
  /** Share price at buy; mock-only (not in API DTO). */
  entryPrice: number
  status: 'OPEN' | 'CLOSED'
  boughtAt: string
  soldAt: string | null
  payoutAmount: number | null
}

export type MockState = {
  baseRatePerHour: string
  gameDurationMinutes: number
  gameStartAt: string | null
  snapshotIntervalMinutes: number
  accounts: MockAccount[]
  itemStocks: MockItemStock[]
  positions: MockPosition[]
  nextPositionId: number
  nextStockId: number
}

const K_INTEREST = 24
const H_HYPE = 0.5
const SHARES_OUTSTANDING = 1000

function effectiveRate(account: MockAccount, base: string): number {
  return parseFloat(base) + parseFloat(account.accountRateAdjustmentPerHour)
}

export function sharePriceFor(account: MockAccount, base: string): string {
  const W = parseFloat(account.balance)
  const H = parseFloat(account.holdingsValue)
  const R = effectiveRate(account, base)
  const m = parseFloat(account.momentum)
  const num = (W + H) * (1 + K_INTEREST * R) * (1 + H_HYPE * m)
  return (num / SHARES_OUTSTANDING).toFixed(6)
}

export function publicAccountDto(
  account: MockAccount,
  base: string,
): PublicAccount {
  const eff = effectiveRate(account, base)
  return {
    id: account.id,
    houseName: account.houseName,
    balance: account.balance,
    accountRateAdjustmentPerHour: account.accountRateAdjustmentPerHour,
    effectiveRatePerHour: eff.toFixed(8),
    sharePrice: sharePriceFor(account, base),
    holdingsValue: account.holdingsValue,
    momentum: account.momentum,
  }
}

function houseStockId(accountId: number): number {
  return 10 + accountId
}

export function getStocks(state: MockState): PublicStock[] {
  const stocks: PublicStock[] = []
  for (const a of state.accounts) {
    if (a.deleted) continue
    stocks.push({
      id: houseStockId(a.id),
      displayName: a.houseName,
      stockType: 'HOUSE',
      houseAccountId: a.id,
      currentPrice: sharePriceFor(a, state.baseRatePerHour),
      active: true,
    })
  }
  for (const s of state.itemStocks) {
    stocks.push({
      id: s.id,
      displayName: s.displayName,
      stockType: 'ITEM',
      houseAccountId: null,
      currentPrice: s.currentPrice,
      active: true,
    })
  }
  return stocks
}

export function gameElapsedMinutes(state: MockState): number {
  if (!state.gameStartAt) return 0
  return Math.max(
    0,
    (Date.now() - Date.parse(state.gameStartAt)) / 60_000,
  )
}

function buildSeriesPoint(
  account: MockAccount,
  base: string,
  minutes: number,
  drift: number,
): HistoryPoint {
  const W = parseFloat(account.balance) * (1 + drift)
  const H = parseFloat(account.holdingsValue)
  const adj: MockAccount = {
    ...account,
    balance: W.toFixed(2),
    holdingsValue: H.toFixed(2),
  }
  return {
    minutes: Math.round(minutes),
    balance: adj.balance,
    sharePrice: sharePriceFor(adj, base),
    effectiveRatePerHour: effectiveRate(adj, base).toFixed(8),
  }
}

export function buildHistory(state: MockState): HistoryResponse {
  const elapsed = Math.min(
    gameElapsedMinutes(state),
    state.gameDurationMinutes,
  )
  const total = state.gameDurationMinutes
  const remaining = Math.max(0, total - elapsed)
  const active = state.accounts.filter((a) => !a.deleted)
  const nPoints = Math.min(
    32,
    Math.max(
      2,
      Math.floor(elapsed / state.snapshotIntervalMinutes) +
        3 +
        (state.gameStartAt ? 0 : 0),
    ),
  )

  const series: HistorySeries[] = active.map((acc) => {
    const points: HistoryPoint[] = []
    for (let i = 0; i < nPoints; i++) {
      const t = nPoints === 1 ? 0 : (i / (nPoints - 1)) * elapsed
      const drift = 0.015 * Math.sin(i * 0.7 + acc.id * 0.3)
      points.push(
        buildSeriesPoint(acc, state.baseRatePerHour, t, drift),
      )
    }
    return {
      houseId: acc.id,
      houseName: acc.houseName,
      points,
    }
  })

  return {
    intervalMinutes: state.snapshotIntervalMinutes,
    gameMinutesTotal: total,
    gameMinutesElapsed: elapsed,
    gameMinutesRemaining: remaining,
    currencySymbol: '₲',
    series,
  }
}

export function buildTicker(state: MockState): TickerResponse {
  const stocks = getStocks(state)
  const parts = stocks.map((s) => {
    const p = parseFloat(s.currentPrice)
    const delta = ((Math.sin(Date.now() / 30_000 + s.id) + 1) * 1.5).toFixed(1)
    const dir = Number(delta) > 1.5 ? '▲' : Number(delta) < 0.8 ? '▼' : '−'
    return `${s.displayName} ₲${p.toFixed(2)} ${dir} ${delta}%`
  })
  return { message: parts.join(' | ') }
}

export function publicAccountsResponse(
  state: MockState,
): PublicAccountsResponse {
  return {
    baseRatePerHour: state.baseRatePerHour,
    accounts: state.accounts
      .filter((a) => !a.deleted)
      .map((a) => publicAccountDto(a, state.baseRatePerHour)),
  }
}

export function positionToDto(p: MockPosition): PositionResponse {
  return {
    id: p.id,
    buyerHouseId: p.buyerHouseId,
    targetHouseId: p.targetHouseId,
    stockId: p.stockId,
    stockType: p.stockType,
    stockDisplayName: p.stockDisplayName,
    principalAmount: p.principalAmount,
    status: p.status,
    boughtAt: p.boughtAt,
    soldAt: p.soldAt,
    payoutAmount: p.payoutAmount,
  }
}

function seedState(): MockState {
  return {
    baseRatePerHour: '0.05',
    gameDurationMinutes: 120,
    gameStartAt: null,
    snapshotIntervalMinutes: 20,
    accounts: [
      {
        id: 1,
        houseName: 'Laura',
        balance: '1000.00',
        portalPassword: 'cherries',
        accountRateAdjustmentPerHour: '0.00000000',
        deleted: false,
        holdingsValue: '0.00',
        momentum: '0.02',
      },
      {
        id: 2,
        houseName: 'Lizzie',
        balance: '1000.00',
        portalPassword: 'quinces',
        accountRateAdjustmentPerHour: '0.00000000',
        deleted: false,
        holdingsValue: '0.00',
        momentum: '-0.01',
      },
      {
        id: 3,
        houseName: 'Jeanie',
        balance: '950.00',
        portalPassword: 'mulberries',
        accountRateAdjustmentPerHour: '0.00500000',
        deleted: false,
        holdingsValue: '120.00',
        momentum: '0.04',
      },
      {
        id: 4,
        houseName: 'Golden Head',
        balance: '1100.00',
        portalPassword: 'peaches',
        accountRateAdjustmentPerHour: '0.00000000',
        deleted: false,
        holdingsValue: '0.00',
        momentum: '0.00',
      },
      {
        id: 5,
        houseName: 'Brookside',
        balance: '1025.50',
        portalPassword: 'figs',
        accountRateAdjustmentPerHour: '-0.00250000',
        deleted: false,
        holdingsValue: '45.00',
        momentum: '0.01',
      },
      {
        id: 6,
        houseName: 'Moonlight',
        balance: '980.00',
        portalPassword: 'pomegranates',
        accountRateAdjustmentPerHour: '0.00000000',
        deleted: false,
        holdingsValue: '200.00',
        momentum: '-0.02',
      },
    ],
    itemStocks: [
      { id: 200, displayName: 'Onions', currentPrice: '1.250000' },
      { id: 201, displayName: 'Frogs', currentPrice: '3.500000' },
    ],
    positions: [],
    nextPositionId: 9001,
    nextStockId: 202,
  }
}

export let mockState: MockState = seedState()

export function resetMockState() {
  mockState = seedState()
}

function makeMockToken(payload: Record<string, unknown>): string {
  const body = btoa(JSON.stringify(payload))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
  return `mock.${body}.sig`
}

export function bankerToken(username: string) {
  return makeMockToken({ role: 'BANKER', sub: `banker:${username}` })
}

export function houseToken(houseId: number) {
  return makeMockToken({
    role: 'HOUSE_PORTAL',
    houseId,
    sub: `house:${houseId}`,
  })
}

export function findAccount(state: MockState, id: number) {
  return state.accounts.find((a) => a.id === id && !a.deleted)
}

export function findStock(state: MockState, stockId: number): PublicStock | undefined {
  return getStocks(state).find((s) => s.id === stockId)
}

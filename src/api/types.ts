export type PublicAccount = {
  id: number
  houseName: string
  balance: string
  accountRateAdjustmentPerHour: string
  effectiveRatePerHour: string
  sharePrice: string
  holdingsValue: string
  momentum: string
}

export type PublicAccountsResponse = {
  baseRatePerHour: string
  accounts: PublicAccount[]
}

export type StockType = 'HOUSE' | 'ITEM'

export type PublicStock = {
  id: number
  displayName: string
  stockType: StockType
  houseAccountId: number | null
  currentPrice: string
  active: boolean
}

export type TickerResponse = {
  message: string
}

export type HistoryPoint = {
  minutes: number
  balance: string
  sharePrice: string
  effectiveRatePerHour: string
}

export type HistorySeries = {
  houseId: number
  houseName: string
  points: HistoryPoint[]
}

export type HistoryResponse = {
  intervalMinutes: number
  gameMinutesTotal: number
  gameMinutesElapsed: number
  gameMinutesRemaining: number
  currencySymbol: string
  series: HistorySeries[]
}

export type PositionResponse = {
  id: number
  buyerHouseId: number
  targetHouseId: number | null
  stockId: number
  stockType: StockType
  stockDisplayName: string
  principalAmount: number
  status: 'OPEN' | 'CLOSED'
  boughtAt: string
  soldAt: string | null
  payoutAmount: number | null
}

export type GameStatusResponse = {
  gameDurationMinutes: number
  gameStartAt: string | null
  gameEndAt: string | null
}

export type LoginResponse = {
  accessToken: string
}

export type ApiErrorBody = {
  error: string
}

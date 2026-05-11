import type { ApiErrorBody } from './types'
import { LOCAL_API_BASE } from './localOrigin'

/** In dev, default API calls to Spring on port 8080 (see backend CORS for local / LAN origins). */
const configured = (import.meta.env.VITE_API_BASE ?? '').trim()
const API_BASE =
  configured !== ''
    ? configured
    : import.meta.env.DEV
      ? LOCAL_API_BASE
      : ''

export class ApiError extends Error {
  status: number
  body: unknown

  constructor(status: number, message: string, body?: unknown) {
    super(message)
    this.status = status
    this.body = body
  }
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers)
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json')
  }
  const token = localStorage.getItem('accessToken')
  const isLogin =
    path.includes('/auth/login') && init.method?.toUpperCase() === 'POST'
  if (token && !headers.has('Authorization') && !isLogin) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  })

  const text = await res.text()
  const json = text ? (JSON.parse(text) as unknown) : null

  if (!res.ok) {
    const msg =
      json && typeof json === 'object' && json !== null && 'error' in json
        ? String((json as ApiErrorBody).error)
        : res.statusText
    throw new ApiError(res.status, msg, json)
  }

  return json as T
}

export async function apiLoginBanker(username: string, password: string) {
  return apiFetch<{ accessToken: string }>('/api/banker/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
    headers: { 'Content-Type': 'application/json' },
  })
}

export async function apiLoginHouse(houseId: number, password: string) {
  return apiFetch<{ accessToken: string }>('/api/house/auth/login', {
    method: 'POST',
    body: JSON.stringify({ houseId, password }),
    headers: { 'Content-Type': 'application/json' },
  })
}

export async function apiGetPublicAccounts() {
  return apiFetch<import('./types').PublicAccountsResponse>(
    '/api/public/accounts',
    { headers: {} },
  )
}

export async function apiGetPublicStocks() {
  return apiFetch<import('./types').PublicStock[]>('/api/public/stocks', {
    headers: {},
  })
}

export async function apiGetTicker() {
  return apiFetch<import('./types').TickerResponse>('/api/public/ticker', {
    headers: {},
  })
}

export async function apiGetHistory(params?: {
  fromMinutes?: number
  toMinutes?: number
  houseIds?: number[]
}) {
  const q = new URLSearchParams()
  if (params?.fromMinutes != null)
    q.set('fromMinutes', String(params.fromMinutes))
  if (params?.toMinutes != null) q.set('toMinutes', String(params.toMinutes))
  if (params?.houseIds?.length) {
    for (const id of params.houseIds) q.append('houseIds', String(id))
  }
  const qs = q.toString()
  return apiFetch<import('./types').HistoryResponse>(
    `/api/public/history${qs ? `?${qs}` : ''}`,
    { headers: {} },
  )
}

export async function apiGetHouseAccount() {
  return apiFetch<import('./types').PublicAccount>('/api/house/account')
}

export async function apiGetHouseStocks() {
  return apiFetch<import('./types').PublicStock[]>('/api/house/stocks')
}

export async function apiGetHouseInvestments(status?: 'OPEN' | 'CLOSED') {
  const q = status ? `?status=${status}` : ''
  return apiFetch<import('./types').PositionResponse[]>(
    `/api/house/investments${q}`,
  )
}

export async function apiHouseBuy(stockId: number, amount: string) {
  return apiFetch<import('./types').PositionResponse>(
    '/api/house/investments/buy',
    {
      method: 'POST',
      body: JSON.stringify({ stockId, amount }),
    },
  )
}

export async function apiHouseSell(positionId: number) {
  return apiFetch<import('./types').PositionResponse>(
    `/api/house/investments/${positionId}/sell`,
    { method: 'POST' },
  )
}

export async function apiBankerGameStatus() {
  return apiFetch<import('./types').GameStatusResponse>(
    '/api/banker/game/status',
  )
}

export async function apiBankerGameStart() {
  return apiFetch<import('./types').GameStatusResponse>(
    '/api/banker/game/start',
    { method: 'POST' },
  )
}

export async function apiBankerGameConfig(gameDurationMinutes: number) {
  return apiFetch<unknown>('/api/banker/game/config', {
    method: 'PUT',
    body: JSON.stringify({ gameDurationMinutes }),
  })
}

export async function apiBankerPawnStocks() {
  return apiFetch<import('./types').PublicStock[]>(
    '/api/banker/pawn-shop/stocks',
  )
}

export async function apiBankerCreateItemStock(
  displayName: string,
  currentPrice: string,
) {
  return apiFetch<import('./types').PublicStock>(
    '/api/banker/pawn-shop/stocks',
    {
      method: 'POST',
      body: JSON.stringify({ displayName, currentPrice }),
    },
  )
}

export async function apiBankerRepriceStock(stockId: number, newPrice: string) {
  return apiFetch<unknown>(`/api/banker/pawn-shop/stocks/${stockId}/price`, {
    method: 'PUT',
    body: JSON.stringify({ newPrice }),
  })
}

export async function apiBankerDeposit(houseId: number, amount: string) {
  return apiFetch<unknown>(`/api/banker/accounts/${houseId}/deposit`, {
    method: 'POST',
    body: JSON.stringify({ amount }),
  })
}

export async function apiBankerWithdraw(houseId: number, amount: string) {
  return apiFetch<unknown>(`/api/banker/accounts/${houseId}/withdraw`, {
    method: 'POST',
    body: JSON.stringify({ amount }),
  })
}

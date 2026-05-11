import { http, HttpResponse } from 'msw'
import {
  bankerToken,
  buildHistory,
  buildTicker,
  findAccount,
  findStock,
  getStocks,
  houseToken,
  mockState,
  positionToDto,
  publicAccountDto,
  publicAccountsResponse,
  type MockPosition,
} from './store'

function parseBearer(req: Request): Record<string, unknown> | null {
  const h = req.headers.get('authorization')
  if (!h?.startsWith('Bearer ')) return null
  const token = h.slice(7)
  try {
    const part = token.split('.')[1]
    if (!part) return null
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'))
    return JSON.parse(json) as Record<string, unknown>
  } catch {
    return null
  }
}

function requireBanker(req: Request) {
  const p = parseBearer(req)
  if (p?.role !== 'BANKER') return null
  return p
}

function requireHouse(req: Request): number | null {
  const p = parseBearer(req)
  if (p?.role !== 'HOUSE_PORTAL') return null
  const id = p.houseId
  if (typeof id === 'number') return id
  if (typeof id === 'string') return Number.parseInt(id, 10)
  return null
}

export const handlers = [
  http.post('/api/banker/auth/login', async ({ request }) => {
    const body = (await request.json()) as { username?: string }
    return HttpResponse.json({
      accessToken: bankerToken(body.username ?? 'banker'),
    })
  }),

  http.post('/api/house/auth/login', async ({ request }) => {
    const body = (await request.json()) as {
      houseId?: number
      password?: string
    }
    const acc = mockState.accounts.find(
      (a) => a.id === body.houseId && !a.deleted,
    )
    if (!acc || acc.portalPassword !== body.password) {
      return HttpResponse.json({ error: 'Invalid credentials' }, { status: 400 })
    }
    return HttpResponse.json({ accessToken: houseToken(acc.id) })
  }),

  http.get('/api/public/accounts', () => {
    return HttpResponse.json(publicAccountsResponse(mockState))
  }),

  http.get('/api/public/stocks', () => {
    return HttpResponse.json(getStocks(mockState))
  }),

  http.get('/api/public/ticker', () => {
    return HttpResponse.json(buildTicker(mockState))
  }),

  http.get('/api/public/history', ({ request }) => {
    const url = new URL(request.url)
    const from = url.searchParams.get('fromMinutes')
    const to = url.searchParams.get('toMinutes')
    if (
      from != null &&
      to != null &&
      Number(from) > Number(to)
    ) {
      return HttpResponse.json(
        { error: 'fromMinutes must be <= toMinutes' },
        { status: 400 },
      )
    }
    const h = buildHistory(mockState)
    const houseIds = url.searchParams.getAll('houseIds')
    if (houseIds.length) {
      const set = new Set(houseIds.map((x) => Number(x)))
      return HttpResponse.json({
        ...h,
        series: h.series.filter((s) => set.has(s.houseId)),
      })
    }
    return HttpResponse.json(h)
  }),

  http.get('/api/banker/game/status', ({ request }) => {
    if (!requireBanker(request)) {
      return HttpResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return HttpResponse.json({
      gameDurationMinutes: mockState.gameDurationMinutes,
      gameStartAt: mockState.gameStartAt,
      gameEndAt: null,
    })
  }),

  http.put('/api/banker/game/config', async ({ request }) => {
    if (!requireBanker(request)) {
      return HttpResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    if (mockState.gameStartAt) {
      return HttpResponse.json(
        { error: 'Cannot change duration after game start' },
        { status: 409 },
      )
    }
    const body = (await request.json()) as { gameDurationMinutes?: number }
    if (body.gameDurationMinutes != null) {
      mockState.gameDurationMinutes = body.gameDurationMinutes
    }
    return HttpResponse.json({
      gameDurationMinutes: mockState.gameDurationMinutes,
      gameStartAt: mockState.gameStartAt,
      gameEndAt: null,
    })
  }),

  http.post('/api/banker/game/start', ({ request }) => {
    if (!requireBanker(request)) {
      return HttpResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    if (!mockState.gameStartAt) {
      mockState.gameStartAt = new Date().toISOString()
    }
    return HttpResponse.json({
      gameDurationMinutes: mockState.gameDurationMinutes,
      gameStartAt: mockState.gameStartAt,
      gameEndAt: null,
    })
  }),

  http.get('/api/banker/pawn-shop/stocks', ({ request }) => {
    if (!requireBanker(request)) {
      return HttpResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return HttpResponse.json(getStocks(mockState))
  }),

  http.post('/api/banker/pawn-shop/stocks', async ({ request }) => {
    if (!requireBanker(request)) {
      return HttpResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const body = (await request.json()) as {
      displayName?: string
      currentPrice?: string
    }
    const id = mockState.nextStockId++
    mockState.itemStocks.push({
      id,
      displayName: body.displayName ?? 'Item',
      currentPrice: body.currentPrice ?? '1.000000',
    })
    const s = getStocks(mockState).find((x) => x.id === id)!
    return HttpResponse.json(s)
  }),

  http.put(
    '/api/banker/pawn-shop/stocks/:id/price',
    async ({ request, params }) => {
      if (!requireBanker(request)) {
        return HttpResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }
      const id = Number(params.id)
      const body = (await request.json()) as { newPrice?: string }
      const item = mockState.itemStocks.find((x) => x.id === id)
      if (!item) {
        return HttpResponse.json({ error: 'Not found' }, { status: 404 })
      }
      if (body.newPrice != null) item.currentPrice = body.newPrice
      return new HttpResponse(null, { status: 200 })
    },
  ),

  http.post('/api/banker/accounts/:id/deposit', async ({ request, params }) => {
    if (!requireBanker(request)) {
      return HttpResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const id = Number(params.id)
    const acc = findAccount(mockState, id)
    if (!acc) return HttpResponse.json({ error: 'Not found' }, { status: 404 })
    const body = (await request.json()) as { amount?: string }
    const amt = Number.parseFloat(body.amount ?? '0')
    if (amt <= 0) {
      return HttpResponse.json({ error: 'Invalid amount' }, { status: 400 })
    }
    acc.balance = (Number.parseFloat(acc.balance) + amt).toFixed(2)
    return new HttpResponse(null, { status: 200 })
  }),

  http.post(
    '/api/banker/accounts/:id/withdraw',
    async ({ request, params }) => {
      if (!requireBanker(request)) {
        return HttpResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }
      const id = Number(params.id)
      const acc = findAccount(mockState, id)
      if (!acc) return HttpResponse.json({ error: 'Not found' }, { status: 404 })
      const body = (await request.json()) as { amount?: string }
      const amt = Number.parseFloat(body.amount ?? '0')
      if (amt <= 0) {
        return HttpResponse.json({ error: 'Invalid amount' }, { status: 400 })
      }
      acc.balance = (Number.parseFloat(acc.balance) - amt).toFixed(2)
      return new HttpResponse(null, { status: 200 })
    },
  ),

  http.get('/api/house/account', ({ request }) => {
    const hid = requireHouse(request)
    if (hid == null) {
      return HttpResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const acc = findAccount(mockState, hid)
    if (!acc) return HttpResponse.json({ error: 'Not found' }, { status: 404 })
    return HttpResponse.json(publicAccountDto(acc, mockState.baseRatePerHour))
  }),

  http.get('/api/house/stocks', ({ request }) => {
    if (requireHouse(request) == null) {
      return HttpResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return HttpResponse.json(getStocks(mockState))
  }),

  http.get('/api/house/investments', ({ request }) => {
    const hid = requireHouse(request)
    if (hid == null) {
      return HttpResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const url = new URL(request.url)
    const st = url.searchParams.get('status') as 'OPEN' | 'CLOSED' | null
    let list = mockState.positions.filter((p) => p.buyerHouseId === hid)
    if (st === 'OPEN' || st === 'CLOSED') {
      list = list.filter((p) => p.status === st)
    }
    return HttpResponse.json(list.map(positionToDto))
  }),

  http.post('/api/house/investments/buy', async ({ request }) => {
    const hid = requireHouse(request)
    if (hid == null) {
      return HttpResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const body = (await request.json()) as { stockId?: number; amount?: string }
    const stockId = body.stockId
    const amount = Number.parseFloat(body.amount ?? '0')
    if (!stockId || amount <= 0) {
      return HttpResponse.json({ error: 'Invalid request' }, { status: 400 })
    }
    const buyer = findAccount(mockState, hid)
    const stock = findStock(mockState, stockId)
    if (!buyer || !stock) {
      return HttpResponse.json({ error: 'Not found' }, { status: 404 })
    }
    if (stock.stockType === 'HOUSE' && stock.houseAccountId === hid) {
      return HttpResponse.json(
        { error: 'Cannot buy your own house shares' },
        { status: 400 },
      )
    }
    const price = Number.parseFloat(stock.currentPrice)
    buyer.balance = (Number.parseFloat(buyer.balance) - amount).toFixed(2)
    const pos: MockPosition = {
      id: mockState.nextPositionId++,
      buyerHouseId: hid,
      targetHouseId: stock.houseAccountId,
      stockId: stock.id,
      stockType: stock.stockType,
      stockDisplayName: stock.displayName,
      principalAmount: amount,
      entryPrice: price,
      status: 'OPEN',
      boughtAt: new Date().toISOString(),
      soldAt: null,
      payoutAmount: null,
    }
    mockState.positions.push(pos)
    return HttpResponse.json(positionToDto(pos))
  }),

  http.post('/api/house/investments/:id/sell', ({ request, params }) => {
    const hid = requireHouse(request)
    if (hid == null) {
      return HttpResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const id = Number(params.id)
    const pos = mockState.positions.find((p) => p.id === id)
    if (!pos || pos.buyerHouseId !== hid) {
      return HttpResponse.json({ error: 'Not found' }, { status: 404 })
    }
    if (pos.status !== 'OPEN') {
      return HttpResponse.json({ error: 'Already closed' }, { status: 400 })
    }
    const stock = findStock(mockState, pos.stockId)
    if (!stock) {
      return HttpResponse.json({ error: 'Stock missing' }, { status: 400 })
    }
    const sellPrice = Number.parseFloat(stock.currentPrice)
    const payout =
      pos.principalAmount * (sellPrice / pos.entryPrice)
    pos.status = 'CLOSED'
    pos.soldAt = new Date().toISOString()
    pos.payoutAmount = Math.round(payout * 100) / 100
    const buyer = findAccount(mockState, hid)!
    buyer.balance = (Number.parseFloat(buyer.balance) + payout).toFixed(2)
    return HttpResponse.json(positionToDto(pos))
  }),
]

export type JwtRole = 'BANKER' | 'HOUSE_PORTAL'

export function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const part = token.split('.')[1]
    if (!part) return null
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'))
    return JSON.parse(json) as Record<string, unknown>
  } catch {
    return null
  }
}

export function getRoleFromToken(token: string | null): JwtRole | null {
  if (!token) return null
  const p = decodeJwtPayload(token)
  const role = p?.role
  if (role === 'BANKER' || role === 'HOUSE_PORTAL') return role
  return null
}

export function getHouseIdFromToken(token: string | null): number | null {
  if (!token) return null
  const p = decodeJwtPayload(token)
  const id = p?.houseId
  if (typeof id === 'number') return id
  if (typeof id === 'string') return Number.parseInt(id, 10)
  return null
}

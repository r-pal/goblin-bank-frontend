const HOUSE_PATH = '/login/house'

function trim(s: string | undefined): string {
  return (s ?? '').trim()
}

/**
 * Full URL for the house login page (for QR and links).
 *
 * Resolution order:
 * 1. `VITE_LOGIN_URL` — full URL or path (path is joined with current origin in the browser).
 * 2. `VITE_PUBLIC_ORIGIN` — reachable base (e.g. http://192.168.1.10:5173) + `/login/house`.
 * 3. `window.location.origin` + `/login/house`.
 */
export function getHouseLoginUrl(): string {
  const configured = trim(import.meta.env.VITE_LOGIN_URL)
  if (configured) {
    if (/^https?:\/\//i.test(configured)) return configured
    if (configured.startsWith('/')) {
      if (typeof window !== 'undefined') {
        return `${window.location.origin}${configured}`
      }
      return configured
    }
    return configured
  }

  const publicOrigin = trim(import.meta.env.VITE_PUBLIC_ORIGIN)
  if (publicOrigin) {
    const base = publicOrigin.replace(/\/$/, '')
    return `${base}${HOUSE_PATH}`
  }

  if (typeof window !== 'undefined') {
    return `${window.location.origin}${HOUSE_PATH}`
  }

  return HOUSE_PATH
}

export function isLikelyUnreachableOnPhone(url: string): boolean {
  try {
    const u = new URL(url)
    const h = u.hostname.toLowerCase()
    return h === 'localhost' || h === '127.0.0.1' || h === '::1'
  } catch {
    return false
  }
}

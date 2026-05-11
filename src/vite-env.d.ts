/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_USE_MOCKS?: string
  /** Full house-login URL for QR (e.g. http://192.168.1.5:5173/login/house). */
  readonly VITE_LOGIN_URL?: string
  /** LAN or public origin for QR when you cannot use localhost (e.g. http://192.168.1.5:5173). */
  readonly VITE_PUBLIC_ORIGIN?: string
  readonly VITE_API_BASE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

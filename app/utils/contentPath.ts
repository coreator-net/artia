/**
 * 路由 ↔ 內容路徑的換算（純函式）
 *
 * i18n 採 prefix_except_default：非預設語系的網址前面多一段語系代碼（例如 /en/content/…），
 * 但內容本身只有一份，內容路徑不帶語系。所以內容路徑一律從 catch-all 路由參數 `slug` 推出，
 * 不看 route.path——slug 不含語系前綴，而且 vue-router 已經解碼過（中文書名是原字）。
 */

/** catch-all 路由參數 → 內容路徑；沒有參數（首頁）時為 / */
export function contentPathFromSlug(slug: string | string[] | undefined): string {
  const segments = (Array.isArray(slug) ? slug : (slug ?? '').split('/')).filter(Boolean)
  return segments.length > 0 ? `/${segments.join('/')}` : '/'
}

/** 內容路徑 → 內容 API 網址：每一段各自編碼，伺服器端再逐段解碼 */
export function contentApiUrl(contentPath: string): string {
  const segments = contentPath.split('/').filter(Boolean).map(encodeURIComponent)
  return `/api/content/${segments.join('/')}`
}

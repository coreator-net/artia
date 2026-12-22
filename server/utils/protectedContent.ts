/**
 * 內容頁 API 的判斷邏輯（純函式，方便單元測試）
 */
import type { ContentCollectionItem } from '@nuxt/content'
import type { LockedContentSummary } from '#shared/types/content'

export type ContentSlugParse = { ok: true; path: string } | { ok: false }

/**
 * catch-all 路由參數 → 內容路徑
 * - 陣列或以 / 串起的字串都接受，每一段做 URL 解碼（中文、空白）
 * - 沒有參數時回傳 /（與前端的 contentPathFromSlug 一致；Content v3 的 index.md 路徑就是 /）
 * - 編碼不合法（例如 %E0%A4%A）時回傳 { ok: false }，呼叫端回 400，不讓解碼例外變成 500
 */
export function parseContentSlug(slug: string | string[] | undefined): ContentSlugParse {
  const segments = (Array.isArray(slug) ? slug : (slug ?? '').split('/')).filter(Boolean)
  const decoded: string[] = []
  for (const segment of segments) {
    try {
      decoded.push(decodeURIComponent(segment))
    } catch {
      return { ok: false }
    }
  }
  return { ok: true, path: decoded.length > 0 ? `/${decoded.join('/')}` : '/' }
}

/** 取路徑最後一段，作為 Arthub ID 的備援查詢 */
export function lastPathSegment(path: string): string {
  return path.split('/').filter(Boolean).pop() ?? ''
}

/**
 * 上鎖頁對外只回這些欄位（白名單）：足夠顯示標題、密碼提示與書內位置，
 * 不含摘要、內文、目錄、歷史紀錄等任何從內文來的東西。
 */
export function lockedSummary(content: ContentCollectionItem): LockedContentSummary {
  return {
    path: content.path,
    title: content.title,
    type: content.type,
    bookCode: content.bookCode,
    dir: content.dir,
    sortAnchor: content.sortAnchor,
    passwordHint: content.passwordHint,
    body: null,
    _protected: true,
    _passwordRequired: true,
  }
}

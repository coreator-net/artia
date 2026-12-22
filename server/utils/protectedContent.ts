/**
 * 密碼保護內容的判斷邏輯（純函式，方便單元測試）
 */
import { createHash, timingSafeEqual } from 'node:crypto'
import type { ContentCollectionItem } from '@nuxt/content'
import type { ContentPageResponse } from '#shared/types/content'

/** 與 Arthub 相同：密碼以 SHA-256 十六進位字串比對 */
export function hashPassword(password: string): string {
  return createHash('sha256').update(password).digest('hex')
}

/** 以固定時間比較兩個雜湊，避免從回應時間推敲 */
export function isPasswordMatch(password: string, passwordHash: string): boolean {
  const actual = Buffer.from(hashPassword(password), 'utf8')
  const expected = Buffer.from(passwordHash.trim().toLowerCase(), 'utf8')
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}

/**
 * catch-all 路由參數 → 內容路徑
 * - 陣列或以 / 串起的字串都接受，每一段做 URL 解碼（中文、空白）
 * - 沒有參數時回傳 /（與前端的 contentPathFromSlug 一致；Content v3 的 index.md 路徑就是 /）
 */
export function slugToContentPath(slug: string | string[] | undefined): string {
  const segments = (Array.isArray(slug) ? slug : (slug ?? '').split('/'))
    .filter(Boolean)
    .map(segment => decodeURIComponent(segment))
  return segments.length > 0 ? `/${segments.join('/')}` : '/'
}

/** 取路徑最後一段，作為 Arthub ID 的備援查詢 */
export function lastPathSegment(path: string): string {
  return path.split('/').filter(Boolean).pop() ?? ''
}

export type ProtectedContentResult =
  | { status: 'ok'; content: ContentPageResponse }
  | { status: 'invalid-password' }

/**
 * 依密碼決定要回傳什麼：
 * - 未設密碼：完整內容
 * - 設了密碼但沒提供：拿掉 body，標記 _passwordRequired
 * - 密碼正確：完整內容並標記 _authenticated
 * - 密碼錯誤：invalid-password
 * 任何情況都不回傳 passwordHash。
 */
export function resolveProtectedContent(
  content: ContentCollectionItem,
  providedPassword: string | undefined,
): ProtectedContentResult {
  const { passwordHash, ...publicContent } = content
  const hash = passwordHash?.trim()

  if (!hash) {
    return { status: 'ok', content: publicContent }
  }

  if (!providedPassword) {
    return {
      status: 'ok',
      content: { ...publicContent, body: null, _protected: true, _passwordRequired: true },
    }
  }

  if (!isPasswordMatch(providedPassword, hash)) {
    return { status: 'invalid-password' }
  }

  return { status: 'ok', content: { ...publicContent, _protected: true, _authenticated: true } }
}

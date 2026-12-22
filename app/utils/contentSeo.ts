/**
 * 內容頁的 SEO 標題與描述（純函式）
 *
 * - 標題：「頁名 – 站名」；沒有頁名時只用站名
 * - 描述：該頁的 description；受保護的頁面一律不帶（解鎖前不該從搜尋結果看到內容摘要）
 */

export interface ContentSeoSource {
  title?: string | null
  description?: string | null
  _protected?: boolean
}

export const TITLE_SEPARATOR = ' – '

export function contentPageTitle(page: ContentSeoSource | null | undefined, siteName: string): string {
  const title = page?.title?.trim()
  if (!title) return siteName
  if (!siteName) return title
  return `${title}${TITLE_SEPARATOR}${siteName}`
}

/** 回傳 undefined 代表不覆寫（沿用全站預設的描述） */
export function contentPageDescription(page: ContentSeoSource | null | undefined): string | undefined {
  if (!page || page._protected) return undefined
  return page.description?.trim() || undefined
}

/**
 * 內容本身的語言：內容只有一份，以預設語系寫成，
 * 所以 /en/… 的頁面上 <html lang> 是 en-US，<article lang> 仍是內容的語言
 */
export function contentLanguage(
  locales: ReadonlyArray<{ code?: string; language?: string }>,
  defaultLocale: string,
): string {
  const locale = locales.find(l => l.code === defaultLocale)
  return locale?.language || defaultLocale
}

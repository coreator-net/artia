/**
 * 站內固定頁面（不是 Arthub 內容的頁面）與它們現在有沒有東西可看
 *
 * 頁首、頁尾、首頁主視覺的連結都經過這裡：目的地沒有內容的連結一律不列出，
 * 頁面本身也用同一個判斷決定顯示內容還是「目前未開放」。
 */
import type { LocalizedText, SiteConfig } from '../types/siteConfig'

export const SITE_PAGE_PATHS = {
  about: '/about',
  contact: '/contact',
  terms: '/terms',
} as const

export type SitePage = keyof typeof SITE_PAGE_PATHS

type SitePageConfig = Pick<SiteConfig, 'contact' | 'about' | 'terms'>

/** 可分語系的文字是不是至少有一個語系寫了東西 */
const hasText = (value: LocalizedText): boolean =>
  (typeof value === 'string' ? [value] : Object.values(value)).some(text => Boolean(text?.trim()))

/** 這個站內頁面現在有沒有內容可看 */
export function isSitePageAvailable(page: SitePage, config: SitePageConfig): boolean {
  switch (page) {
    case 'about':
      return hasText(config.about.body)
    case 'contact':
      return config.contact.enabled
    case 'terms':
      return config.terms.enabled
  }
}

/** 使用條款的站主名稱：terms.owner，空的用作者名，再空用站名 */
export function termsOwner(config: Pick<SiteConfig, 'terms' | 'author' | 'site'>): string {
  return config.terms.owner.trim() || config.author.name.trim() || config.site.name
}

/** 純文字分段：空一行（含只有空白的行）是一段 */
export function paragraphs(text: string): string[] {
  return text.split(/\r?\n\s*\r?\n/).map(p => p.trim()).filter(Boolean)
}

/** 連結能不能列出：目的地是沒有內容的站內頁面就不列；其他目的地（內容頁、外部網址）照常 */
export function isLinkAvailable(to: string, config: SitePageConfig): boolean {
  const page = (Object.keys(SITE_PAGE_PATHS) as SitePage[]).find(key => SITE_PAGE_PATHS[key] === to)
  return page ? isSitePageAvailable(page, config) : true
}

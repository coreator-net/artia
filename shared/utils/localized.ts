/**
 * 可分語系的文字（site.config.json 裡標示「可分語系」的欄位）→ 目前語系要顯示的字
 *
 * - 字串：各語系共用
 * - 物件：先找目前語系，沒有就用 site.locale（預設語系），再沒有就用第一個有寫的
 */
import type { LocalizedText } from '../types/siteConfig'

export function resolveLocalized(value: LocalizedText, locale: string, fallbackLocale: string): string {
  if (typeof value === 'string') return value
  const byLocale = value as Record<string, string | undefined>
  return byLocale[locale] || byLocale[fallbackLocale] || Object.values(byLocale).find(Boolean) || ''
}

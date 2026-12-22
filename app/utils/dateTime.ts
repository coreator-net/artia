/**
 * 日期時間的顯示（純函式）
 *
 * 內容裡的時間（modifyTime、歷史紀錄的 recordTime）是 ISO 字串。
 * 伺服器與訪客的時區不同，用執行環境的時區格式化會讓 SSR 與 client 輸出不同的字（hydration mismatch），
 * 所以時區一律由呼叫端明確指定：SSR 與 hydration 用 UTC，掛載後才換成訪客的時區（見 LocalTime 元件）。
 */

export interface DateTimeFormat {
  /** BCP 47 語言標籤（i18n 語系的 language，例如 zh-TW、en-US） */
  locale: string
  /** IANA 時區；undefined 代表執行環境（訪客）的時區，只能在掛載後使用 */
  timeZone: string | undefined
  /** 是否包含時、分 */
  withTime: boolean
}

/** 格式化 ISO 時間；不合法的字串回傳 null */
export function formatDateTime(iso: string, { locale, timeZone, withTime }: DateTimeFormat): string | null {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleString(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
    // 固定時區（UTC）時標出時區，讀者才不會把它當成自己的當地時間
    ...(timeZone && withTime ? { timeZoneName: 'short' } : {}),
    timeZone,
  })
}

/** 相對時間的單位與數量（今天、昨天、n 天前…）；依賴「現在」，只能在掛載後計算 */
export type RelativeTime =
  | { unit: 'today' | 'yesterday' }
  | { unit: 'days' | 'weeks' | 'months' | 'years'; count: number }

export function relativeTime(iso: string, now: Date): RelativeTime | null {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24))
  if (diffDays <= 0) return { unit: 'today' }
  if (diffDays === 1) return { unit: 'yesterday' }
  if (diffDays < 7) return { unit: 'days', count: diffDays }
  if (diffDays < 30) return { unit: 'weeks', count: Math.floor(diffDays / 7) }
  if (diffDays < 365) return { unit: 'months', count: Math.floor(diffDays / 30) }
  return { unit: 'years', count: Math.floor(diffDays / 365) }
}

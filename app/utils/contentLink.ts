/**
 * Markdown 內文連結 → 站內網址（純函式）
 *
 * 內文是同一份給所有語系用的，作者寫的站內連結（/content/書/第一章）不帶語系前綴；
 * 在非預設語系（/en/…）的頁面上點下去會掉回預設語系，所以站內絕對路徑要補上目前語系的前綴。
 *
 * 不動的連結：
 * - 外部連結（http:、https:、mailto:、tel:、//主機）
 * - 錨點（#…）、相對路徑（./a、a/b）
 * - 已經帶語系前綴的路徑（/en/…）
 * - 檔案（最後一段有副檔名，例如 nuxt-content-assets 提供的圖片、PDF）與 /api/、/_nuxt/ 底下的路徑
 */

export interface LocalizeOptions {
  /** 把不帶語系的站內路徑換成目前語系的路徑（i18n 的 localePath） */
  localePath: (path: string) => string
  /** 所有語系代碼，用來判斷路徑是否已經帶了語系前綴 */
  localeCodes: readonly string[]
}

const NON_PAGE_PREFIXES = ['/api/', '/_nuxt/', '/__nuxt']

/** 是不是站內的頁面路徑（以單一 / 開頭） */
export function isInternalPagePath(href: string): boolean {
  return href.startsWith('/') && !href.startsWith('//')
}

export function localizeContentHref(href: string | undefined | null, options: LocalizeOptions): string {
  if (!href) return ''
  if (!isInternalPagePath(href)) return href

  // 路徑與 ?query#hash 分開處理，localePath 只換路徑
  const suffixStart = href.search(/[?#]/)
  const path = suffixStart === -1 ? href : href.slice(0, suffixStart)
  const suffix = suffixStart === -1 ? '' : href.slice(suffixStart)

  if (NON_PAGE_PREFIXES.some(prefix => path.startsWith(prefix))) return href

  const segments = path.split('/').filter(Boolean)
  const first = segments[0]
  if (first && options.localeCodes.includes(first)) return href

  const last = segments.at(-1) ?? ''
  if (/\.[a-z0-9]{1,8}$/i.test(last)) return href

  return options.localePath(path) + suffix
}

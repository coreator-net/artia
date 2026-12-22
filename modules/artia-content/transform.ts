/**
 * Arthub front matter → Nuxt Content v3 欄位的轉換
 *
 * Arthub 產生的 Markdown 仍以 Content v2 的系統欄位描述路徑與狀態：
 *   _path    強制指定的頁面 URL（例如 /content/書名/<uuid>）
 *   _dir     所屬目錄
 *   _draft   草稿
 *   _partial 片段
 *   _id      Arthub 的唯一識別碼
 *
 * Content v3 不再認得這些欄位，會把它們原樣收進 `meta`。
 * 這裡在 `content:file:afterParse` 時把它們搬到 content.config.ts 定義的正式欄位，
 * 讓查詢、導覽樹與網址都以 Arthub 指定的值為準。
 */
import { preprocessMarkdown } from '@coreator/remark-wysiwyg-breaks'

export interface ParsedContent {
  path?: string
  dir?: string
  draft?: boolean
  partial?: boolean
  arthubId?: string
  meta?: Record<string, unknown>
  [key: string]: unknown
}

/** 把路徑整理成以 / 開頭、結尾不帶 / 的形式（根目錄維持 /） */
export function normalizeContentPath(value: string): string {
  const withSlash = value.startsWith('/') ? value : `/${value}`
  return withSlash.length > 1 ? withSlash.replace(/\/+$/, '') : withSlash
}

function asNonEmptyString(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed ? trimmed : undefined
}

/**
 * 將 Arthub 的 `_` 系統欄位套用到解析結果上（就地修改並回傳同一個物件）。
 * `_path` 一律取代由檔名推導出的 path（Arthub 的檔名不是網址）；
 * 其餘欄位若 front matter 已直接寫了新名稱（dir、arthubId），以新名稱為準。
 */
export function applyArthubFrontMatter<T extends ParsedContent>(content: T): T {
  const meta = (content.meta ?? {}) as Record<string, unknown>

  const legacyPath = asNonEmptyString(meta._path)
  if (legacyPath) {
    content.path = normalizeContentPath(legacyPath)
  }

  const legacyDir = asNonEmptyString(meta._dir)
  if (content.dir === undefined && legacyDir) {
    content.dir = normalizeContentPath(legacyDir)
  }

  if (meta._draft === true) content.draft = true
  if (meta._partial === true) content.partial = true

  const legacyId = asNonEmptyString(meta._id)
  if (content.arthubId === undefined && legacyId) {
    content.arthubId = legacyId
  }

  for (const key of ['_path', '_dir', '_draft', '_partial', '_id']) {
    delete meta[key]
  }

  return content
}

/** 只處理 Markdown 檔：交給 remark-wysiwyg-breaks 處理所見即所得的換行 */
export function preprocessMarkdownFile(file: { id: string; body: string }): void {
  if (!file.id.endsWith('.md')) return
  file.body = preprocessMarkdown(file.body || '', { preserveFrontmatter: true })
}

/** 會帶資產網址的屬性 */
const ASSET_PROPS = ['src', 'href', 'poster']

/** 相對網址：沒有 scheme、不以 / 或 # 開頭 */
const isRelativeUrl = (value: string): boolean => !/^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(value)

function decodeProps(props: unknown): void {
  if (!props || typeof props !== 'object') return
  const record = props as Record<string, unknown>
  for (const key of ASSET_PROPS) {
    const value = record[key]
    if (typeof value !== 'string' || !value.includes('%') || !isRelativeUrl(value)) continue
    try {
      record[key] = decodeURI(value)
    } catch {
      // 不合法的編碼（例如單獨的 %）維持原樣
    }
  }
}

function walkMinimark(nodes: unknown[]): void {
  for (const node of nodes) {
    if (!Array.isArray(node)) continue
    const [, props, ...children] = node
    decodeProps(props)
    walkMinimark(children)
  }
}

function walkHast(nodes: unknown[]): void {
  for (const node of nodes) {
    if (!node || typeof node !== 'object') continue
    const element = node as { props?: unknown; children?: unknown[] }
    decodeProps(element.props)
    if (Array.isArray(element.children)) walkHast(element.children)
  }
}

/**
 * Markdown 解析時，圖片與連結網址裡的非 ASCII 字元會被百分比編碼
 * （`![](./符契師.png)` → `src="./%E7%AC%A6…png"`），
 * 但 nuxt-content-assets 用磁碟上的原始檔名比對，編碼過的網址比對不到，圖片就留在相對路徑：
 * 預設語系的頁面碰巧載得到，非預設語系（/zh-TW/…、/en/…）會解析到錯的位置。
 *
 * 這裡把「相對」網址解碼回原字，讓 nuxt-content-assets 改寫成正確的絕對路徑。
 * 絕對網址與外部連結不動。就地修改，body 為 minimark 或 hast 皆可。
 */
export function decodeRelativeAssetUrls(body: unknown): void {
  if (!body || typeof body !== 'object') return
  const root = body as { type?: string; value?: unknown; children?: unknown }
  if (root.type === 'minimark' && Array.isArray(root.value)) {
    walkMinimark(root.value)
  } else if (Array.isArray(root.children)) {
    walkHast(root.children)
  }
}

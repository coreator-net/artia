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
 *
 * 另外決定哪些東西不能進公開的內容資料庫（受保護頁、草稿，見 sealContent）。
 * 內文資產網址的改寫在 assets.ts。
 */
import { preprocessMarkdown } from '@coreator/remark-wysiwyg-breaks'
import { parseFrontMatter } from 'remark-mdc'

export interface ParsedContent {
  path?: string
  title?: string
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

/**
 * 標題以 Arthub 寫在 front matter 的 title 為準（同 `_path` 取代由檔名推導出的 path）。
 *
 * Arthub 用空標題（`title: ""`）表示「上一章的續頁」，畫面上要顯示成「上一章 (2)」。
 * Content v3 解析時把空標題當成沒寫，改用內文第一個 h1 或檔名補上
 * （`1. 第一章_1.md` → 「第一章1」），續頁的資訊就不見了；這裡讓 Arthub 的值回到 title。
 * front matter 沒有 title（不是 Arthub 產生的檔）時維持 Content v3 的結果。
 *
 * @param markdown 原始 Markdown（含 front matter），即 afterParse 時的 file.body
 */
export function applyArthubTitle<T extends ParsedContent>(content: T, markdown: string): T {
  const { data } = parseFrontMatter(markdown)
  if (typeof data.title === 'string') {
    content.title = data.title.trim()
  }
  return content
}

/** 只處理 Markdown 檔：交給 remark-wysiwyg-breaks 處理所見即所得的換行 */
export function preprocessMarkdownFile(file: { id: string; body: string }): void {
  if (!file.id.endsWith('.md')) return
  file.body = preprocessMarkdown(file.body || '', { preserveFrontmatter: true })
}

/** 空的內文：受保護頁與草稿的內文不進內容資料庫（那份資料庫整份公開，見 sealContent） */
export const EMPTY_BODY = {
  type: 'minimark',
  value: [],
  toc: { title: '', searchDepth: 2, depth: 2, links: [] },
} as const

/** 受保護：front matter 的 passwordHash 有值（空字串、空白、null 都不算） */
export function isProtectedFrontMatter(data: Record<string, unknown>): boolean {
  return typeof data.passwordHash === 'string' && data.passwordHash.trim() !== ''
}

/**
 * Arthub 的 front matter 不能有明文的 password 欄位：
 * 程式只認 passwordHash，寫成 password 的頁面會被當成公開，密碼本身也會進到公開的資料庫。
 * 回傳錯誤說明；沒問題時回傳 null。
 */
export function plaintextPasswordProblem(data: Record<string, unknown>, file: string): string | null {
  if (!Object.prototype.hasOwnProperty.call(data, 'password')) return null
  return `${file}：front matter 有明文的 password 欄位。受保護內容要寫 passwordHash（Arthub 產生的 Identity v3 雜湊，見 README「密碼保護內容」），不能寫明文密碼。`
}

/**
 * 受保護頁與草稿在內容資料庫裡只留這些欄位（白名單）：足夠出現在導覽、排序、前後頁與上鎖畫面，
 * 不含任何從內文或作者紀錄來的東西（摘要、歷史紀錄的 commit 訊息、標籤、meta…）。
 * 跟內容 API 的上鎖摘要（server/utils/protectedContent.ts 的 lockedSummary）是同一個原則。
 */
const SEALED_KEEP = new Set([
  // Nuxt Content 的識別與路徑
  'id', 'stem', 'extension', 'path', 'title', 'navigation', '__metadata',
  // 狀態
  'draft', 'partial', 'protected',
  // 導覽、排序、上鎖畫面
  'arthubId', 'type', 'genre', 'bookCode', 'dir', 'sortAnchor', 'passwordHint', 'modifyTime',
])

/**
 * 封存不該公開的內容。Nuxt Content 的資料庫整份對外公開（/__nuxt_content/<集合>/sql_dump.txt、query 端點、
 * 瀏覽器端的 queryCollection），所以寫進去的每個欄位都當成公開：
 * - 每一頁：passwordHash（與誤寫的明文 password）拿掉。
 * - 受保護頁與草稿：只留 SEALED_KEEP 的欄位，內文換成空的、摘要清空、meta 清空；受保護頁標記 protected: true。
 *   受保護頁的完整內文、摘要、歷史紀錄與雜湊在建置期另外處理，只打包進伺服器（見 library.ts、server/api/content）。
 * 就地修改並回傳同一個物件。
 */
export function sealContent<T extends ParsedContent>(sealed: T): T {
  const content: ParsedContent = sealed
  const meta = (content.meta ?? {}) as Record<string, unknown>
  const isProtected = isProtectedFrontMatter(content) || isProtectedFrontMatter(meta)

  delete content.passwordHash
  delete meta.passwordHash
  // 明文密碼欄位在建置期就會擋下（plaintextPasswordProblem）；這裡再確保它不進資料庫
  delete meta.password

  if (isProtected) content.protected = true

  if (isProtected || content.draft === true) {
    for (const key of Object.keys(content)) {
      if (!SEALED_KEEP.has(key)) delete content[key]
    }
    content.meta = {}
    content.body = structuredClone(EMPTY_BODY)
    content.description = ''
    content.seo = { title: content.title, description: '' }
  }

  return sealed
}

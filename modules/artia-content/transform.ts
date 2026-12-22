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

/**
 * 建置期掃描整個內容目錄，決定兩件事：
 *
 * 1. 哪些資產公開：只有「公開頁（非受保護、非草稿）的內文用到」的資產複製到公開目錄。
 *    只有受保護頁用到的資產不公開，改以 data: 網址內嵌在受保護頁的內文裡，跟內文一起在密碼正確後才拿得到。
 *    沒有任何頁面用到的資產也不公開。
 * 2. 受保護頁的完整內文與密碼雜湊：不進 Nuxt Content 的資料庫（那份整份公開，見 transform.ts 的 sealContent），
 *    另外寫成只打包進伺服器的 server asset，內容 API 驗過密碼才回傳。
 *
 * 這一步在每次建置的模組 setup 執行，不依賴 Nuxt Content 的解析快取（命中快取時 afterParse 不會重跑）。
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import nodePath from 'node:path'
import { assetPublicUrl, collectAssetReferences, contentRelativePath, isAssetFile, rewriteAssetUrls } from './assets'
import type { ProtectedContentRecord } from '../../server/utils/protectedContentStore'
import { isProtectedFrontMatter, plaintextPasswordProblem, preprocessMarkdownFile } from './transform'

/** 把一份 Markdown 解析成 front matter 與內文（內文含 toc）；建置時用 @nuxtjs/mdc 的 parseMarkdown */
export type MarkdownParser = (markdown: string) => Promise<{ data: Record<string, unknown>; body: unknown }>


export interface ContentLibrary {
  /** 公開資產：內容相對路徑 → 檔案絕對路徑 */
  publicAssets: Map<string, string>
  /** 受保護頁：Nuxt Content 的 stem（內容相對路徑去掉副檔名）→ 完整內文（hast，含 toc；只有受保護頁用到的資產已換成 data: 網址）與雜湊 */
  protectedContent: Record<string, ProtectedContentRecord>
}

const MIME_TYPES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  avif: 'image/avif',
  svg: 'image/svg+xml',
  bmp: 'image/bmp',
  ico: 'image/x-icon',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mp3: 'audio/mpeg',
  ogg: 'audio/ogg',
  wav: 'audio/wav',
  pdf: 'application/pdf',
}

function dataUrl(file: string): string {
  const extension = nodePath.extname(file).slice(1).toLowerCase()
  const mime = MIME_TYPES[extension] ?? 'application/octet-stream'
  return `data:${mime};base64,${readFileSync(file).toString('base64')}`
}

/** 列出目錄底下所有檔案的絕對路徑 */
function listFiles(dir: string): string[] {
  if (!existsSync(dir)) return []
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => nodePath.join(entry.parentPath, entry.name))
}

const isMarkdown = (relativePath: string) => relativePath.endsWith('.md')
const isDraft = (data: Record<string, unknown>) => data._draft === true || data.draft === true
const docDirOf = (relativePath: string) => nodePath.posix.dirname(relativePath).replace(/^\.$/, '')

export async function scanContentLibrary(contentDir: string, parse: MarkdownParser): Promise<ContentLibrary> {
  const assets = new Map<string, string>()
  const documents: { relativePath: string; data: Record<string, unknown>; body: unknown }[] = []
  const problems: string[] = []

  for (const file of listFiles(contentDir)) {
    const relativePath = contentRelativePath(contentDir, file)
    if (relativePath === null) continue
    if (isAssetFile(relativePath)) {
      assets.set(relativePath, file)
    } else if (isMarkdown(relativePath)) {
      // 跟 Nuxt Content 的解析一樣：統一換行，再做 remark-wysiwyg-breaks 前處理
      const markdown = { id: relativePath, body: readFileSync(file, 'utf8').replace(/\r\n/g, '\n') }
      preprocessMarkdownFile(markdown)
      const { data, body } = await parse(markdown.body)
      const problem = plaintextPasswordProblem(data, relativePath)
      if (problem) problems.push(problem)
      documents.push({ relativePath, data, body })
    }
  }

  if (problems.length > 0) {
    throw new Error(`[artia-content] ${problems.join('\n')}`)
  }

  // 1. 公開頁用到的資產才公開
  const publicAssets = new Map<string, string>()
  for (const { relativePath, data, body } of documents) {
    if (isProtectedFrontMatter(data) || isDraft(data)) continue
    for (const reference of collectAssetReferences(body, docDirOf(relativePath))) {
      const file = assets.get(reference)
      if (file) publicAssets.set(reference, file)
    }
  }

  // 2. 受保護頁：公開資產用公開網址，只有受保護頁用到的資產內嵌成 data: 網址
  const protectedContent: Record<string, ProtectedContentRecord> = {}
  for (const { relativePath, data, body } of documents) {
    if (!isProtectedFrontMatter(data) || isDraft(data)) continue
    rewriteAssetUrls(body, docDirOf(relativePath), (reference, suffix) => {
      if (publicAssets.has(reference)) return assetPublicUrl(reference) + suffix
      const file = assets.get(reference)
      return file ? dataUrl(file) : undefined
    })
    const stem = relativePath.replace(/\.md$/, '')
    protectedContent[stem] = {
      passwordHash: String(data.passwordHash).trim(),
      body,
      details: {
        description: typeof data.description === 'string' ? data.description : undefined,
        historyRecords: Array.isArray(data.historyRecords) ? data.historyRecords as ProtectedContentRecord['details']['historyRecords'] : undefined,
        hashTags: Array.isArray(data.hashTags) ? data.hashTags.map(String) : undefined,
      },
    }
  }

  return { publicAssets, protectedContent }
}

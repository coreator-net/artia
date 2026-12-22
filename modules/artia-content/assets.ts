/**
 * 內文裡的資產（圖片、影片、附件）網址
 *
 * 網址和檔案路徑是兩種東西，這裡把轉換集中在一處、在型別上分清楚：
 * - 「內容相對路徑」：相對於內容目錄（content/）、以 / 分隔、已解碼的檔案路徑，例如 `content/測試書/符契師.png`。
 *   只有 contentRelativePath 會碰作業系統的路徑（Windows 的 \ 在這裡就轉掉），其餘函式只處理這種 POSIX 字串，
 *   所以 Windows 和 Linux 的建置產生一樣的結果。
 * - 「網址」：Markdown 裡寫的 src、href…（可能百分比編碼、帶 ?query 或 #hash），
 *   以及對外的公開網址（每一段百分比編碼，例如 `/content/%E6%B8%AC.../a%20b.png`）。
 *
 * 只改寫會帶資產網址的屬性（src、href、poster、srcset）；alt、title 等文字屬性一律不動。
 */
import nodePath from 'node:path'

/** 會帶資產網址的屬性 */
const URL_PROPS = ['src', 'href', 'poster'] as const

/** 不是資產的檔案：內容檔本身（Markdown、資料檔）不能被當成靜態檔公開 */
const CONTENT_EXTENSIONS = new Set(['md', 'markdown', 'yml', 'yaml', 'json', 'csv'])

/** 是資產檔：有副檔名、不是內容檔、路徑上沒有隱藏的段（.git、.DS_Store…） */
export function isAssetFile(relativePath: string): boolean {
  const segments = relativePath.split('/')
  if (segments.some(segment => segment.startsWith('.'))) return false
  const extension = /\.([^./]+)$/.exec(segments[segments.length - 1] ?? '')?.[1]?.toLowerCase()
  return Boolean(extension) && !CONTENT_EXTENSIONS.has(extension!)
}

/**
 * 檔案系統的絕對路徑 → 內容相對路徑（POSIX）；不在內容目錄底下時回傳 null。
 * path 參數是作業系統的路徑實作（預設 node:path；測試以 path.win32／path.posix 驗證兩種平台）。
 */
export function contentRelativePath(
  contentDir: string,
  absolutePath: string,
  path: Pick<typeof nodePath, 'relative' | 'isAbsolute' | 'sep'> = nodePath,
): string | null {
  const relative = path.relative(contentDir, absolutePath)
  if (relative === '') return ''
  if (relative.startsWith('..') || path.isAbsolute(relative)) return null
  return relative.split(path.sep).join('/')
}

/** 相對網址：沒有 scheme、不以 / 或 # 開頭（// 開頭的協定相對網址也排除） */
const isRelativeUrl = (value: string): boolean => !/^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(value)

/** 拆出網址的路徑與 ?query#hash */
function splitUrl(url: string): { path: string; suffix: string } {
  const index = url.search(/[?#]/)
  return index === -1 ? { path: url, suffix: '' } : { path: url.slice(0, index), suffix: url.slice(index) }
}

/**
 * 內文裡的相對網址 → 它指到的內容相對路徑。
 * docDir 是文件所在目錄的內容相對路徑。網址先解碼（Markdown 解析會把中文、空白編碼），
 * 再以 POSIX 規則解析 . 與 ..；跑出內容目錄、不是相對網址、編碼不合法時回傳 null。
 */
export function resolveAssetReference(docDir: string, url: string): { path: string; suffix: string } | null {
  if (!isRelativeUrl(url)) return null
  const { path, suffix } = splitUrl(url)
  if (!path) return null
  let decoded: string
  try {
    decoded = decodeURIComponent(path)
  } catch {
    return null
  }
  const relative = nodePath.posix.normalize(nodePath.posix.join(docDir, decoded))
  // 跑出內容目錄（../ 太多）的不算
  if (!relative || relative === '.' || relative.startsWith('../') || relative === '..') return null
  return { path: relative, suffix }
}

/** 內容相對路徑 → 對外公開的網址（每一段百分比編碼，只用 / 分隔） */
export function assetPublicUrl(relativePath: string): string {
  return `/${relativePath.split('/').map(encodeURIComponent).join('/')}`
}

/**
 * 資產的去處：回傳要寫進屬性的網址；回傳 undefined 表示不改（例如不是已知的資產）。
 * suffix 是原本網址的 ?query#hash，要不要保留由呼叫端決定。
 */
export type AssetUrlResolver = (relativePath: string, suffix: string) => string | undefined

function rewriteSrcset(value: string, docDir: string, resolve: AssetUrlResolver): string {
  return value
    .split(',')
    .map((candidate) => {
      const [url = '', ...descriptor] = candidate.trim().split(/\s+/)
      const reference = resolveAssetReference(docDir, url)
      const rewritten = reference && resolve(reference.path, reference.suffix)
      return [rewritten ?? url, ...descriptor].join(' ')
    })
    .join(', ')
}

function rewriteProps(props: unknown, docDir: string, resolve: AssetUrlResolver, found?: Set<string>): void {
  if (!props || typeof props !== 'object') return
  const record = props as Record<string, unknown>
  for (const key of URL_PROPS) {
    const value = record[key]
    if (typeof value !== 'string') continue
    const reference = resolveAssetReference(docDir, value)
    if (!reference) continue
    found?.add(reference.path)
    const rewritten = resolve(reference.path, reference.suffix)
    if (rewritten !== undefined) record[key] = rewritten
  }
  const srcset = record.srcset ?? record.srcSet
  if (typeof srcset === 'string') {
    const key = record.srcset !== undefined ? 'srcset' : 'srcSet'
    record[key] = rewriteSrcset(srcset, docDir, (path, suffix) => {
      found?.add(path)
      return resolve(path, suffix)
    })
  }
}

function walkMinimark(nodes: unknown[], visit: (props: unknown) => void): void {
  for (const node of nodes) {
    if (!Array.isArray(node)) continue
    const [, props, ...children] = node
    visit(props)
    walkMinimark(children, visit)
  }
}

function walkHast(nodes: unknown[], visit: (props: unknown) => void): void {
  for (const node of nodes) {
    if (!node || typeof node !== 'object') continue
    const element = node as { props?: unknown; children?: unknown[] }
    visit(element.props)
    if (Array.isArray(element.children)) walkHast(element.children, visit)
  }
}

function walkBody(body: unknown, visit: (props: unknown) => void): void {
  if (!body || typeof body !== 'object') return
  const root = body as { type?: string; value?: unknown; children?: unknown }
  if (root.type === 'minimark' && Array.isArray(root.value)) walkMinimark(root.value, visit)
  else if (Array.isArray(root.children)) walkHast(root.children, visit)
}

/**
 * 改寫內文（minimark 或 hast）裡指向內容目錄的相對資產網址；就地修改。
 * 回傳內文參照到的所有內容相對路徑（不管有沒有改寫），用來決定哪些資產要公開。
 */
export function rewriteAssetUrls(body: unknown, docDir: string, resolve: AssetUrlResolver): Set<string> {
  const found = new Set<string>()
  walkBody(body, props => rewriteProps(props, docDir, resolve, found))
  return found
}

/** 只收集內文參照到的內容相對路徑，不改寫 */
export function collectAssetReferences(body: unknown, docDir: string): Set<string> {
  return rewriteAssetUrls(body, docDir, () => undefined)
}

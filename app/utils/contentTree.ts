/**
 * 內容導覽樹的純函式
 *
 * 導覽樹來自 Nuxt Content v3 的 queryCollectionNavigation('content', ['type', 'sortAnchor'])。
 * 資料夾節點是 `page: false` 的虛擬節點；Arthub 的書籍／資料夾介紹檔
 * （type 為 book 或 folder）是該資料夾底下的子節點。
 */
import type { ContentNavigationItem } from '@nuxt/content'
import { sortContentItems } from './contentSort'

export interface ArtiaNavItem extends ContentNavigationItem {
  type?: 'folder' | 'book' | 'page' | string
  sortAnchor?: number[]
  children?: ArtiaNavItem[]
}

/** 是否為資料夾或書籍的介紹檔 */
export const isIntroItem = (item: Pick<ArtiaNavItem, 'type'>): boolean =>
  item.type === 'book' || item.type === 'folder'

/** 資料夾的介紹檔（type 為 book 或 folder 的子節點） */
export const introOf = (node: Pick<ArtiaNavItem, 'children'>): ArtiaNavItem | null =>
  node.children?.find(isIntroItem) ?? null

/**
 * 資料夾的顯示名稱：介紹檔的標題（Arthub 寫的書名／資料夾名）。
 * 導覽樹的資料夾節點是虛擬節點，標題是 Content v3 由資料夾名推出來的（e2e-book → 「E2e Book」），
 * 只有沒有介紹檔時才用它。
 */
export const folderTitle = (node: Pick<ArtiaNavItem, 'title' | 'children'>): string =>
  introOf(node)?.title || node.title

/** 列在清單裡的子節點：介紹檔描述的是資料夾本身，不列成資料夾裡的一項 */
export const listedChildren = (node: Pick<ArtiaNavItem, 'children'>): ArtiaNavItem[] =>
  (node.children ?? []).filter(child => !isIntroItem(child))

/** 標準化路徑：確保以 / 開頭 */
const withLeadingSlash = (path: string): string => (path.startsWith('/') ? path : `/${path}`)

/** 遞迴找出 path 完全相符的節點 */
export function findNavNode(items: ArtiaNavItem[], targetPath: string): ArtiaNavItem | null {
  for (const item of items) {
    if (item.path === targetPath) return item
    if (item.children) {
      const found = findNavNode(item.children, targetPath)
      if (found) return found
    }
  }
  return null
}

/**
 * 依根路徑過濾導覽樹：回傳根節點列出的子節點（根資料夾自己的介紹檔不算）。
 * 沒指定根路徑、或找不到根節點時回傳整棵樹。
 */
export function filterByRootPath(items: ArtiaNavItem[], rootPath?: string): ArtiaNavItem[] {
  if (!rootPath) return items
  const root = findNavNode(items, withLeadingSlash(rootPath))
  if (!root) return items
  return listedChildren(root)
}

/**
 * 找出目標頁面所屬的書：子節點中有 type: book 介紹檔、且目標路徑位於其下的最深資料夾。
 * 回傳的節點 type 標成 book。
 */
export function findBookNode(items: ArtiaNavItem[], targetPath: string): ArtiaNavItem | null {
  for (const item of items) {
    if (!item.children) continue

    const hasBookIntro = item.children.some(child => child.type === 'book')
    if (hasBookIntro && (targetPath === item.path || targetPath.startsWith(`${item.path}/`))) {
      return { ...item, type: 'book' }
    }

    const found = findBookNode(item.children, targetPath)
    if (found) return found
  }
  return null
}

/**
 * 根據書籍介紹檔的路徑找出該書第一頁（依 sortAnchor 排序、排除介紹檔）。
 * 找不到內文頁時回傳介紹檔本身的路徑。
 */
export function findFirstPagePath(navigation: ArtiaNavItem[], bookPath: string): string {
  const parentPath = bookPath.substring(0, bookPath.lastIndexOf('/'))
  if (!parentPath) return bookPath

  const parentNode = findNavNode(navigation, parentPath)
  if (!parentNode?.children) return bookPath

  const pages = listedChildren(parentNode)
  const [first] = sortContentItems(pages)
  return first?.path || bookPath
}

export type ChapterDisplayItem<T extends ChapterSource = ArtiaNavItem> = T & {
  displayTitle: string
  isSubPage: boolean
}

/** 計算顯示標題需要的欄位；title 是 Arthub 寫的標題，空字串代表上一章的續頁 */
export interface ChapterSource {
  path: string
  title?: string
}

/**
 * 為章節計算顯示標題：沒有標題的頁面視為上一章的續頁，
 * 顯示成「上一章標題 (2)」「(3)」…；最前面就沒有標題時顯示「(n)」。
 * chapters 要先依閱讀順序排好。
 */
export function buildChapterDisplayList<T extends ChapterSource>(chapters: T[]): ChapterDisplayItem<T>[] {
  const result: ChapterDisplayItem<T>[] = []
  let lastTitle = ''
  let subPageCount = 0

  for (const chapter of chapters) {
    if (chapter.title) {
      lastTitle = chapter.title
      subPageCount = 0
      result.push({ ...chapter, displayTitle: chapter.title, isSubPage: false })
    } else {
      subPageCount++
      const displayTitle = lastTitle ? `${lastTitle} (${subPageCount + 1})` : `(${subPageCount})`
      result.push({ ...chapter, displayTitle, isSubPage: true })
    }
  }

  return result
}

/** 前後頁的範圍：同一本書（bookCode）；不屬於書的頁面以所在資料夾（dir）為範圍 */
export interface SiblingScope {
  field: 'bookCode' | 'dir'
  value: string
}

export function siblingScope(item: { bookCode?: string; dir?: string } | null | undefined): SiblingScope | null {
  if (item?.bookCode) return { field: 'bookCode', value: item.bookCode }
  if (item?.dir) return { field: 'dir', value: item.dir }
  return null
}

/** 跨書的頁面清單（例如最新內容）算顯示標題需要的欄位 */
export interface ScopedChapterSource extends ChapterSource {
  type?: string
  sortAnchor?: number[]
  bookCode?: string
  dir?: string
}

/**
 * 跨書的頁面清單 → 每頁的顯示標題（路徑 → 顯示標題）。
 * 依前後頁範圍分組、各組照閱讀順序排好，再交給 buildChapterDisplayList，
 * 結果與書籍目錄、上一頁／下一頁一致。沒有範圍的頁面維持自己的標題。
 */
export function chapterDisplayTitles(pages: ScopedChapterSource[]): Map<string, string> {
  const groups = new Map<string, ScopedChapterSource[]>()
  const titles = new Map<string, string>()

  for (const page of pages) {
    const scope = siblingScope(page)
    if (!scope) {
      titles.set(page.path, page.title ?? '')
      continue
    }
    const key = `${scope.field}:${scope.value}`
    groups.set(key, [...(groups.get(key) ?? []), page])
  }

  for (const group of groups.values()) {
    for (const item of buildChapterDisplayList(sortContentItems(group, { filterPages: true }))) {
      titles.set(item.path, item.displayTitle)
    }
  }

  return titles
}

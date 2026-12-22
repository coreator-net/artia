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
 * 依根路徑過濾導覽樹：回傳根節點的子節點。
 * 沒指定根路徑、或找不到根節點時回傳整棵樹。
 */
export function filterByRootPath(items: ArtiaNavItem[], rootPath?: string): ArtiaNavItem[] {
  if (!rootPath) return items
  const root = findNavNode(items, withLeadingSlash(rootPath))
  if (!root) return items
  return root.children ?? []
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

  const pages = parentNode.children.filter(child => !isIntroItem(child))
  const [first] = sortContentItems(pages)
  return first?.path || bookPath
}

export interface ChapterDisplayItem extends ArtiaNavItem {
  displayTitle: string
  isSubPage: boolean
}

/**
 * 為章節計算顯示標題：沒有標題的頁面視為上一章的續頁，
 * 顯示成「上一章標題 (2)」「(3)」…；最前面就沒有標題時顯示「(n)」。
 */
export function buildChapterDisplayList(chapters: ArtiaNavItem[]): ChapterDisplayItem[] {
  const result: ChapterDisplayItem[] = []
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

/**
 * 路由路徑是百分比編碼過的（vue-router），內容路徑則是原字；
 * 比對前先解碼。遇到不合法的編碼就原樣回傳。
 */
export function decodeRoutePath(path: string): string {
  try {
    return decodeURI(path)
  } catch {
    return path
  }
}

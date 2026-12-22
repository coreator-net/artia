/**
 * 內容排序工具
 * 用於 Nuxt Content 的排序邏輯
 */

interface SortableItem {
  path?: string
  title?: string
  type?: string
  /** Arthub 的排序錨點：定寬十進位字串，每 4 個字元一層（見 compareAnchors） */
  sortAnchor?: string
  children?: SortableItem[]
  [key: string]: any
}

interface SortOptions {
  /** 是否優先排序 folder/book 類型 */
  prioritizeFolders?: boolean
  /** 是否遞迴排序子項目 */
  recursive?: boolean
  /** 是否過濾只保留有 sortAnchor 或 type === 'page' 的項目 */
  filterPages?: boolean
}

/**
 * 比較兩個項目的 sortAnchor：逐 UTF-16 code unit 比較字串（ordinal），不轉成數字、不用 localeCompare
 *
 * 錨點是 Arthub 產生的定寬十進位字串，每層固定 4 個字元（Arthub.Core/Models/Page/SortAnchor.cs）。
 * 每層等寬，所以字串比較的結果就等於逐層比數字；短的是長的前綴時短的排前面（例如 "0001" 在 "00010005" 前）。
 * 沒有 sortAnchor 的項目視為空字串，排在任何錨點之前。
 */
export const compareAnchors = (aItem: SortableItem, bItem: SortableItem): number => {
  const a = typeof aItem?.sortAnchor === 'string' ? aItem.sortAnchor : ''
  const b = typeof bItem?.sortAnchor === 'string' ? bItem.sortAnchor : ''
  return a < b ? -1 : a > b ? 1 : 0
}

/**
 * 取得項目的類型權重（用於 folder/book 優先排序）
 */
const getTypeWeight = (item: SortableItem): number => {
  return item.type === 'folder' || item.type === 'book' ? 0 : 1
}

/**
 * 排序內容項目
 * @param items 要排序的項目陣列
 * @param options 排序選項
 * @returns 排序後的項目陣列
 */
export const sortContentItems = <T extends SortableItem>(
  items: T[] = [],
  options: SortOptions = {}
): T[] => {
  const {
    prioritizeFolders = false,
    recursive = false,
    filterPages = false
  } = options

  // 過濾項目（如果需要）
  let itemsToSort = items
  if (filterPages) {
    itemsToSort = items.filter(
      (item) => typeof item?.sortAnchor === 'string' || item?.type === 'page'
    )
  }

  // 排序
  const sorted = [...itemsToSort].sort((a, b) => {
    // 1. 類型權重（folder/book 優先）
    if (prioritizeFolders) {
      const typeDiff = getTypeWeight(a) - getTypeWeight(b)
      if (typeDiff !== 0) return typeDiff
    }

    // 2. sortAnchor 比較
    const anchorDiff = compareAnchors(a, b)
    if (anchorDiff !== 0) return anchorDiff

    // 3. 標題比較
    if (a.title && b.title) return a.title.localeCompare(b.title)
    if (a.title) return -1
    if (b.title) return 1

    // 4. 路徑比較
    return (a.path || '').localeCompare(b.path || '')
  })

  // 遞迴排序子項目（如果需要）
  if (recursive) {
    return sorted.map(item => {
      if (!item.children) {
        return item
      }
      
      // 遞迴時保留所有選項，包括 filterPages
      const sortedChildren = sortContentItems(item.children as T[], options)
      
      return {
        ...item,
        children: sortedChildren.length > 0 ? sortedChildren : undefined,
      }
    }) as T[]
  }

  return sorted
}

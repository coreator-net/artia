/**
 * contentSort：書籍章節、導覽樹的排序規則
 */
import { describe, expect, it } from 'vitest'
import { compareAnchors, sortContentItems } from '../../app/utils/contentSort'

const paths = (items: Array<{ path?: string }>) => items.map(i => i.path)

describe('compareAnchors', () => {
  it('逐位比較 sortAnchor，第一個不同的位數決定先後', () => {
    expect(compareAnchors({ sortAnchor: [1, 2] }, { sortAnchor: [1, 3] })).toBeLessThan(0)
    expect(compareAnchors({ sortAnchor: [2] }, { sortAnchor: [1, 9] })).toBeGreaterThan(0)
  })

  it('長度不同時缺少的位數視為 0：[1] 與 [1, 0] 相等、[1] 排在 [1, 1] 前', () => {
    expect(compareAnchors({ sortAnchor: [1] }, { sortAnchor: [1, 0] })).toBe(0)
    expect(compareAnchors({ sortAnchor: [1] }, { sortAnchor: [1, 1] })).toBeLessThan(0)
  })

  it('沒有 sortAnchor 視為全 0，排在正數錨點之前', () => {
    expect(compareAnchors({}, { sortAnchor: [1] })).toBeLessThan(0)
    expect(compareAnchors({}, {})).toBe(0)
  })
})

describe('sortContentItems', () => {
  it('依 sortAnchor 數值排序，不是字串排序（[10] 在 [2] 之後）', () => {
    const items = [
      { path: '/c', sortAnchor: [10] },
      { path: '/a', sortAnchor: [2] },
      { path: '/b', sortAnchor: [3] },
    ]
    expect(paths(sortContentItems(items))).toEqual(['/a', '/b', '/c'])
  })

  it('錨點相同時依標題排序；有標題的排在沒標題的前面；都沒有標題才比路徑', () => {
    const items = [
      { path: '/z', sortAnchor: [1] },
      { path: '/y', sortAnchor: [1], title: 'B' },
      { path: '/x', sortAnchor: [1], title: 'A' },
      { path: '/w', sortAnchor: [1] },
    ]
    expect(paths(sortContentItems(items))).toEqual(['/x', '/y', '/w', '/z'])
  })

  it('不改動傳入的陣列', () => {
    const items = [{ path: '/b', sortAnchor: [2] }, { path: '/a', sortAnchor: [1] }]
    sortContentItems(items)
    expect(paths(items)).toEqual(['/b', '/a'])
  })

  it('prioritizeFolders：資料夾與書籍一律排在頁面前面，即使錨點比較大', () => {
    const items = [
      { path: '/page', type: 'page', sortAnchor: [1] },
      { path: '/book', type: 'book', sortAnchor: [9] },
      { path: '/folder', type: 'folder', sortAnchor: [5] },
    ]
    expect(paths(sortContentItems(items, { prioritizeFolders: true }))).toEqual(['/folder', '/book', '/page'])
    // 沒開選項時只看錨點
    expect(paths(sortContentItems(items))).toEqual(['/page', '/folder', '/book'])
  })

  it('filterPages：只留下有 sortAnchor 或 type 為 page 的項目', () => {
    const items = [
      { path: '/intro', type: 'book' },
      { path: '/p2', type: 'page' },
      { path: '/p1', type: 'page', sortAnchor: [1] },
      { path: '/folder-with-anchor', type: 'folder', sortAnchor: [0] },
    ]
    // /p2（沒錨點＝全 0）與 /folder-with-anchor（[0]）錨點相同、都沒標題，退回比路徑
    expect(paths(sortContentItems(items, { filterPages: true }))).toEqual(['/folder-with-anchor', '/p2', '/p1'])
  })

  it('recursive：子節點套用同樣的規則；排完為空的子陣列改成 undefined', () => {
    const items = [
      {
        path: '/book',
        sortAnchor: [1],
        children: [
          { path: '/book/2', sortAnchor: [2] },
          { path: '/book/1', sortAnchor: [1] },
        ],
      },
      { path: '/empty', sortAnchor: [2], children: [{ path: '/empty/intro', type: 'book' }] },
    ]
    const sorted = sortContentItems(items, { recursive: true, filterPages: true })
    expect(paths(sorted[0]!.children!)).toEqual(['/book/1', '/book/2'])
    // /empty 的唯一子節點被 filterPages 濾掉，但 /empty 本身有錨點所以保留
    expect(sorted[1]!.path).toBe('/empty')
    expect(sorted[1]!.children).toBeUndefined()
  })

  it('沒有傳入陣列時回傳空陣列', () => {
    expect(sortContentItems()).toEqual([])
  })
})

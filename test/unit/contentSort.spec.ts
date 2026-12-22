/**
 * contentSort：書籍章節、導覽樹的排序規則
 */
import { describe, expect, it } from 'vitest'
import { compareAnchors, sortContentItems } from '../../app/utils/contentSort'

const paths = (items: Array<{ path?: string }>) => items.map(i => i.path)

/** 逐層數字比較（對照組）：每 4 個字元一層，前綴排前面 */
const levelwise = (a: string, b: string): number => {
  const levels = (anchor: string) => anchor.match(/.{4}/g)?.map(Number) ?? []
  const [x, y] = [levels(a), levels(b)]
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    if (x[i] !== y[i]) return x[i]! < y[i]! ? -1 : 1
  }
  return Math.sign(x.length - y.length)
}

const compare = (a?: string, b?: string) => compareAnchors({ sortAnchor: a }, { sortAnchor: b })

describe('compareAnchors', () => {
  it('同一層：字串比較，"0002" 在 "0010" 前（定寬，不會出現 "10" 排在 "2" 前）', () => {
    expect(compare('0002', '0010')).toBe(-1)
    expect(compare('0010', '0002')).toBe(1)
    expect(compare('0002', '0002')).toBe(0)
  })

  it('層數不同：第一個不同的層決定先後，不看長度（"0001" + 9999 仍在 "0002" 前）', () => {
    expect(compare('00019998', '0002')).toBe(-1)
    expect(compare('0003', '000200019998')).toBe(1)
    expect(compare('00020005', '00030001')).toBe(-1)
  })

  it('前綴關係：短的是長的前綴時短的排前面（"0001" 在 "00010001"、"000100010001" 前）', () => {
    expect(compare('0001', '00010001')).toBe(-1)
    expect(compare('00010001', '0001')).toBe(1)
    expect(compare('00010001', '000100010001')).toBe(-1)
  })

  it('沒有 sortAnchor 視為空字串，排在任何錨點之前', () => {
    expect(compare(undefined, '0001')).toBe(-1)
    expect(compare('0001', undefined)).toBe(1)
    expect(compare(undefined, undefined)).toBe(0)
  })

  it('不是 localeCompare：只比 code unit，結果與語系無關', () => {
    // localeCompare 在部分語系會把數字當成一個值或忽略某些字元；ordinal 只比字元碼
    expect(compare('0001', '00010000')).toBe(-1)
    expect(compare('9999', '00009999')).toBe(1)
  })

  it('與逐層數字比較的結果一致（不同層數、前綴、同層各種值）', () => {
    // 固定種子的亂數，失敗時可以重現
    let seed = 20261222
    const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648
    const anchor = () => {
      const depth = 1 + Math.floor(random() * 4)
      return Array.from({ length: depth }, () => String(1 + Math.floor(random() * 9998)).padStart(4, '0')).join('')
    }
    const anchors = Array.from({ length: 300 }, anchor)
    // 刻意加入前綴關係與只差最後一層的組合
    anchors.push('0001', '00010001', '000100010001', '0002', '00019998', '9998', '99980001')
    for (const a of anchors) {
      for (const b of anchors.slice(0, 60)) {
        expect(compare(a, b), `${a} vs ${b}`).toBe(levelwise(a, b))
      }
    }
  })
})

describe('sortContentItems', () => {
  it('依 sortAnchor 排序：定寬字串，"0010" 在 "0002" 之後', () => {
    const items = [
      { path: '/c', sortAnchor: '0010' },
      { path: '/a', sortAnchor: '0002' },
      { path: '/b', sortAnchor: '0003' },
    ]
    expect(paths(sortContentItems(items))).toEqual(['/a', '/b', '/c'])
  })

  it('錨點相同時依標題排序；有標題的排在沒標題的前面；都沒有標題才比路徑', () => {
    const items = [
      { path: '/z', sortAnchor: '0001' },
      { path: '/y', sortAnchor: '0001', title: 'B' },
      { path: '/x', sortAnchor: '0001', title: 'A' },
      { path: '/w', sortAnchor: '0001' },
    ]
    expect(paths(sortContentItems(items))).toEqual(['/x', '/y', '/w', '/z'])
  })

  it('不改動傳入的陣列', () => {
    const items = [{ path: '/b', sortAnchor: '0002' }, { path: '/a', sortAnchor: '0001' }]
    sortContentItems(items)
    expect(paths(items)).toEqual(['/b', '/a'])
  })

  it('prioritizeFolders：資料夾與書籍一律排在頁面前面，即使錨點比較大', () => {
    const items = [
      { path: '/page', type: 'page', sortAnchor: '0001' },
      { path: '/book', type: 'book', sortAnchor: '0009' },
      { path: '/folder', type: 'folder', sortAnchor: '0005' },
    ]
    expect(paths(sortContentItems(items, { prioritizeFolders: true }))).toEqual(['/folder', '/book', '/page'])
    // 沒開選項時只看錨點
    expect(paths(sortContentItems(items))).toEqual(['/page', '/folder', '/book'])
  })

  it('filterPages：只留下有 sortAnchor 或 type 為 page 的項目', () => {
    const items = [
      { path: '/intro', type: 'book' },
      { path: '/p2', type: 'page' },
      { path: '/p1', type: 'page', sortAnchor: '0001' },
      { path: '/folder-with-anchor', type: 'folder', sortAnchor: '0002' },
    ]
    // /p2 沒錨點（空字串）排最前；/folder-with-anchor 有錨點所以留下
    expect(paths(sortContentItems(items, { filterPages: true }))).toEqual(['/p2', '/p1', '/folder-with-anchor'])
  })

  it('recursive：子節點套用同樣的規則；排完為空的子陣列改成 undefined', () => {
    const items = [
      {
        path: '/book',
        sortAnchor: '0001',
        children: [
          { path: '/book/2', sortAnchor: '0002' },
          { path: '/book/1', sortAnchor: '0001' },
        ],
      },
      { path: '/empty', sortAnchor: '0002', children: [{ path: '/empty/intro', type: 'book' }] },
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

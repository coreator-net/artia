/**
 * contentTree：導覽樹（queryCollectionNavigation 的結果）上的查找與章節顯示
 */
import { describe, expect, it } from 'vitest'
import type { ArtiaNavItem } from '../../app/utils/contentTree'
import {
  buildChapterDisplayList,
  chapterDisplayTitles,
  siblingScope,
  filterByRootPath,
  findBookNode,
  findFirstPagePath,
  findNavNode,
  folderTitle,
  introOf,
  isIntroItem,
  listedChildren,
} from '../../app/utils/contentTree'

/**
 * 仿照 Arthub 產生的結構：
 * /content（資料夾，page: false）
 *   _folder 介紹檔（type: folder）
 *   /content/史詩（資料夾）
 *     /content/史詩/書（資料夾）
 *       書的介紹檔（type: book）
 *       第 2 章、第 1 章（type: page，順序故意打亂）
 *   /content/散篇（資料夾，沒有書籍介紹檔）
 */
const nav = (): ArtiaNavItem[] => [
  {
    title: 'Content',
    path: '/content',
    page: false,
    children: [
      { title: '內容', path: '/content/_folder', type: 'folder' },
      {
        title: '史詩',
        path: '/content/史詩',
        page: false,
        children: [
          {
            title: '書',
            path: '/content/史詩/書',
            page: false,
            children: [
              { title: '書的介紹', path: '/content/史詩/書/intro', type: 'book' },
              { title: '第二章', path: '/content/史詩/書/ch2', type: 'page', sortAnchor: '0002' },
              { title: '第一章', path: '/content/史詩/書/ch1', type: 'page', sortAnchor: '0001' },
            ],
          },
        ],
      },
      {
        title: '散篇',
        path: '/content/散篇',
        page: false,
        children: [{ title: '短文', path: '/content/散篇/a', type: 'page' }],
      },
    ],
  },
]

describe('isIntroItem', () => {
  it('只有 book 與 folder 是介紹檔', () => {
    expect(isIntroItem({ type: 'book' })).toBe(true)
    expect(isIntroItem({ type: 'folder' })).toBe(true)
    expect(isIntroItem({ type: 'page' })).toBe(false)
    expect(isIntroItem({})).toBe(false)
  })
})

describe('findNavNode', () => {
  it('遞迴找出路徑完全相符的節點（含中文路徑）', () => {
    expect(findNavNode(nav(), '/content/史詩/書')?.title).toBe('書')
  })

  it('只接受完全相符，前綴不算', () => {
    expect(findNavNode(nav(), '/content/史')).toBeNull()
  })
})

describe('filterByRootPath', () => {
  it('回傳根節點的子節點；根資料夾自己的介紹檔描述的是根本身，不列成一項', () => {
    const result = filterByRootPath(nav(), '/content')
    expect(result.map(i => i.path)).toEqual(['/content/史詩', '/content/散篇'])
  })

  it('根路徑可以省略開頭的 /（.env 裡常寫成 root=content）', () => {
    expect(filterByRootPath(nav(), 'content/史詩').map(i => i.path)).toEqual(['/content/史詩/書'])
  })

  it('沒指定根路徑或找不到根節點時回傳整棵樹', () => {
    const tree = nav()
    expect(filterByRootPath(tree)).toBe(tree)
    expect(filterByRootPath(tree, '/不存在')).toBe(tree)
  })

  it('根節點沒有子節點時回傳空陣列', () => {
    expect(filterByRootPath(nav(), '/content/散篇/a')).toEqual([])
  })
})

describe('findBookNode', () => {
  it('章節頁面找得到所屬的書（子節點中有 type: book 的資料夾），且節點標成 book', () => {
    const book = findBookNode(nav(), '/content/史詩/書/ch2')
    expect(book?.path).toBe('/content/史詩/書')
    expect(book?.type).toBe('book')
  })

  it('書的資料夾路徑本身也算在書內', () => {
    expect(findBookNode(nav(), '/content/史詩/書')?.path).toBe('/content/史詩/書')
  })

  it('不會把路徑前綴相同的兄弟資料夾誤認成同一本書（/書 與 /書2）', () => {
    expect(findBookNode(nav(), '/content/史詩/書2/ch1')).toBeNull()
  })

  it('不屬於任何書的頁面回傳 null', () => {
    expect(findBookNode(nav(), '/content/散篇/a')).toBeNull()
  })

  it('不改動原本的導覽樹節點', () => {
    const tree = nav()
    findBookNode(tree, '/content/史詩/書/ch1')
    expect(findNavNode(tree, '/content/史詩/書')?.type).toBeUndefined()
  })
})

describe('findFirstPagePath', () => {
  it('依 sortAnchor 取書的第一頁，跳過介紹檔', () => {
    expect(findFirstPagePath(nav(), '/content/史詩/書/intro')).toBe('/content/史詩/書/ch1')
  })

  it('書裡沒有內文頁時回傳介紹檔本身', () => {
    const tree: ArtiaNavItem[] = [
      { title: '空書', path: '/b', page: false, children: [{ title: '介紹', path: '/b/intro', type: 'book' }] },
    ]
    expect(findFirstPagePath(tree, '/b/intro')).toBe('/b/intro')
  })

  it('找不到上層資料夾、或介紹檔在根目錄時回傳介紹檔本身', () => {
    expect(findFirstPagePath(nav(), '/不存在/intro')).toBe('/不存在/intro')
    expect(findFirstPagePath(nav(), '/intro')).toBe('/intro')
  })
})

describe('buildChapterDisplayList', () => {
  it('沒有標題的頁面視為上一章的續頁：顯示「上一章 (2)」「(3)」，遇到新標題重新計數', () => {
    const list = buildChapterDisplayList([
      { title: '第一章', path: '/1' },
      { title: '', path: '/1-2' },
      { title: '', path: '/1-3' },
      { title: '第二章', path: '/2' },
      { title: '', path: '/2-2' },
    ])
    expect(list.map(i => [i.displayTitle, i.isSubPage])).toEqual([
      ['第一章', false],
      ['第一章 (2)', true],
      ['第一章 (3)', true],
      ['第二章', false],
      ['第二章 (2)', true],
    ])
  })

  it('最前面就沒有標題時顯示「(1)」「(2)」', () => {
    const list = buildChapterDisplayList([
      { title: '', path: '/a' },
      { title: '', path: '/b' },
    ])
    expect(list.map(i => i.displayTitle)).toEqual(['(1)', '(2)'])
  })

  it('保留原本的欄位（路徑等）', () => {
    const [item] = buildChapterDisplayList([{ title: 'T', path: '/t', sortAnchor: '0003' }])
    expect(item).toMatchObject({ path: '/t', sortAnchor: '0003', displayTitle: 'T' })
  })
})

describe('siblingScope', () => {
  it('屬於書的頁面以整本書（bookCode）為前後頁範圍；否則以所在資料夾（dir）', () => {
    expect(siblingScope({ bookCode: 'b1', dir: '/content/書' })).toEqual({ field: 'bookCode', value: 'b1' })
    expect(siblingScope({ dir: '/content/散篇' })).toEqual({ field: 'dir', value: '/content/散篇' })
  })

  it('兩者都沒有就沒有前後頁', () => {
    expect(siblingScope({})).toBeNull()
    expect(siblingScope(null)).toBeNull()
  })
})

describe('chapterDisplayTitles', () => {
  it('每本書各自排序後計算續頁標題，與書籍目錄、上一頁／下一頁一致', () => {
    const titles = chapterDisplayTitles([
      // 順序打亂、兩本書混在一起（最新內容就是這樣拿到的）
      { path: '/a/2', title: '', type: 'page', bookCode: 'a', sortAnchor: '00015000' },
      { path: '/b/1', title: '序', type: 'page', bookCode: 'b', sortAnchor: '0001' },
      { path: '/a/1', title: '第一章', type: 'page', bookCode: 'a', sortAnchor: '0001' },
      { path: '/b/2', title: '', type: 'page', bookCode: 'b', sortAnchor: '0002' },
      { path: '/a/3', title: '第二章', type: 'page', bookCode: 'a', sortAnchor: '0002' },
    ])
    expect(Object.fromEntries(titles)).toEqual({
      '/a/1': '第一章',
      '/a/2': '第一章 (2)',
      '/a/3': '第二章',
      '/b/1': '序',
      '/b/2': '序 (2)',
    })
  })

  it('不屬於書的頁面以資料夾為範圍；沒有範圍的頁面維持自己的標題', () => {
    const titles = chapterDisplayTitles([
      { path: '/d/1', title: '短文', type: 'page', dir: '/d', sortAnchor: '0001' },
      { path: '/d/2', title: '', type: 'page', dir: '/d', sortAnchor: '0002' },
      { path: '/x', title: '孤頁', type: 'page' },
    ])
    expect(titles.get('/d/2')).toBe('短文 (2)')
    expect(titles.get('/x')).toBe('孤頁')
  })
})

describe('introOf／folderTitle／listedChildren', () => {
  const book = (): ArtiaNavItem => ({
    // 導覽樹的資料夾節點：標題是 Content v3 由資料夾名 e2e-book 推出來的
    title: 'E2e Book',
    path: '/content/e2e-book',
    page: false,
    children: [
      { title: '第一章', path: '/content/e2e-book/1', type: 'page' },
      { title: 'E2E 測試書', path: '/content/e2e-book/_intro', type: 'book' },
    ],
  })

  it('資料夾的名稱是介紹檔的標題（Arthub 寫的書名），不是由資料夾名推出來的字', () => {
    expect(introOf(book())?.path).toBe('/content/e2e-book/_intro')
    expect(folderTitle(book())).toBe('E2E 測試書')
  })

  it('沒有介紹檔（或介紹檔沒有標題）時才用資料夾節點的標題', () => {
    expect(folderTitle({ title: '散篇', children: [{ title: 'a', path: '/a', type: 'page' }] })).toBe('散篇')
    expect(folderTitle({ title: '散篇', children: [{ title: '', path: '/i', type: 'folder' }] })).toBe('散篇')
    expect(introOf({})).toBeNull()
  })

  it('列出的子節點不含介紹檔', () => {
    expect(listedChildren(book()).map(i => i.path)).toEqual(['/content/e2e-book/1'])
    expect(listedChildren({})).toEqual([])
  })
})

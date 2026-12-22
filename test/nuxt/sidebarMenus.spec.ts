/**
 * 側欄的書籍目錄（SidebarBookMenu）與作品導覽（SidebarNav）：
 * 資料來自 queryCollectionNavigation 的導覽樹，資料夾節點是虛擬節點，
 * 標題是 Content v3 由資料夾名推出來的（e2e-book → 「E2e Book」），書名要用介紹檔的標題。
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import SidebarBookMenu from '~/components/layout/SidebarBookMenu.vue'
import SidebarNav from '~/components/layout/SidebarNav.vue'

const { routeState, navigationMock } = vi.hoisted(() => ({
  routeState: { path: '', params: {} as Record<string, unknown> },
  navigationMock: vi.fn(),
}))

mockNuxtImport('useRoute', () => () => routeState)
mockNuxtImport('queryCollectionNavigation', () => navigationMock)

/** 仿 e2e fixture：根資料夾有自己的介紹檔，底下一本書 */
const tree = () => [
  {
    title: 'Content',
    path: '/content',
    page: false,
    children: [
      { title: 'content', path: '/content/_folder.content', type: 'folder' },
      {
        title: 'E2e Book',
        path: '/content/e2e-book',
        page: false,
        children: [
          { title: 'E2E 測試書', path: '/content/e2e-book/_intro.e2e-book', type: 'book' },
          { title: '第一章', path: '/content/e2e-book/0000-0001', type: 'page', sortAnchor: '0001' },
          { title: '', path: '/content/e2e-book/0000-0002', type: 'page', sortAnchor: '00015000' },
          { title: '第二章', path: '/content/e2e-book/0000-0003', type: 'page', sortAnchor: '0002' },
        ],
      },
    ],
  },
]

beforeEach(() => {
  clearNuxtData()
  navigationMock.mockReset()
  const query = { where: vi.fn(() => query), then: (resolve: (v: unknown) => void) => resolve(tree()) }
  navigationMock.mockReturnValue(query)
  routeState.path = '/content/e2e-book/0000-0002'
  routeState.params = { slug: ['content', 'e2e-book', '0000-0002'] }
})

describe('書籍目錄（SidebarBookMenu）', () => {
  it('頂端的書介紹連結顯示書名（介紹檔的標題），不是由資料夾名推出來的「E2e Book」', async () => {
    const wrapper = await mountSuspended(SidebarBookMenu)
    const intro = wrapper.find('a[href="/content/e2e-book/_intro.e2e-book"]')
    expect(intro.text()).toBe('📖 E2E 測試書')
    expect(wrapper.text()).not.toContain('E2e Book')
  })

  it('章節照閱讀順序，續頁顯示「第一章 (2)」並標成目前頁', async () => {
    const wrapper = await mountSuspended(SidebarBookMenu)
    const chapters = wrapper.findAll('a').slice(1)
    expect(chapters.map(a => a.text())).toEqual(['📄 第一章', '• 第一章 (2)', '📄 第二章'])
    expect(chapters[1]!.attributes('aria-current')).toBe('page')
  })
})

describe('作品導覽（SidebarNav）', () => {
  it('資料夾顯示書名（介紹檔的標題）', async () => {
    const wrapper = await mountSuspended(SidebarNav, { props: { rootPath: '/content' } })
    expect(wrapper.find('[class*="sidebar-content-folder-btn"]').text()).toContain('E2E 測試書')
  })

  it('根資料夾自己的介紹檔（📁 content）不列成一項', async () => {
    const wrapper = await mountSuspended(SidebarNav, { props: { rootPath: '/content' } })
    const items = wrapper.findAll('[class*="sidebar-content-list"] > li')
    expect(items).toHaveLength(1)
    expect(wrapper.text()).not.toContain('📁 content')
  })
})

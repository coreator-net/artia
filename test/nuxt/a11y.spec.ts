/**
 * 無障礙：輸入框有 label、只有符號的按鈕有說明文字、展開按鈕有 aria-expanded、
 * 目前頁碼有 aria-current、裝飾用的 emoji 不唸出來
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import RecentContent from '~/components/layout/RecentContent.vue'
import SidebarNavItem from '~/components/layout/SidebarNavItem.vue'
import SidebarBookMenuItem from '~/components/layout/SidebarBookMenuItem.vue'
import Navigation from '~/components/layout/page-content/Navigation.vue'

const { queryCollectionMock } = vi.hoisted(() => ({ queryCollectionMock: vi.fn() }))
mockNuxtImport('queryCollection', () => queryCollectionMock)

function builder(items: unknown[]) {
  const b: Record<string, unknown> = {}
  for (const m of ['where', 'orWhere', 'select', 'order', 'limit']) b[m] = vi.fn(() => b)
  b.all = vi.fn(() => Promise.resolve(items))
  return b
}

beforeEach(() => {
  clearNuxtData()
  queryCollectionMock.mockReset()
  queryCollectionMock.mockReturnValue(builder([
    { path: '/content/a', title: 'A', description: '', modifyTime: '2026-01-01', type: 'page' },
  ]))
})

describe('最新內容（RecentContent）', () => {
  it('搜尋框有對應的 label', async () => {
    const wrapper = await mountSuspended(RecentContent)
    const input = wrapper.find('input[type="search"]')
    expect(wrapper.find(`label[for="${input.attributes('id')}"]`).text()).toBe('搜尋內容')
  })

  it('排序按鈕有說明目前排序的 aria-label，箭頭不唸出來；切換後說明跟著變', async () => {
    const wrapper = await mountSuspended(RecentContent)
    const sort = () => wrapper.find('[class*="recent-sort-btn"]')
    expect(sort().attributes('aria-label')).toBe('排序：最新優先')
    expect(sort().find('[aria-hidden="true"]').text()).toBe('↓')

    await sort().trigger('click')
    expect(sort().attributes('aria-label')).toBe('排序：最舊優先')
    expect(sort().find('[aria-hidden="true"]').text()).toBe('↑')
  })

  it('有輸入時出現的清除按鈕有 aria-label，✕ 不唸出來；搜尋圖示是裝飾', async () => {
    const wrapper = await mountSuspended(RecentContent)
    expect(wrapper.find('[class*="recent-search-icon"]').attributes('aria-hidden')).toBe('true')

    await wrapper.find('input[type="search"]').setValue('關鍵字')
    const clear = wrapper.find('[class*="recent-search-clear"]')
    expect(clear.attributes('aria-label')).toBe('清除搜尋')
    expect(clear.find('[aria-hidden="true"]').text()).toBe('✕')

    await clear.trigger('click')
    expect((wrapper.find('input[type="search"]').element as HTMLInputElement).value).toBe('')
  })
})

describe('側邊導覽的資料夾（SidebarNavItem）', () => {
  const folder = {
    title: '我的書',
    path: '/content/我的書',
    children: [
      { title: '我的書', path: '/content/我的書/介紹', type: 'book' },
      { title: '第一章', path: '/content/我的書/第一章', type: 'page' },
    ],
  }

  it('展開按鈕的 aria-expanded 跟著展開狀態；圖示與 +/− 不唸出來', async () => {
    const collapsed = await mountSuspended(SidebarNavItem, { props: { item: folder, expandedFolders: new Set<string>() } })
    const button = collapsed.find('[class*="sidebar-content-folder-btn"]')
    expect(button.attributes('aria-expanded')).toBe('false')
    expect(button.findAll('[aria-hidden="true"]').map(s => s.text())).toEqual(['📖', '+'])

    await button.trigger('click')
    expect(collapsed.emitted('toggle')).toEqual([['/content/我的書']])

    const expanded = await mountSuspended(SidebarNavItem, { props: { item: folder, expandedFolders: new Set([folder.path]) } })
    expect(expanded.find('[class*="sidebar-content-folder-btn"]').attributes('aria-expanded')).toBe('true')
  })

  it('介紹按鈕（ℹ️）有說明是哪一本的介紹', async () => {
    const wrapper = await mountSuspended(SidebarNavItem, { props: { item: folder, expandedFolders: new Set<string>() } })
    const intro = wrapper.find('[class*="sidebar-content-intro-btn"]')
    expect(intro.attributes('aria-label')).toBe('查看介紹：我的書')
    expect(intro.find('[aria-hidden="true"]').text()).toBe('ℹ️')
  })

  it('單一頁面的連結：圖示不唸出來', async () => {
    const wrapper = await mountSuspended(SidebarNavItem, {
      props: { item: { title: '第一章', path: '/content/a', type: 'page' }, expandedFolders: new Set<string>() },
    })
    const link = wrapper.find('a')
    expect(link.find('[aria-hidden="true"]').text()).toBe('📄')
    expect(link.text()).toContain('第一章')
  })
})

describe('章節目錄的資料夾（SidebarBookMenuItem）', () => {
  it('展開按鈕有 aria-expanded；目前這一章有 aria-current', async () => {
    const group = { title: '第一部', path: '/b/1', children: [{ title: '第一章', path: '/b/1/1', type: 'page' }] }
    const collapsed = await mountSuspended(SidebarBookMenuItem, {
      props: { item: group, currentPath: '/b/1/1', expandedFolders: new Set<string>() },
    })
    expect(collapsed.find('button').attributes('aria-expanded')).toBe('false')

    const expanded = await mountSuspended(SidebarBookMenuItem, {
      props: { item: group, currentPath: '/b/1/1', expandedFolders: new Set(['/b/1']) },
    })
    expect(expanded.find('button').attributes('aria-expanded')).toBe('true')
    expect(expanded.find('a').attributes('aria-current')).toBe('page')
  })
})

describe('前後頁導覽（Navigation）', () => {
  const siblings = Array.from({ length: 6 }, (_, i) => ({ path: `/c/${i + 1}`, displayTitle: `第${i + 1}章` }))

  it('只有目前的頁碼有 aria-current="page"；省略號與箭頭不唸出來', async () => {
    const wrapper = await mountSuspended(Navigation, { props: { siblings, currentPath: '/c/3' } })

    const current = wrapper.findAll('[aria-current]')
    expect(current).toHaveLength(1)
    expect(current[0]!.attributes('aria-current')).toBe('page')
    expect(current[0]!.text()).toBe('3')
    expect(current[0]!.attributes('aria-label')).toBe('第 3 頁 第3章')

    expect(wrapper.findAll('[class*="page-ellipsis"]').every(e => e.attributes('aria-hidden') === 'true')).toBe(true)
    expect(wrapper.find('[class*="page-pagination-prev"] [aria-hidden="true"]').text()).toBe('←')
    expect(wrapper.find('nav').attributes('aria-label')).toBe('頁面導覽')
  })
})

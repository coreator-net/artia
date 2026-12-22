/**
 * 地標與標題（axe 的 region、landmark-unique、page-has-heading-one、heading-order）：
 * - 側欄是有名稱的 complementary 地標（名稱就是它的標題），裡面的 nav 也有名稱
 * - 側欄、頁尾的區塊標題是 h2（頁面只有一個 h1：頁名）
 * - 首頁主視覺的按鈕不是 nav 地標
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import SidebarBookMenu from '~/components/layout/SidebarBookMenu.vue'
import SidebarNav from '~/components/layout/SidebarNav.vue'
import TableOfContents from '~/components/layout/TableOfContents.vue'
import HistoryTimeline from '~/components/layout/HistoryTimeline.vue'
import SidebarAuthor from '~/components/layout/SidebarAuthor.vue'
import HeroSection from '~/components/layout/HeroSection.vue'
import TheFooter from '~/components/layout/TheFooter.vue'

const { routeState, navigationMock, fetchMock } = vi.hoisted(() => ({
  routeState: { path: '/content/書/1', fullPath: '/content/書/1', params: { slug: ['content', '書', '1'] } as Record<string, unknown> },
  navigationMock: vi.fn(),
  fetchMock: vi.fn(),
}))
mockNuxtImport('useRoute', () => () => routeState)
mockNuxtImport('queryCollectionNavigation', () => navigationMock)
mockNuxtImport('$fetch', () => fetchMock)

const tree = [{
  title: 'Content', path: '/content', children: [{
    title: '書', path: '/content/書', children: [
      { title: '我的書', path: '/content/書/_intro', type: 'book' },
      { title: '第一章', path: '/content/書/1', type: 'page', sortAnchor: '0001' },
    ],
  }],
}]

beforeEach(() => {
  clearNuxtData()
  const query = { where: vi.fn(() => query), then: (resolve: (v: unknown) => void) => resolve(tree) }
  navigationMock.mockReturnValue(query)
  fetchMock.mockResolvedValue({ path: '/content/書/1', title: '第一章', body: { type: 'minimark', value: [], toc: { links: [{ id: 'a', depth: 2, text: '段落' }] } }, historyRecords: [] })
})

/** aside 的名稱：aria-labelledby 指到的元素文字 */
const asideName = (wrapper: VueWrapper) => {
  const aside = wrapper.find('aside')
  return wrapper.find(`#${aside.attributes('aria-labelledby')}`).text()
}

describe('側欄是有名稱的地標，標題是 h2', () => {
  it.each([
    ['書籍目錄', SidebarBookMenu, '章節目錄'],
    ['作品導覽', SidebarNav, '內容清單'],
    ['目錄', TableOfContents, '目錄'],
    ['歷史', HistoryTimeline, '歷史記錄'],
  ] as const)('%s', async (_, component, title) => {
    const wrapper = await mountSuspended(component)
    expect(asideName(wrapper)).toBe(title)
    expect(wrapper.find('h2').text()).toBe(title)
    expect(wrapper.find('h3').exists()).toBe(false)
    const nav = wrapper.find('nav')
    if (nav.exists()) expect(nav.attributes('aria-labelledby')).toBe(wrapper.find('aside').attributes('aria-labelledby'))
  })

  it('作者：名稱是作者名；沒設定名字時是「作者」', async () => {
    const author = useAppConfig().site.author
    const name = author.name
    author.name = '梗'
    expect((await mountSuspended(SidebarAuthor)).find('aside').attributes('aria-label')).toBe('梗')
    author.name = ''
    const unnamed = await mountSuspended(SidebarAuthor)
    expect(unnamed.find('aside').attributes('aria-label')).toBe('作者')
    expect(unnamed.find('h2').exists()).toBe(false)
    author.name = name
  })
})

describe('其他', () => {
  it('首頁主視覺的按鈕列不是 nav 地標', async () => {
    const wrapper = await mountSuspended(HeroSection)
    expect(wrapper.find('nav').exists()).toBe(false)
  })

  it('頁尾的區塊標題是 h2（不從 h1 跳到 h4）', async () => {
    const site = useAppConfig().site
    const enabled = site.contact.enabled
    site.contact.enabled = true
    const wrapper = await mountSuspended(TheFooter)
    expect(wrapper.find('h2').exists()).toBe(true)
    expect(wrapper.find('h4').exists()).toBe(false)
    site.contact.enabled = enabled
  })
})

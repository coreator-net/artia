/**
 * 作品清單頁（/works）：首頁「探索作品」的目的地，列出所有已發布的書，連到書的第一頁
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import WorksPage from '~/pages/works.vue'
import FeaturedBooks from '~/components/layout/FeaturedBooks.vue'

const { queryCollectionMock, navigationMock } = vi.hoisted(() => ({
  queryCollectionMock: vi.fn(),
  navigationMock: vi.fn(),
}))
mockNuxtImport('queryCollection', () => queryCollectionMock)
mockNuxtImport('queryCollectionNavigation', () => navigationMock)

function builder(items: unknown[]) {
  const b: Record<string, unknown> = {}
  for (const m of ['where', 'orWhere', 'select', 'order', 'limit']) b[m] = vi.fn(() => b)
  b.all = vi.fn(() => Promise.resolve(items))
  return b
}

function navigation(tree: unknown[]) {
  const query = { where: vi.fn(() => query), then: (resolve: (v: unknown) => void) => resolve(tree) }
  navigationMock.mockReturnValue(query)
}

beforeEach(() => {
  clearNuxtData()
  queryCollectionMock.mockReset()
  navigationMock.mockReset()
})

describe('作品清單頁', () => {
  it('頁名是 h1；每本書一張卡片，連到書的第一頁', async () => {
    queryCollectionMock.mockReturnValue(builder([
      { path: '/content/書/_intro', title: '我的書', description: '', modifyTime: '2026-03-01T00:00:00Z', bookCode: 'b' },
    ]))
    navigation([{
      title: 'Content', path: '/content', children: [{
        title: '書', path: '/content/書', children: [
          { title: '我的書', path: '/content/書/_intro', type: 'book' },
          { title: '第一章', path: '/content/書/1', type: 'page', sortAnchor: '0001' },
        ],
      }],
    }])
    const wrapper = await mountSuspended(WorksPage)
    expect(wrapper.find('h1').text()).toBe('所有作品')
    const cards = wrapper.findAll('li a')
    expect(cards).toHaveLength(1)
    expect(cards[0]!.attributes('href')).toBe('/content/書/1')
    expect(cards[0]!.text()).toContain('我的書')
  })

  it('卡片連結的名稱從書名開始（頭像字是裝飾、不是 figcaption）；書名在 h1 底下是 h2', async () => {
    queryCollectionMock.mockReturnValue(builder([
      { path: '/content/書/_intro', title: 'E2E 測試書', description: '一本書', modifyTime: '2026-03-01T00:00:00Z', bookCode: 'b' },
    ]))
    navigation([])
    const wrapper = await mountSuspended(WorksPage)
    const link = wrapper.find('li a')
    // 可存取名稱 = 連結裡沒被 aria-hidden 藏起來的文字
    const avatar = link.find('[class*="card-avatar"]')
    expect(avatar.attributes('aria-hidden')).toBe('true')
    expect(link.text().replace(avatar.text(), '').trim()).toMatch(/^E2E 測試書/)
    expect(link.text()).toContain('一本書')
    expect(wrapper.find('figure').exists()).toBe(false)
    expect(link.find('h2').text()).toBe('E2E 測試書')
  })

  it('還沒有作品時說明沒有作品', async () => {
    queryCollectionMock.mockReturnValue(builder([]))
    navigation([])
    const wrapper = await mountSuspended(WorksPage)
    expect(wrapper.find('ul').exists()).toBe(false)
    expect(wrapper.text()).toContain('目前還沒有作品。')
  })
})

describe('精選作品（FeaturedBooks）', () => {
  it('與作品清單頁共用卡片：連到第一頁', async () => {
    queryCollectionMock.mockReturnValue(builder([
      { path: '/content/書/_intro', title: '我的書', description: '', modifyTime: '2026-03-01T00:00:00Z', bookCode: 'b' },
    ]))
    navigation([{ title: '書', path: '/content/書', children: [
      { title: '我的書', path: '/content/書/_intro', type: 'book' },
      { title: '第一章', path: '/content/書/1', type: 'page', sortAnchor: '0001' },
    ] }])
    const wrapper = await mountSuspended(FeaturedBooks)
    const link = wrapper.find('li a')
    expect(link.attributes('href')).toBe('/content/書/1')
    // 精選作品在 h2 區塊底下，書名是 h3；區塊是以標題命名的地標
    expect(link.find('h3').text()).toBe('我的書')
    const section = wrapper.find('section')
    expect(wrapper.find(`#${section.attributes('aria-labelledby')}`).text()).toBe(wrapper.find('h2').text())
  })
})

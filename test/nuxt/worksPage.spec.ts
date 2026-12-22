/**
 * 作品清單頁（/works）：首頁「探索作品」的目的地，列出所有已發布的書，連到書的第一頁
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import WorksPage from '~/pages/works.vue'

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
          { title: '第一章', path: '/content/書/1', type: 'page', sortAnchor: [1] },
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

  it('還沒有作品時說明沒有作品', async () => {
    queryCollectionMock.mockReturnValue(builder([]))
    navigation([])
    const wrapper = await mountSuspended(WorksPage)
    expect(wrapper.find('ul').exists()).toBe(false)
    expect(wrapper.text()).toContain('目前還沒有作品。')
  })
})

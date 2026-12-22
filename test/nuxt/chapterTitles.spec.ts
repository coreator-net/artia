/**
 * 續頁的顯示標題：Arthub 用空標題表示「上一章的續頁」，
 * 書籍目錄、上一頁／下一頁、最新內容都要顯示成「上一章 (2)」，不能是空的，也不能是檔名推出來的字。
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import PageContent from '~/components/layout/page-content/index.vue'
import RecentContent from '~/components/layout/RecentContent.vue'

const { routeState, queryCollectionMock, fetchMock } = vi.hoisted(() => ({
  routeState: { path: '', params: {} as Record<string, unknown> },
  queryCollectionMock: vi.fn(),
  fetchMock: vi.fn(),
}))

mockNuxtImport('useRoute', () => () => routeState)
mockNuxtImport('queryCollection', () => queryCollectionMock)
mockNuxtImport('$fetch', () => fetchMock)

function builder(items: unknown[]) {
  const b: Record<string, unknown> = {}
  for (const m of ['where', 'orWhere', 'select', 'order', 'limit']) b[m] = vi.fn(() => b)
  b.all = vi.fn(() => Promise.resolve(items))
  return b
}

/** 同一本書的三頁（順序打亂）：第一章、第一章的續頁、第二章 */
const bookPages = [
  { path: '/content/書/3', title: '第二章', type: 'page', bookCode: 'book', sortAnchor: '0002', modifyTime: '2026-03-04T00:00:00Z', description: '' },
  { path: '/content/書/2', title: '', type: 'page', bookCode: 'book', sortAnchor: '00015000', modifyTime: '2026-03-02T00:00:00Z', description: '' },
  { path: '/content/書/1', title: '第一章', type: 'page', bookCode: 'book', sortAnchor: '0001', modifyTime: '2026-03-03T00:00:00Z', description: '' },
]

beforeEach(() => {
  clearNuxtData()
  fetchMock.mockReset()
  queryCollectionMock.mockReset()
  queryCollectionMock.mockImplementation(() => builder(bookPages))
})

describe('閱讀頁的上一頁／下一頁', () => {
  it('續頁兩旁的連結：上一頁是「第一章」；在第二章時上一頁是「第一章 (2)」', async () => {
    routeState.path = '/content/書/3'
    routeState.params = { slug: ['content', '書', '3'] }
    fetchMock.mockResolvedValue({ ...bookPages[0], body: { type: 'minimark', value: [] } })

    const wrapper = await mountSuspended(PageContent)
    expect(wrapper.find('[class*="page-pagination-prev"]').text()).toBe('← 第一章 (2)')
    expect(wrapper.find('a[aria-label^="第 2 頁"]').attributes('aria-label')).toContain('第一章 (2)')
  })
})

describe('閱讀頁的頁名（h1）', () => {
  it('內文上方以 h1 顯示頁名；續頁是「第一章 (2)」', async () => {
    routeState.path = '/content/書/2'
    routeState.params = { slug: ['content', '書', '2'] }
    fetchMock.mockResolvedValue({ ...bookPages[1], body: { type: 'minimark', value: [] } })

    const wrapper = await mountSuspended(PageContent)
    const headings = wrapper.findAll('h1')
    expect(headings.map(h => h.text())).toEqual(['第一章 (2)'])
  })

  it('受保護頁在解鎖前只顯示頁名，不顯示內文', async () => {
    routeState.path = '/content/書/1'
    routeState.params = { slug: ['content', '書', '1'] }
    fetchMock.mockResolvedValue({ ...bookPages[2], body: null, _protected: true, _passwordRequired: true })

    const wrapper = await mountSuspended(PageContent)
    expect(wrapper.find('h1').text()).toBe('第一章')
    expect(wrapper.find('[class*="content-renderer"]').exists()).toBe(false)
  })
})

describe('最新內容', () => {
  it('續頁顯示成「第一章 (2)」，跨書清單也照該書的閱讀順序計算', async () => {
    const wrapper = await mountSuspended(RecentContent)
    const titles = wrapper.findAll('[class*="recent-item-title"]').map(h => h.text())
    // 依修改時間新到舊：第二章、第一章、續頁
    expect(titles).toEqual(['第二章', '第一章', '第一章 (2)'])
  })
})

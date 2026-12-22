/**
 * 介面文字跟著語系走：切到 en 時，頁尾、目錄、側邊導覽的空狀態都是英文
 * （預設語系 zh-TW 的畫面在各元件自己的測試裡已經釘住）
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import TheFooter from '~/components/layout/TheFooter.vue'
import TableOfContents from '~/components/layout/TableOfContents.vue'
import SidebarNav from '~/components/layout/SidebarNav.vue'

const { fetchMock, navigationMock } = vi.hoisted(() => ({
  fetchMock: vi.fn(),
  navigationMock: vi.fn(),
}))

mockNuxtImport('$fetch', () => fetchMock)
mockNuxtImport('queryCollectionNavigation', () => navigationMock)

// mountSuspended 每次都會導到指定路由（預設 /），語系跟著路由走，所以用 /en 開頭的路由掛載
const en = { route: '/en' }

beforeEach(() => {
  clearNuxtData()
})

afterEach(async () => {
  await useNuxtApp().$i18n.setLocale('zh-TW')
})

describe('英文介面', () => {
  it('頁尾', async () => {
    const site = useAppConfig().site
    const { body } = site.about
    const { enabled, effectiveDate } = site.terms
    site.about.body = 'About this site'
    Object.assign(site.terms, { enabled: true, effectiveDate: '2026-01-01' })
    try {
      const wrapper = await mountSuspended(TheFooter, en)
      expect(wrapper.find('h2').text()).toBe('About')
      expect(wrapper.findAll('ul a').map(a => a.text())).toEqual(['About', 'Terms of use'])
    } finally {
      site.about.body = body
      Object.assign(site.terms, { enabled, effectiveDate })
    }
  })

  it('目錄：標題與空狀態', async () => {
    fetchMock.mockResolvedValue({ path: '/a', title: 'A', body: null })
    const wrapper = await mountSuspended(TableOfContents, en)
    expect(wrapper.find('h2').text()).toBe('Contents')
    expect(wrapper.text()).toContain('This page has no table of contents')
  })

  it('側邊導覽沒有內容：只顯示空狀態，不出現除錯字串', async () => {
    navigationMock.mockReturnValue({ where: () => ({ where: () => Promise.resolve([]) }) })
    const wrapper = await mountSuspended(SidebarNav, en)
    expect(wrapper.text()).toContain('No content yet')
    expect(wrapper.text()).not.toContain('navigation:')
    expect(wrapper.text()).not.toContain('length')
  })
})

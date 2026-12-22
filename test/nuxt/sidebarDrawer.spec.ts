/**
 * 窄螢幕的側欄開關（SidebarDrawer）：揭露式面板，鍵盤可操作、Esc 收起並把焦點還給按鈕、換頁收起
 * （與頁首手機選單同一套做法，見 header.spec）
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import SidebarDrawer from '~/components/layout/SidebarDrawer.vue'
import type { SiteConfig } from '#shared/types/siteConfig'

const { holder, navigationMock, fetchMock } = vi.hoisted(() => ({
  holder: { route: null as unknown as { path: string; fullPath: string; params: Record<string, unknown> } },
  navigationMock: vi.fn(),
  fetchMock: vi.fn(),
}))
mockNuxtImport('useRoute', () => () => holder.route)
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

let wrapper: VueWrapper | undefined
let layout: SiteConfig['layout']

beforeEach(() => {
  clearNuxtData()
  // 換頁要觸發元件的 watch，路由要是 reactive
  holder.route = reactive({ path: '/content/書/1', fullPath: '/content/書/1', params: { slug: ['content', '書', '1'] } })
  layout = JSON.parse(JSON.stringify(useAppConfig().site.layout))
  const query = { where: vi.fn(() => query), then: (resolve: (v: unknown) => void) => resolve(tree) }
  navigationMock.mockReturnValue(query)
  fetchMock.mockResolvedValue({ path: '/content/書/1', title: '第一章', body: { type: 'minimark', value: [], toc: { links: [] } }, historyRecords: [] })
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  Object.assign(useAppConfig().site.layout, layout)
})

const mountDrawer = async (page: 'home' | 'read' = 'read') => {
  wrapper = await mountSuspended(SidebarDrawer, { props: { page }, attachTo: document.body })
  return wrapper
}
const button = (w: VueWrapper) => w.find('button[aria-controls]')
const panel = (w: VueWrapper) => w.find(`#${button(w).attributes('aria-controls')}`)

describe('SidebarDrawer', () => {
  it('一開始收起；按鈕有文字與 aria-expanded', async () => {
    const w = await mountDrawer()
    expect(button(w).text()).toContain('章節、目錄與歷史')
    expect(button(w).attributes('aria-expanded')).toBe('false')
    expect(panel(w).exists()).toBe(false)
  })

  it('打開後面板裡有左右兩側的區塊（書籍目錄、目錄、歷史），焦點移進面板', async () => {
    const w = await mountDrawer()
    await button(w).trigger('click')
    await flushPromises()
    expect(button(w).attributes('aria-expanded')).toBe('true')
    expect(panel(w).findAll('aside h2').map(h => h.text())).toEqual(['章節目錄', '目錄', '歷史記錄'])
    // 區塊是非同步載入的：焦點在面板本身或面板裡第一個連結，下一個 Tab 都會進到面板的連結
    expect(panel(w).element.contains(document.activeElement)).toBe(true)
    expect(panel(w).attributes('tabindex')).toBe('-1')
  })

  it('Esc 收起並把焦點還給按鈕', async () => {
    const w = await mountDrawer()
    await button(w).trigger('click')
    await flushPromises()
    await panel(w).trigger('keydown', { key: 'Escape' })
    expect(panel(w).exists()).toBe(false)
    expect(document.activeElement).toBe(button(w).element)
  })

  it('再按一次按鈕收起；換頁後收起', async () => {
    const w = await mountDrawer()
    await button(w).trigger('click')
    await button(w).trigger('click')
    expect(panel(w).exists()).toBe(false)

    await button(w).trigger('click')
    holder.route.fullPath = '/content/書/2'
    await nextTick()
    expect(panel(w).exists()).toBe(false)
  })

  it('首頁：按鈕寫「作品導覽與作者」', async () => {
    const w = await mountDrawer('home')
    expect(button(w).text()).toContain('作品導覽與作者')
  })

  it('窄螢幕照常顯示的區塊（精選作品）不放進面板，免得出現兩次', async () => {
    useAppConfig().site.layout.home = [
      { kind: 'author', area: 'right', visible: true },
      { kind: 'featured', area: 'right', visible: true },
    ]
    const w = await mountDrawer('home')
    await button(w).trigger('click')
    await flushPromises()
    expect(panel(w).find('[class*="sidebar-author"]').exists()).toBe(true)
    expect(panel(w).find('[class*="featured-section"]').exists()).toBe(false)
  })

  // 側欄類的區塊放在上方／中間／下方時，主題 CSS 一樣在窄螢幕把它收起來；不放進面板的話就完全看不到
  it('放在上方、中間、下方的側欄類區塊也放進面板，照上→中→下的位置排', async () => {
    useAppConfig().site.layout.home = [
      { kind: 'history', area: 'bottom', visible: true },
      { kind: 'author', area: 'top', visible: true },
      { kind: 'navigation', area: 'center', visible: true },
    ]
    const w = await mountDrawer('home')
    await button(w).trigger('click')
    await flushPromises()
    const kinds = panel(w).findAll('aside').map(el => el.classes().find(c => c.startsWith('artia-sidebar-')))
    expect(kinds).toEqual([
      'artia-sidebar-author-theme-classic',
      'artia-sidebar-content-theme-classic',
      'artia-sidebar-history-theme-classic',
    ])
  })

  it('閱讀頁只有放在上方的目錄時也有按鈕', async () => {
    useAppConfig().site.layout.read = [{ kind: 'toc', area: 'top', visible: true }]
    const w = await mountDrawer()
    await button(w).trigger('click')
    await flushPromises()
    expect(panel(w).find('[class*="sidebar-toc"]').exists()).toBe(true)
  })

  it('沒有任何會收起來的區塊時不顯示', async () => {
    useAppConfig().site.layout.read = []
    expect((await mountDrawer()).find('button').exists()).toBe(false)
    wrapper?.unmount()
    useAppConfig().site.layout.home = [
      { kind: 'featured', area: 'right', visible: true },
      { kind: 'hero', area: 'top', visible: true },
      { kind: 'author', area: 'left', visible: false },
    ]
    expect((await mountDrawer('home')).find('button').exists()).toBe(false)
  })
})

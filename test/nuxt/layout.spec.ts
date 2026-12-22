/**
 * 佈局設定（useArtiaLayout）與佈局插槽（LayoutSlot）
 * 來源是 site.config.json 的 layout.home／layout.read（陣列順序就是顯示順序）與 navigation
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import LayoutSlot from '~/components/layout/LayoutSlot.vue'
import HomePage from '~/pages/index.vue'
import type { SiteConfig } from '#shared/types/siteConfig'

const site = () => useAppConfig().site
let original: Pick<SiteConfig, 'layout' | 'navigation'>

beforeEach(() => {
  original = structuredClone({ layout: toRaw(site().layout), navigation: toRaw(site().navigation) })
})

afterEach(() => {
  Object.assign(site().layout, original.layout)
  Object.assign(site().navigation, original.navigation)
})

describe('useArtiaLayout', () => {
  it('依 area 分組、照陣列順序；visible: false 的不顯示', () => {
    site().layout.home = [
      { kind: 'author', area: 'left', visible: true },
      { kind: 'hero', area: 'center', visible: true },
      { kind: 'navigation', area: 'left', visible: true },
      { kind: 'recent', area: 'center', visible: false },
    ]
    const { getSlotSections, isSlotEnabled } = useArtiaLayout()

    expect(getSlotSections('home', 'left').map(s => s.type)).toEqual(['author', 'navigation'])
    expect(getSlotSections('home', 'center').map(s => s.type)).toEqual(['hero'])
    expect(isSlotEnabled('home', 'right')).toBe(false)
  })

  it('作品導覽帶著 navigation.root／title；其他區塊沒有參數', () => {
    site().layout.home = [
      { kind: 'navigation', area: 'left', visible: true },
      { kind: 'author', area: 'left', visible: true },
    ]
    Object.assign(site().navigation, { root: '/content', title: '所有作品' })
    const { getSlotSections } = useArtiaLayout()
    expect(getSlotSections('home', 'left')).toEqual([
      { type: 'navigation', props: { root: '/content', title: '所有作品' } },
      { type: 'author', props: {} },
    ])
  })

  it('導覽標題可分語系，換成目前語系的字', () => {
    site().layout.home = [{ kind: 'navigation', area: 'left', visible: true }]
    Object.assign(site().navigation, { root: '', title: { 'zh-TW': '作品', en: 'Works' } })
    const { getSlotSections } = useArtiaLayout()
    expect(getSlotSections('home', 'left')[0]!.props.title).toBe('作品')
  })

  it('某一側全部收起來時，該側邊欄停用', () => {
    site().layout.read = [
      { kind: 'bookmenu', area: 'left', visible: false },
      { kind: 'toc', area: 'right', visible: true },
    ]
    const { hasLeftSidebar, hasRightSidebar } = useArtiaLayout()
    expect(hasLeftSidebar('read')).toBe(false)
    expect(hasRightSidebar('read')).toBe(true)
  })

  it('首頁與閱讀頁各自獨立', () => {
    site().layout.home = []
    site().layout.read = [{ kind: 'toc', area: 'left', visible: true }]
    const { isSlotEnabled } = useArtiaLayout()
    expect(isSlotEnabled('home', 'left')).toBe(false)
    expect(isSlotEnabled('read', 'left')).toBe(true)
  })

  it('預設設定（site.config.json）：首頁左導覽、中間 hero＋recent、右作者＋精選；閱讀頁左章節、右目錄＋歷史', () => {
    const { getSlotSections } = useArtiaLayout()
    const types = (page: 'home' | 'read', area: 'left' | 'center' | 'right') => getSlotSections(page, area).map(s => s.type)
    expect(types('home', 'left')).toEqual(['navigation'])
    expect(types('home', 'center')).toEqual(['hero', 'recent'])
    expect(types('home', 'right')).toEqual(['author', 'featured'])
    expect(types('read', 'left')).toEqual(['bookmenu'])
    expect(types('read', 'right')).toEqual(['toc', 'history'])
  })
})

describe('LayoutSlot', () => {
  const stubs = {
    LayoutSidebarNav: { props: ['rootPath', 'title'], template: '<div class="stub-nav">{{ rootPath }}|{{ title }}</div>' },
    LayoutSidebarAuthor: { template: '<div class="stub-author" />' },
    LayoutHeroSection: { template: '<div class="stub-hero" />' },
    LayoutRecentContent: { template: '<div class="stub-recent" />' },
  }

  it('依設定順序渲染元件，並把導覽的參數傳給元件', async () => {
    site().layout.home = [
      { kind: 'author', area: 'left', visible: true },
      { kind: 'navigation', area: 'left', visible: true },
    ]
    Object.assign(site().navigation, { root: '/content', title: '導覽' })
    const wrapper = await mountSuspended(LayoutSlot, { props: { page: 'home', position: 'left' }, global: { stubs } })

    const rendered = wrapper.findAll('.stub-author, .stub-nav').map(el => el.classes()[0])
    expect(rendered).toEqual(['stub-author', 'stub-nav'])
    expect(wrapper.find('.stub-nav').text()).toBe('/content|導覽')
  })

  it('左右欄固定寬度，避免內容撐開側邊欄', async () => {
    site().layout.home = [{ kind: 'author', area: 'left', visible: true }]
    const wrapper = await mountSuspended(LayoutSlot, { props: { page: 'home', position: 'left' }, global: { stubs } })
    expect(wrapper.find('div').classes()).toEqual(expect.arrayContaining(['w-56', 'shrink-0']))
  })

  it('中間欄撐滿寬度；多個元件包在同一個根節點裡（上下排而不是左右排）', async () => {
    site().layout.home = [
      { kind: 'hero', area: 'center', visible: true },
      { kind: 'recent', area: 'center', visible: true },
    ]
    const wrapper = await mountSuspended(LayoutSlot, { props: { page: 'home', position: 'center' }, global: { stubs } })
    const root = wrapper.find('div')
    expect(root.classes()).toContain('w-full')
    expect(root.element.children).toHaveLength(2)
  })
})

// 首頁本身不放任何區塊，全部由 layouts/home.vue 照 layout.home 擺。
// 以前中間沒有可見的區塊時，首頁會自己補上 hero／精選／最新內容：收起來的區塊跑出來、放在別的位置的重複出現，
// "home": [] 也不是空的首頁（docs/LAYOUT.md 說「代表首頁不放任何區塊」）
describe('首頁（pages/index.vue）', () => {
  const stubs = {
    LayoutHeroSection: { template: '<div class="stub-hero" />' },
    LayoutRecentContent: { template: '<div class="stub-recent" />' },
    LayoutFeaturedBooks: { template: '<div class="stub-featured" />' },
  }
  const rendered = async () => {
    const wrapper = await mountSuspended(HomePage, { global: { stubs } })
    return wrapper.findAll('.stub-hero, .stub-recent, .stub-featured').map(el => el.classes()[0])
  }

  it('中間唯一的區塊收起來時，不自己補上預設區塊', async () => {
    site().layout.home = [
      { kind: 'hero', area: 'top', visible: true },
      { kind: 'featured', area: 'left', visible: true },
      { kind: 'recent', area: 'center', visible: false },
    ]
    expect(await rendered()).toEqual([])
  })

  it('"home": [] 的首頁是空的', async () => {
    site().layout.home = []
    expect(await rendered()).toEqual([])
  })

  it('中間有區塊時也不重複畫（中間的區塊由版面的 LayoutSlot 畫）', async () => {
    site().layout.home = [{ kind: 'hero', area: 'center', visible: true }]
    expect(await rendered()).toEqual([])
  })
})

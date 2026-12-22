/**
 * 佈局設定（useArtiaLayout）與佈局插槽（LayoutSlot）
 * 設定字串格式：元件[:key=value;key=value]，多個元件以逗號分隔
 */
import { afterEach, describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import LayoutSlot from '~/components/layout/LayoutSlot.vue'

const setSlot = (key: string, value: string) => {
  (useRuntimeConfig().public as Record<string, unknown>)[key] = value
}

afterEach(() => {
  setSlot('layoutHomeLeft', '')
  setSlot('layoutReadCenter', '')
})

describe('useArtiaLayout', () => {
  it('解析多個元件與參數；布林字串轉成布林；無效名稱與 none 略過', () => {
    setSlot('layoutHomeLeft', 'navigation:root=/content;title=導覽;hideEmptyTitle=true, Author ,none,bogus')
    const { getParsedSlotConfigs, getSlotComponents, isSlotEnabled } = useArtiaLayout()

    expect(getParsedSlotConfigs('home', 'left')).toEqual([
      { type: 'navigation', props: { root: '/content', title: '導覽', hideEmptyTitle: true } },
      { type: 'author', props: {} },
    ])
    expect(getSlotComponents('home', 'left')).toEqual(['LayoutSidebarNav', 'LayoutSidebarAuthor'])
    expect(isSlotEnabled('home', 'left')).toBe(true)
  })

  it('沒設定（空字串、全空白）時該位置停用', () => {
    setSlot('layoutHomeLeft', '   ')
    const { isSlotEnabled, hasLeftSidebar, getRawSlotConfig } = useArtiaLayout()
    expect(isSlotEnabled('home', 'left')).toBe(false)
    expect(hasLeftSidebar('home')).toBe(false)
    expect(getRawSlotConfig('home', 'left')).toBe('none')
  })
})

describe('LayoutSlot', () => {
  const stubs = {
    LayoutSidebarNav: { props: ['rootPath', 'title'], template: '<div class="stub-nav">{{ rootPath }}|{{ title }}</div>' },
    LayoutSidebarAuthor: { template: '<div class="stub-author" />' },
    LayoutHeroSection: { template: '<div class="stub-hero" />' },
    LayoutRecentContent: { template: '<div class="stub-recent" />' },
  }

  it('依設定順序渲染元件，並把參數傳給元件', async () => {
    setSlot('layoutHomeLeft', 'author,navigation:root=/content;title=導覽')
    const wrapper = await mountSuspended(LayoutSlot, { props: { page: 'home', position: 'left' }, global: { stubs } })

    const rendered = wrapper.findAll('.stub-author, .stub-nav').map(el => el.classes()[0])
    expect(rendered).toEqual(['stub-author', 'stub-nav'])
    expect(wrapper.find('.stub-nav').text()).toBe('/content|導覽')
  })

  it('左右欄固定寬度，避免內容撐開側邊欄', async () => {
    setSlot('layoutHomeLeft', 'author')
    const wrapper = await mountSuspended(LayoutSlot, { props: { page: 'home', position: 'left' }, global: { stubs } })
    expect(wrapper.find('div').classes()).toEqual(expect.arrayContaining(['w-56', 'shrink-0']))
  })

  it('中間欄撐滿寬度；多個元件包在同一個根節點裡（上下排而不是左右排）', async () => {
    setSlot('layoutReadCenter', 'hero,recent')
    const wrapper = await mountSuspended(LayoutSlot, { props: { page: 'read', position: 'center' }, global: { stubs } })
    const root = wrapper.find('div')
    expect(root.classes()).toContain('w-full')
    expect(root.element.children).toHaveLength(2)
  })
})

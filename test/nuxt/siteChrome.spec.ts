/**
 * 站台外框：主題 class、Hero、作者、頁尾都由 runtimeConfig.public 驅動
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import HeroSection from '~/components/layout/HeroSection.vue'
import SidebarAuthor from '~/components/layout/SidebarAuthor.vue'
import TheFooter from '~/components/layout/TheFooter.vue'

const publicConfig = () => useRuntimeConfig().public as Record<string, unknown>
let original: Record<string, unknown> = {}

beforeEach(() => {
  original = { ...publicConfig() }
})

afterEach(() => {
  Object.assign(publicConfig(), original)
})

describe('useTheme', () => {
  it('沒設定主題時用 classic', () => {
    publicConfig().theme = ''
    const { t, currentTheme } = useTheme()
    expect(currentTheme.value).toBe('classic')
    expect(t('header')).toBe('artia-header-theme-classic')
  })

  it('元件 + 子元素、多個元件、額外 class', () => {
    publicConfig().theme = 'dark'
    const { t, tc } = useTheme()
    expect(t('header', 'logo')).toBe('artia-header-logo-theme-dark')
    expect(t(['card', 'card-title'])).toBe('artia-card-theme-dark artia-card-title-theme-dark')
    expect(tc('btn', 'w-full')).toBe('artia-btn-theme-dark w-full')
    expect(tc('btn')).toBe('artia-btn-theme-dark')
  })
})

describe('HeroSection', () => {
  it('顯示設定的標題、說明與按鈕文字', async () => {
    Object.assign(publicConfig(), { heroTitle: '歡迎', heroDescription: '說明文字', heroCtaPrimary: '探索', heroCtaSecondary: '了解' })
    const wrapper = await mountSuspended(HeroSection)
    expect(wrapper.find('h1').text()).toBe('歡迎')
    expect(wrapper.text()).toContain('說明文字')
    expect(wrapper.find('a').text()).toBe('探索')
    expect(wrapper.find('button').text()).toBe('了解')
  })
})

describe('SidebarAuthor', () => {
  it('有頭像時顯示圖片', async () => {
    Object.assign(publicConfig(), { authorName: '梗', authorAvatar: '/avatar.png', authorBio: '寫故事的人' })
    const wrapper = await mountSuspended(SidebarAuthor)
    expect(wrapper.find('img').attributes()).toMatchObject({ src: '/avatar.png', alt: '梗' })
    expect(wrapper.text()).toContain('寫故事的人')
  })

  it('沒有頭像時顯示名字的第一個字', async () => {
    Object.assign(publicConfig(), { authorName: 'Geng', authorAvatar: '' })
    const wrapper = await mountSuspended(SidebarAuthor)
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.find('figcaption').text()).toBe('G')
  })
})

describe('TheFooter', () => {
  it('顯示站名、標語與版權', async () => {
    Object.assign(publicConfig(), { siteName: 'Artia', siteSlogan: '創作者的平台', copyright: '© 2026 Artia' })
    const wrapper = await mountSuspended(TheFooter)
    expect(wrapper.find('strong').text()).toBe('Artia')
    expect(wrapper.text()).toContain('創作者的平台')
    expect(wrapper.text()).toContain('© 2026 Artia')
  })
})

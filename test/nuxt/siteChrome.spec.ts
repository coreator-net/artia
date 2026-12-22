/**
 * 站台外框：主題 class、Hero、作者、頁首、頁尾都由 site.config.json（appConfig.site）驅動
 */
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import HeroSection from '~/components/layout/HeroSection.vue'
import SidebarAuthor from '~/components/layout/SidebarAuthor.vue'
import TheFooter from '~/components/layout/TheFooter.vue'
import TheHeader from '~/components/layout/TheHeader.vue'
import type { SiteConfig } from '#shared/types/siteConfig'

const site = () => useAppConfig().site
let original: SiteConfig

beforeEach(() => {
  original = structuredClone(toRaw(site()))
})

afterEach(() => {
  // 每一組設定都是物件；整組換回原值
  for (const [key, value] of Object.entries(original)) {
    if (value && typeof value === 'object') Object.assign((site() as unknown as Record<string, object>)[key]!, value)
  }
})

describe('建置時讀進來的設定', () => {
  it('appConfig.site 就是 repo 根目錄的 site.config.json（補上預設值）', () => {
    const file = JSON.parse(readFileSync('site.config.json', 'utf8'))
    expect(useSiteConfig().site).toEqual(file.site)
    expect(useSiteConfig().hero).toEqual(file.hero)
    expect(useSiteConfig().layout).toEqual(file.layout)
  })

  it('舊的 NUXT_PUBLIC_* 設定已經不存在', () => {
    const pub = useRuntimeConfig().public as Record<string, unknown>
    for (const key of ['siteName', 'theme', 'heroTitle', 'layoutHomeLeft', 'recentLimit', 'gaId']) {
      expect(pub).not.toHaveProperty(key)
    }
  })

  it('機密不在 client 看得到的任何設定裡', () => {
    const visible = JSON.stringify({ app: useAppConfig(), public: useRuntimeConfig().public })
    expect(visible).not.toMatch(/mailFromEmail|smtp|NUXT_MAIL/i)
  })
})

describe('useTheme', () => {
  it('預設主題是 classic', () => {
    const { t, currentTheme } = useTheme()
    expect(currentTheme.value).toBe('classic')
    expect(t('header')).toBe('artia-header-theme-classic')
  })

  it('元件 + 子元素、多個元件、額外 class', () => {
    site().theme.name = 'dark'
    const { t, tc } = useTheme()
    expect(t('header', 'logo')).toBe('artia-header-logo-theme-dark')
    expect(t(['card', 'card-title'])).toBe('artia-card-theme-dark artia-card-title-theme-dark')
    expect(tc('btn', 'w-full')).toBe('artia-btn-theme-dark w-full')
    expect(tc('btn')).toBe('artia-btn-theme-dark')
  })
})

describe('HeroSection', () => {
  it('顯示設定的標題、說明與按鈕；站內路徑加上語系前綴的連結', async () => {
    site().contact.enabled = true
    Object.assign(site().hero, {
      title: '歡迎',
      description: '說明文字',
      primary: { label: '探索', to: '/content' },
      secondary: { label: '了解', to: '/contact' },
    })
    const wrapper = await mountSuspended(HeroSection)
    expect(wrapper.find('h1').text()).toBe('歡迎')
    expect(wrapper.text()).toContain('說明文字')
    expect(wrapper.findAll('a').map(a => [a.text(), a.attributes('href')])).toEqual([
      ['探索', '/content'],
      ['了解', '/contact'],
    ])
  })

  it('連到聯絡頁的按鈕：聯絡表單關閉時不顯示，開放時顯示', async () => {
    Object.assign(site().hero, {
      primary: { label: '探索', to: '/works' },
      secondary: { label: '聯絡我們', to: '/contact' },
    })
    site().contact.enabled = false
    const closed = await mountSuspended(HeroSection)
    expect(closed.findAll('a').map(a => a.attributes('href'))).toEqual(['/works'])

    site().contact.enabled = true
    const open = await mountSuspended(HeroSection)
    expect(open.findAll('a').map(a => a.attributes('href'))).toEqual(['/works', '/contact'])
  })

  it('可分語系的文字換成目前語系（測試環境是預設語系 zh-TW）', async () => {
    Object.assign(site().hero, {
      title: { 'zh-TW': '歡迎', en: 'Welcome' },
      description: { en: 'Only English' },
      primary: { label: { 'zh-TW': '探索', en: 'Explore' }, to: '/content' },
      secondary: { label: '', to: '' },
    })
    const wrapper = await mountSuspended(HeroSection)
    expect(wrapper.find('h1').text()).toBe('歡迎')
    expect(wrapper.find('p').text()).toBe('Only English')
    expect(wrapper.find('a').text()).toBe('探索')
  })

  it('完整網址直接連出去；文字或連結缺一個就不顯示那顆按鈕；兩顆都沒有就不輸出按鈕列', async () => {
    Object.assign(site().hero, {
      primary: { label: 'GitHub', to: 'https://github.com/coreator-net/artia' },
      secondary: { label: '只有文字', to: '' },
    })
    const wrapper = await mountSuspended(HeroSection)
    expect(wrapper.findAll('a').map(a => a.attributes('href'))).toEqual(['https://github.com/coreator-net/artia'])

    Object.assign(site().hero, { primary: { label: '', to: '/x' }, secondary: { label: '', to: '' } })
    const empty = await mountSuspended(HeroSection)
    expect(empty.find('[class*="hero-actions"]').exists()).toBe(false)
  })
})

describe('SidebarAuthor', () => {
  it('有頭像時顯示圖片', async () => {
    Object.assign(site().author, { name: '梗', avatar: '/avatar.png', bio: '寫故事的人' })
    const wrapper = await mountSuspended(SidebarAuthor)
    expect(wrapper.find('img').attributes()).toMatchObject({ src: '/avatar.png', alt: '梗' })
    expect(wrapper.text()).toContain('寫故事的人')
  })

  it('沒有頭像時顯示名字的第一個字', async () => {
    Object.assign(site().author, { name: 'Geng', avatar: '' })
    const wrapper = await mountSuspended(SidebarAuthor)
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.find('figcaption').text()).toBe('G')
  })
})

describe('TheFooter', () => {
  it('顯示站名、標語與版權', async () => {
    Object.assign(site().site, { name: '小島書房', slogan: '創作者的平台', copyright: '© 2026 Artia' })
    const wrapper = await mountSuspended(TheFooter)
    expect(wrapper.find('strong').text()).toBe('小島書房')
    expect(wrapper.text()).toContain('創作者的平台')
    expect(wrapper.text()).toContain('© 2026 Artia')
  })

  it('連結都有真的目的地（關於、聯絡我們、使用條款），沒有 href="#" 的死連結', async () => {
    site().contact.enabled = true
    site().about.body = '寫故事的地方'
    Object.assign(site().terms, { enabled: true, effectiveDate: '2026-01-01' })
    const wrapper = await mountSuspended(TheFooter)
    const links = wrapper.findAll('ul a')
    expect(links.map(a => [a.text(), a.attributes('href')])).toEqual([
      ['關於', '/about'],
      ['聯絡我們', '/contact'],
      ['使用條款', '/terms'],
    ])
    expect(wrapper.find('a[href="#"]').exists()).toBe(false)
    expect(wrapper.find('h2').text()).toBe('關於')
  })

  it('目的地沒有內容的連結不列出：聯絡表單關閉、關於頁沒有內文、使用條款沒開', async () => {
    site().contact.enabled = false
    site().about.body = '寫故事的地方'
    site().terms.enabled = false
    const wrapper = await mountSuspended(TheFooter)
    expect(wrapper.findAll('ul a').map(a => a.attributes('href'))).toEqual(['/about'])
  })

  it('三頁都沒有內容時，整段連結（含標題）都不顯示', async () => {
    site().contact.enabled = false
    site().about.body = ''
    site().terms.enabled = false
    const wrapper = await mountSuspended(TheFooter)
    expect(wrapper.find('ul').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('關於')
  })
})

describe('看起來像數字的設定值（環境變數時代會被 destr 轉成數字、SSR 500）', () => {
  it('作者名字 "2024" 照樣顯示，頭像取第一個字', async () => {
    Object.assign(site().author, { name: '2024', avatar: '' })
    const wrapper = await mountSuspended(SidebarAuthor)
    expect(wrapper.find('figcaption').text()).toBe('2')
    expect(wrapper.find('h2').text()).toBe('2024')
  })
})

describe('TheFooter（可分語系）', () => {
  it('標語與版權依目前語系顯示', async () => {
    Object.assign(site().site, { slogan: { 'zh-TW': '中文標語', en: 'English slogan' }, copyright: { en: '© EN' } })
    const wrapper = await mountSuspended(TheFooter)
    expect(wrapper.text()).toContain('中文標語')
    expect(wrapper.text()).not.toContain('English slogan')
    expect(wrapper.text()).toContain('© EN')
  })
})

describe('SidebarAuthor（沒有名字）', () => {
  it('名字和頭像都沒設定時頭像顯示 A', async () => {
    Object.assign(site().author, { name: '', avatar: '' })
    const wrapper = await mountSuspended(SidebarAuthor)
    expect(wrapper.find('figcaption').text()).toBe('A')
  })
})

describe('TheHeader', () => {
  it('Logo 顯示站名，改站名跟著變', async () => {
    site().site.name = '小島書房'
    const wrapper = await mountSuspended(TheHeader)
    expect(wrapper.find('a').text()).toBe('小島書房')
  })

  it('聯絡表單開放時頁首有「聯絡我們」，關閉時沒有', async () => {
    const contactLinks = (w: VueWrapper) =>
      w.findAll('[class*="header-menu"] a').filter(a => a.attributes('href') === '/contact')

    site().contact.enabled = true
    expect(contactLinks(await mountSuspended(TheHeader))).toHaveLength(1)

    site().contact.enabled = false
    expect(contactLinks(await mountSuspended(TheHeader))).toHaveLength(0)
  })
})

/**
 * 關於頁（/about）與使用條款（/terms）：內容來自 site.config.json，沒內容時只說明沒有（比照聯絡表單關閉）
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import AboutPage from '~/pages/about.vue'
import TermsPage from '~/pages/terms.vue'
import type { SiteConfig } from '#shared/types/siteConfig'

const site = () => useAppConfig().site
let original: Pick<SiteConfig, 'about' | 'terms' | 'contact' | 'author' | 'site'>

beforeEach(() => {
  original = JSON.parse(JSON.stringify({
    about: site().about, terms: site().terms, contact: site().contact, author: site().author, site: site().site,
  }))
})

afterEach(() => {
  for (const [key, value] of Object.entries(original)) Object.assign((site() as unknown as Record<string, object>)[key]!, value)
})

describe('關於頁', () => {
  it('h1 是「關於」，內文照設定分段、依目前語系', async () => {
    site().about.body = { 'zh-TW': '第一段\n\n第二段', en: 'First' }
    const wrapper = await mountSuspended(AboutPage)
    expect(wrapper.find('h1').text()).toBe('關於')
    expect(wrapper.findAll('[data-testid="about-body"] p').map(p => p.text())).toEqual(['第一段', '第二段'])
    expect(wrapper.find('[data-testid="about-unavailable"]').exists()).toBe(false)
  })

  it('英文介面顯示英文內文', async () => {
    site().about.body = { 'zh-TW': '中文', en: 'English' }
    const wrapper = await mountSuspended(AboutPage, { route: '/en/about' })
    expect(wrapper.find('h1').text()).toBe('About')
    expect(wrapper.find('[data-testid="about-body"]').text()).toBe('English')
  })

  it('沒有內文時只說明沒有介紹', async () => {
    site().about.body = ''
    const wrapper = await mountSuspended(AboutPage)
    expect(wrapper.find('[data-testid="about-body"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="about-unavailable"]').text()).toBe('目前沒有關於本站的介紹。')
  })
})

describe('使用條款', () => {
  const enable = (terms: Partial<SiteConfig['terms']> = {}) =>
    Object.assign(site().terms, { enabled: true, owner: '', effectiveDate: '2026-01-01', additional: '', ...terms })

  it('站主名稱、站名、生效日期帶進通用條文；h1 是「使用條款」，各段是 h2', async () => {
    site().site.name = '小島書房'
    enable({ owner: '島主' })
    const wrapper = await mountSuspended(TermsPage)
    expect(wrapper.find('h1').text()).toBe('使用條款')
    expect(wrapper.text()).toContain('生效日期：2026-01-01')
    expect(wrapper.find('[data-testid="terms-scope"]').text()).toContain('本條款由 島主（以下稱「站主」）訂定，適用於您瀏覽與閱讀「小島書房」上的內容。')
    expect(wrapper.findAll('h2').map(h => h.text())).toEqual(['適用範圍', '著作權', '受密碼保護的內容', '免責聲明', '條款的變更'])
  })

  it('沒填站主名稱時用作者名', async () => {
    site().author.name = '梗'
    enable()
    const wrapper = await mountSuspended(TermsPage)
    expect(wrapper.find('[data-testid="terms-scope"]').text()).toContain('本條款由 梗（以下稱「站主」）')
  })

  it('站主補充的條款分段接在後面', async () => {
    enable({ additional: '第一條\n\n第二條' })
    const wrapper = await mountSuspended(TermsPage)
    expect(wrapper.findAll('[data-testid="terms-additional"] p').map(p => p.text())).toEqual(['第一條', '第二條'])
  })

  it('聯絡表單開放才請讀者用它聯絡站主', async () => {
    enable()
    site().contact.enabled = false
    expect((await mountSuspended(TermsPage)).find('[data-testid="terms-contact"]').exists()).toBe(false)

    site().contact.enabled = true
    const open = await mountSuspended(TermsPage)
    expect(open.find('[data-testid="terms-contact"] a').attributes('href')).toBe('/contact')
  })

  it('沒開時只說明本站沒有提供條款', async () => {
    site().terms.enabled = false
    const wrapper = await mountSuspended(TermsPage)
    expect(wrapper.find('h2').exists()).toBe(false)
    expect(wrapper.find('[data-testid="terms-unavailable"]').text()).toBe('本站目前沒有提供使用條款。')
  })
})

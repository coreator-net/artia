/**
 * site.config.json → 全站 <head>（title、SEO meta、canonical、GA／GTM／AdSense）
 */
import { describe, expect, it } from 'vitest'
import { parseSiteConfig } from '../../site-config'
import { buildSiteHead } from '../../site-config/head'

const configWith = (patch: Record<string, unknown> = {}) =>
  parseSiteConfig(JSON.stringify({ version: 1, site: { name: 'Artia' }, ...patch }))

const metaContent = (head: ReturnType<typeof buildSiteHead>, key: string) =>
  head.meta
    .filter(m => ('name' in m && m.name === key) || ('property' in m && m.property === key))
    .map(m => ('content' in m ? m.content : undefined))

describe('buildSiteHead', () => {
  it('站名就是頁面 title 與 og:site_name；改站名兩者跟著變', () => {
    expect(buildSiteHead(configWith()).title).toBe('Artia')
    const head = buildSiteHead(configWith({ site: { name: '小島書房' } }))
    expect(head.title).toBe('小島書房')
    expect(metaContent(head, 'og:site_name')).toEqual(['小島書房'])
  })

  it('跟著語系或頁面變的標籤不在全站 head 裡（在 app.vue 依語系、路由算）', () => {
    const head = buildSiteHead(configWith({
      site: { name: 'A', url: 'https://example.com', description: '奇幻故事' },
      seo: { title: '分享用標題' },
    }))
    for (const key of ['description', 'og:title', 'og:description', 'twitter:title', 'twitter:description', 'og:url']) {
      expect(metaContent(head, key)).toEqual([])
    }
    expect(head.link.map(l => l.rel)).toEqual(['icon'])
  })

  it('twitter:card 照設定', () => {
    expect(metaContent(buildSiteHead(configWith()), 'twitter:card')).toEqual(['summary_large_image'])
    expect(metaContent(buildSiteHead(configWith({ seo: { twitterCard: 'summary' } })), 'twitter:card')).toEqual(['summary'])
  })

  it('沒設定的選填項目完全不輸出（不留空的 meta、不載入第三方 script）', () => {
    const head = buildSiteHead(configWith())
    expect(metaContent(head, 'google-site-verification')).toEqual([])
    expect(metaContent(head, 'og:image')).toEqual([])
    expect(metaContent(head, 'twitter:image')).toEqual([])
    expect(head.script).toEqual([])
  })

  it('分享圖、Search Console 驗證碼', () => {
    const head = buildSiteHead(configWith({
      seo: { ogImage: '/og.jpg' },
      analytics: { searchConsoleVerification: 'abc-123' },
    }))
    expect(metaContent(head, 'og:image')).toEqual(['/og.jpg'])
    expect(metaContent(head, 'twitter:image')).toEqual(['/og.jpg'])
    expect(metaContent(head, 'google-site-verification')).toEqual(['abc-123'])
  })

  it('GA4：載入 gtag.js 並以設定的 ID 初始化', () => {
    const head = buildSiteHead(configWith({ analytics: { ga4Id: 'G-ABC123' } }))
    expect(head.script).toHaveLength(2)
    expect(head.script[0]).toEqual({ src: 'https://www.googletagmanager.com/gtag/js?id=G-ABC123', async: true })
    expect(head.script[1]).toHaveProperty('innerHTML', expect.stringContaining(`gtag('config', "G-ABC123")`))
  })

  it('ID 是用 JSON 字串插進 inline script 的（就算繞過 schema，引號也不會讓 script 斷掉）', () => {
    // 直接組一份繞過 schema 的設定，確認插入方式本身是安全的
    const config = configWith()
    config.analytics.ga4Id = "G-X');alert(1);//"
    config.analytics.gtmId = "GTM-X');alert(1);//"
    const head = buildSiteHead(config)
    const inline = head.script.flatMap(s => ('innerHTML' in s ? [s.innerHTML] : []))
    expect(inline).toHaveLength(2)
    for (const code of inline) {
      expect(() => new Function(code)).not.toThrow()
      expect(code).not.toContain("'G-X');alert(1)")
      expect(code).not.toContain("'GTM-X');alert(1)")
    }
  })

  it('GTM、AdSense 各自獨立開關', () => {
    const gtm = buildSiteHead(configWith({ analytics: { gtmId: 'GTM-ABC1234' } }))
    expect(gtm.script).toHaveLength(1)
    expect(gtm.script[0]).toHaveProperty('innerHTML', expect.stringContaining(`'dataLayer',"GTM-ABC1234"`))

    const ads = buildSiteHead(configWith({ analytics: { adsenseClient: 'ca-pub-1234567890123456' } }))
    expect(ads.script).toEqual([{
      src: 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1234567890123456',
      async: true,
      crossorigin: 'anonymous',
    }])
  })
})

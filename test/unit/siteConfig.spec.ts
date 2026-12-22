/**
 * site.config.json：schema 驗證、錯誤訊息（哪個欄位、哪裡錯）、預設值，以及 repo 裡那幾份檔案本身
 */
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { loadSiteConfig, parseSiteConfig, SiteConfigError, siteConfigSchema, toFieldPath } from '../../site-config'

const repoFile = (name: string) => fileURLToPath(new URL(`../../${name}`, import.meta.url))
const minimal = () => ({ version: 1, site: { name: 'Artia' } })

/** 驗證失敗時拿出逐條訊息；通過就讓測試失敗 */
function issuesOf(config: unknown): string[] {
  try {
    parseSiteConfig(JSON.stringify(config))
  } catch (error) {
    expect(error).toBeInstanceOf(SiteConfigError)
    return (error as SiteConfigError).issues
  }
  throw new Error('預期驗證失敗，結果通過了')
}

describe('repo 裡的設定檔', () => {
  it('site.config.json（預設值）與 site.config.example.json 都通過驗證', () => {
    expect(() => loadSiteConfig(repoFile('site.config.json'))).not.toThrow()
    expect(() => loadSiteConfig(repoFile('site.config.example.json'))).not.toThrow()
  })

  it('example 把 schema 的每一個欄位都示範到（新增欄位時要記得補範例）', () => {
    const example = JSON.parse(readFileSync(repoFile('site.config.example.json'), 'utf8'))
    const missing: string[] = []
    const walk = (schemaNode: Record<string, any>, value: Record<string, any>, path: string) => {
      for (const [key, child] of Object.entries<Record<string, any>>(schemaNode.properties ?? {})) {
        if (key === '$schema') continue
        if (!(key in value)) missing.push(`${path}${key}`)
        else if (child.type === 'object') walk(child, value[key], `${path}${key}.`)
      }
    }
    walk(siteConfigSchema, example, '')
    expect(missing).toEqual([])
  })

  it('首頁主視覺的站內連結都指向 app/pages 裡真的有的頁面（內容頁的路徑不算，那是死連結的來源）', () => {
    for (const name of ['site.config.json', 'site.config.example.json']) {
      const { hero } = loadSiteConfig(repoFile(name))
      for (const { to } of [hero.primary, hero.secondary]) {
        if (!to.startsWith('/')) continue
        const page = to === '/' ? 'index' : to.slice(1)
        expect(existsSync(repoFile(`app/pages/${page}.vue`)), `${name}：${to}`).toBe(true)
      }
    }
  })

  it('schema 裡沒有任何像機密的欄位（repo 是公開的，機密只能放環境變數）', () => {
    const keys: string[] = []
    const walk = (node: unknown) => {
      if (!node || typeof node !== 'object') return
      const properties = (node as Record<string, unknown>).properties
      if (properties && typeof properties === 'object') keys.push(...Object.keys(properties))
      Object.values(node).forEach(walk)
    }
    walk(siteConfigSchema)
    expect(keys.length).toBeGreaterThan(30)
    expect(keys.filter(key => /pass|secret|token|smtp|salt|api[-_]?key|credential|mailto|email/i.test(key))).toEqual([])
  })
})

describe('parseSiteConfig：合法的設定', () => {
  it('只給必填欄位時，其餘全部補上 schema 的預設值', () => {
    const config = parseSiteConfig(JSON.stringify(minimal()))
    expect(config.site).toEqual({ name: 'Artia', slogan: '', description: '', url: '', locale: 'zh-TW', copyright: '' })
    expect(config.theme).toEqual({ name: 'classic' })
    expect(config.contact).toEqual({ enabled: false, fromName: 'Contact Form', subjectPrefix: '[Contact]' })
    expect(config.about).toEqual({ body: '' })
    expect(config.terms).toEqual({ enabled: false, owner: '', effectiveDate: '', additional: '' })
    expect(config.home).toEqual({ featuredTitle: '', featuredBookCodes: [], recentLimit: 3 })
    expect(config.hero).toEqual({ title: '', description: '', primary: { label: '', to: '' }, secondary: { label: '', to: '' } })
    expect(config.seo.twitterCard).toBe('summary_large_image')
    expect(config.analytics).toEqual({ ga4Id: '', gtmId: '', searchConsoleVerification: '', adsenseClient: '' })
    expect(config.layout.home.map(s => `${s.area}:${s.kind}:${s.visible}`)).toEqual([
      'left:navigation:true', 'center:hero:true', 'center:recent:true', 'right:author:true', 'right:featured:true', 'right:history:false',
    ])
    expect(config.layout.read.map(s => `${s.area}:${s.kind}:${s.visible}`)).toEqual([
      'left:bookmenu:true', 'right:toc:true', 'right:history:true', 'left:navigation:false', 'right:author:false',
    ])
  })

  it('補完預設值後，schema 裡的每一個欄位都有值（型別 SiteConfig 才能宣告成全部必填）', () => {
    const config = parseSiteConfig(JSON.stringify(minimal())) as unknown as Record<string, any>
    const missing: string[] = []
    const walk = (schemaNode: Record<string, any>, value: Record<string, any>, path: string) => {
      for (const [key, child] of Object.entries<Record<string, any>>(schemaNode.properties ?? {})) {
        if (key === '$schema') continue
        if (value[key] === undefined) missing.push(`${path}${key}`)
        else if (child.type === 'object') walk(child, value[key], `${path}${key}.`)
      }
    }
    walk(siteConfigSchema, config, '')
    expect(missing).toEqual([])
  })

  it('layout 的區塊沒寫 visible 時視為顯示', () => {
    const config = parseSiteConfig(JSON.stringify({ ...minimal(), layout: { home: [{ kind: 'hero', area: 'top' }] } }))
    expect(config.layout.home).toEqual([{ kind: 'hero', area: 'top', visible: true }])
    // 另一頁沒寫就用預設
    expect(config.layout.read).toHaveLength(5)
  })

  it('layout 給空陣列就是什麼區塊都不放（不會被預設值蓋回去）', () => {
    const config = parseSiteConfig(JSON.stringify({ ...minimal(), layout: { home: [], read: [] } }))
    expect(config.layout).toEqual({ home: [], read: [] })
  })

  it('允許 $schema 欄位（給編輯器用）', () => {
    expect(() => parseSiteConfig(JSON.stringify({ $schema: './site.config.schema.json', ...minimal() }))).not.toThrow()
  })

  it('網址欄位：完整網址或站內路徑都可以，空字串代表不設定', () => {
    expect(() => parseSiteConfig(JSON.stringify({
      ...minimal(),
      site: { name: 'A', url: 'https://example.com/' },
      author: { avatar: '/avatar.png' },
      seo: { ogImage: 'https://cdn.example.com/og.jpg' },
    }))).not.toThrow()
  })
})

describe('parseSiteConfig：可分語系的文字', () => {
  it('字串（各語系共用）或依語系分開寫都可以；只寫一個語系也可以', () => {
    const config = parseSiteConfig(JSON.stringify({
      ...minimal(),
      site: { name: 'A', slogan: { 'zh-TW': '標語', en: 'Slogan' }, copyright: { en: '© A' } },
      hero: { title: '共用標題', primary: { label: { 'zh-TW': '開始', en: 'Start' }, to: '/content' } },
    }))
    expect(config.site.slogan).toEqual({ 'zh-TW': '標語', en: 'Slogan' })
    expect(config.site.copyright).toEqual({ en: '© A' })
    expect(config.hero.title).toBe('共用標題')
    expect(config.hero.primary).toEqual({ label: { 'zh-TW': '開始', en: 'Start' }, to: '/content' })
  })

  it('不支援的語系、空物件、值不是字串、整個不是字串也不是物件', () => {
    expect(issuesOf({ ...minimal(), site: { name: 'A', slogan: { ja: 'x' } } })).toEqual([
      'site.slogan.ja：不認得的欄位（拼錯了，或是機密不該放進這份檔案）',
    ])
    expect(issuesOf({ ...minimal(), site: { name: 'A', slogan: {} } })[0]).toMatch(/^site\.slogan：/)
    expect(issuesOf({ ...minimal(), hero: { title: { en: 1 } } })).toEqual(['hero.title.en：型別應該是 string'])
    expect(issuesOf({ ...minimal(), hero: { title: 1 } })).toEqual(['hero.title：型別應該是 string 或 object'])
  })

  it('按鈕連結：站內路徑或完整網址', () => {
    expect(() => parseSiteConfig(JSON.stringify({ ...minimal(), hero: { secondary: { label: 'x', to: 'https://example.com' } } }))).not.toThrow()
    expect(issuesOf({ ...minimal(), hero: { primary: { label: 'x', to: 'javascript:alert(1)' } } })[0]).toMatch(/^hero\.primary\.to：格式不對/)
  })
})

describe('parseSiteConfig：看起來像數字的文字維持文字（環境變數時代會被 destr 轉成數字、SSR 500）', () => {
  it('作者名字 "2024"、書代號 "123"、標語 "42" 都還是字串', () => {
    const config = parseSiteConfig(JSON.stringify({
      ...minimal(),
      site: { name: '2024', slogan: '42' },
      author: { name: '2024' },
      home: { featuredBookCodes: ['123', '007'] },
    }))
    expect(config.site.name).toBe('2024')
    expect(config.site.slogan).toBe('42')
    expect(config.author.name).toBe('2024')
    expect(config.home.featuredBookCodes).toEqual(['123', '007'])
  })

  it('真的寫成數字就擋下來，不會默默轉型', () => {
    expect(issuesOf({ ...minimal(), author: { name: 2024 } })).toEqual(['author.name：型別應該是 string'])
    expect(issuesOf({ ...minimal(), home: { featuredBookCodes: [123] } })).toEqual(['home.featuredBookCodes[0]：型別應該是 string'])
  })
})

describe('parseSiteConfig：缺欄位', () => {
  it('沒有 version、沒有 site 都擋下來，一次全部列出', () => {
    expect(issuesOf({})).toEqual([
      'version：必填，但沒有這個欄位',
      'site：必填，但沒有這個欄位',
    ])
  })

  it('沒有站名：指出 site.name', () => {
    expect(issuesOf({ version: 1, site: {} })).toEqual(['site.name：必填，但沒有這個欄位'])
  })

  it('站名是空的或只有空白也不行', () => {
    expect(issuesOf({ version: 1, site: { name: '' } })).toContain('site.name：不能是空的')
    expect(issuesOf({ version: 1, site: { name: '   ' } })[0]).toMatch(/^site\.name：格式不對/)
  })

  it('layout 的區塊少了 area', () => {
    expect(issuesOf({ ...minimal(), layout: { home: [{ kind: 'hero' }] } })).toEqual(['layout.home[0].area：必填，但沒有這個欄位'])
  })
})

describe('parseSiteConfig：型別錯', () => {
  it('數字寫成字串（環境變數時代的寫法）', () => {
    expect(issuesOf({ ...minimal(), home: { recentLimit: '3' } })).toEqual(['home.recentLimit：型別應該是 integer'])
  })

  it('布林寫成字串', () => {
    expect(issuesOf({ ...minimal(), contact: { enabled: 'true' } })).toEqual(['contact.enabled：型別應該是 boolean'])
  })

  it('陣列寫成逗號分隔字串', () => {
    expect(issuesOf({ ...minimal(), home: { featuredBookCodes: 'a,b' } })).toEqual(['home.featuredBookCodes：型別應該是 array'])
  })

  it('整份不是物件', () => {
    expect(issuesOf([])).toEqual(['（最上層）：型別應該是 object'])
  })

  it('版本不對', () => {
    expect(issuesOf({ ...minimal(), version: 2 })).toEqual(['version：只能是 1'])
  })

  it('選項以外的值、超出範圍的數字', () => {
    expect(issuesOf({ ...minimal(), theme: { name: 'neon' } })).toEqual(['theme.name：只能是 "classic"、"dark" 其中之一'])
    expect(issuesOf({ ...minimal(), site: { name: 'A', locale: 'ja' } })).toEqual(['site.locale：只能是 "zh-TW"、"en" 其中之一'])
    expect(issuesOf({ ...minimal(), home: { recentLimit: 0 } })).toEqual(['home.recentLimit：不能小於 1'])
    expect(issuesOf({ ...minimal(), home: { recentLimit: 51 } })).toEqual(['home.recentLimit：不能大於 50'])
    expect(issuesOf({ ...minimal(), home: { recentLimit: 2.5 } })).toEqual(['home.recentLimit：型別應該是 integer'])
  })

  it('太長的文字', () => {
    expect(issuesOf({ ...minimal(), site: { name: 'x'.repeat(61) } })).toEqual(['site.name：太長了，最多 60 個字'])
  })

  it('閱讀頁沒有 center；首頁不能放閱讀頁專用的區塊', () => {
    expect(issuesOf({ ...minimal(), layout: { read: [{ kind: 'toc', area: 'center' }] } })[0]).toMatch(/^layout\.read\[0\]\.area：只能是/)
    expect(issuesOf({ ...minimal(), layout: { home: [{ kind: 'toc', area: 'left' }] } })[0]).toMatch(/^layout\.home\[0\]\.kind：只能是/)
  })

  it('同一頁同一種區塊放兩次', () => {
    expect(issuesOf({ ...minimal(), layout: { home: [{ kind: 'hero', area: 'top' }, { kind: 'author', area: 'left' }, { kind: 'hero', area: 'center' }] } }))
      .toEqual(['layout.home[2].kind：「hero」在 layout.home[0] 已經出現過，同一頁每種區塊只能放一次'])
  })

  it('精選書代號重複', () => {
    expect(issuesOf({ ...minimal(), home: { featuredBookCodes: ['a', 'b', 'a'] } })).toEqual(['home.featuredBookCodes：第 2 項和第 0 項重複了'])
  })
})

describe('parseSiteConfig：格式（會被拼進 HTML／script 的值）', () => {
  it.each([
    ['analytics.ga4Id', { analytics: { ga4Id: "G-ABC123'); alert(1); //" } }],
    ['analytics.gtmId', { analytics: { gtmId: 'GTM-ABCD\'+x+\'' } }],
    ['analytics.adsenseClient', { analytics: { adsenseClient: 'ca-pub-123"><script>' } }],
    ['analytics.searchConsoleVerification', { analytics: { searchConsoleVerification: 'abc" onload="x' } }],
    ['site.url', { site: { name: 'A', url: 'javascript:alert(1)' } }],
    ['author.avatar', { author: { avatar: 'javascript:alert(1)' } }],
    ['seo.ogImage', { seo: { ogImage: 'og image.jpg' } }],
    ['navigation.root', { navigation: { root: 'content' } }],
    ['home.featuredBookCodes[0]', { home: { featuredBookCodes: ['a b'] } }],
  ])('%s 的格式不對就擋下來', (path, patch) => {
    const issues = issuesOf({ ...minimal(), ...patch })
    expect(issues).toHaveLength(1)
    expect(issues[0]).toMatch(new RegExp(`^${path.replace(/[.[\]]/g, '\\$&')}：格式不對`))
  })
})

describe('parseSiteConfig：關於頁與使用條款', () => {
  it('關於頁內文可分語系', () => {
    const config = parseSiteConfig(JSON.stringify({ ...minimal(), about: { body: { 'zh-TW': '介紹', en: 'About' } } }))
    expect(config.about.body).toEqual({ 'zh-TW': '介紹', en: 'About' })
  })

  it('開了使用條款就要填生效日期；沒開可以空著', () => {
    expect(issuesOf({ ...minimal(), terms: { enabled: true } })).toContain('terms.effectiveDate：必填，但沒有這個欄位')
    expect(issuesOf({ ...minimal(), terms: { enabled: true, effectiveDate: '' } })).toContain('terms.effectiveDate：不能是空的')
    expect(() => parseSiteConfig(JSON.stringify({ ...minimal(), terms: { enabled: true, effectiveDate: '2026-01-01' } }))).not.toThrow()
    expect(() => parseSiteConfig(JSON.stringify({ ...minimal(), terms: { enabled: false } }))).not.toThrow()
  })

  it('生效日期要是 YYYY-MM-DD', () => {
    expect(issuesOf({ ...minimal(), terms: { enabled: true, effectiveDate: '2026/1/1' } })[0]).toMatch(/^terms\.effectiveDate：格式不對/)
  })

  it('站主名稱最多 60 字；不認得的欄位（例如想放 email）擋下來', () => {
    expect(issuesOf({ ...minimal(), terms: { owner: 'x'.repeat(61) } })).toEqual(['terms.owner：太長了，最多 60 個字'])
    expect(issuesOf({ ...minimal(), terms: { contactEmail: 'a@b.c' } })).toEqual([
      'terms.contactEmail：不認得的欄位（拼錯了，或是機密不該放進這份檔案）',
    ])
  })
})

describe('parseSiteConfig：多餘欄位', () => {
  it('最上層多一個欄位', () => {
    expect(issuesOf({ ...minimal(), foo: 1 })).toEqual(['foo：不認得的欄位（拼錯了，或是機密不該放進這份檔案）'])
  })

  it('巢狀物件裡多一個欄位（例如把 SMTP 密碼塞進 contact）', () => {
    expect(issuesOf({ ...minimal(), contact: { enabled: true, smtpPass: 'hunter2' } })).toEqual([
      'contact.smtpPass：不認得的欄位（拼錯了，或是機密不該放進這份檔案）',
    ])
  })

  it('區塊裡多一個欄位', () => {
    expect(issuesOf({ ...minimal(), layout: { home: [{ kind: 'hero', area: 'top', title: 'x' }] } })).toEqual([
      'layout.home[0].title：不認得的欄位（拼錯了，或是機密不該放進這份檔案）',
    ])
  })

  it('環境變數時代的舊欄位名不收（不留相容）', () => {
    expect(issuesOf({ ...minimal(), site: { name: 'A', siteName: 'B' } })).toEqual([
      'site.siteName：不認得的欄位（拼錯了，或是機密不該放進這份檔案）',
    ])
  })
})

describe('parseSiteConfig／loadSiteConfig：檔案層級的錯', () => {
  it('不是合法的 JSON', () => {
    expect(() => parseSiteConfig('{ "version": 1, }')).toThrow(/site\.config\.json 有 1 個問題：\n {2}- 不是合法的 JSON/)
  })

  it('錯誤訊息開頭指出是哪個檔案、幾個問題，逐條列出', () => {
    expect(() => parseSiteConfig('{}', 'my.json')).toThrow('my.json 有 2 個問題：\n  - version：必填，但沒有這個欄位\n  - site：必填，但沒有這個欄位')
  })

  it('檔案不存在', () => {
    expect(() => loadSiteConfig(join(tmpdir(), 'artia-no-such-file.json'))).toThrow(/讀不到檔案（ENOENT）/)
  })

  it('Windows 記事本存的 UTF-8 BOM 不影響', () => {
    const dir = mkdtempSync(join(tmpdir(), 'artia-site-config-'))
    const file = join(dir, 'site.config.json')
    writeFileSync(file, `\uFEFF${JSON.stringify(minimal())}`, 'utf8')
    expect(loadSiteConfig(file).site.name).toBe('Artia')
  })

  it('每次解析都是獨立的物件（補預設值不會汙染下一次）', () => {
    const a = parseSiteConfig(JSON.stringify(minimal()))
    a.layout.home.push({ kind: 'hero', area: 'top', visible: true })
    const b = parseSiteConfig(JSON.stringify(minimal()))
    expect(b.layout.home).toHaveLength(6)
  })
})

describe('toFieldPath', () => {
  it('JSON Pointer 轉成點與中括號的路徑', () => {
    expect(toFieldPath('')).toBe('（最上層）')
    expect(toFieldPath('/site/name')).toBe('site.name')
    expect(toFieldPath('/layout/home/0/kind')).toBe('layout.home[0].kind')
    expect(toFieldPath('/a~1b/c~0d')).toBe('a/b.c~d')
  })
})

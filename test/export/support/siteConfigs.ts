/**
 * 測試用的作者設定（site.config.json）：三種排版刻意跟預設不同、彼此也不同，
 * 證明畫面是照設定排的，不是剛好跟預設一樣。
 *
 * 寫成物件再轉 JSON：共同的欄位只寫一次，測試也從這裡拿期待值（站名、標語、精選書順序…）。
 */

/** 作品內容（test/fixtures/export-site/content）裡的書：modifyTime 甲最新、丙最舊 */
export const BOOKS = {
  a: { code: 'book-a', title: '書甲', page: '/content/book-a/a-0001' },
  b: { code: 'book-b', title: '書乙', page: '/content/book-b/b-0001' },
  c: { code: 'book-c', title: '書丙', page: '/content/book-c/c-0001' },
} as const

/** 閱讀頁用的這篇：有小標題（目錄）與修改紀錄（歷史） */
export const READ_PAGE = { path: BOOKS.a.page, title: '甲之一', heading: '甲的小標題', commit: '甲第一版' }

type Area = 'top' | 'left' | 'center' | 'right' | 'bottom'
type Section = { kind: string, area: Area, visible?: boolean }

export interface Variant {
  name: string
  siteName: string
  slogan: string
  heroTitle: string
  featuredTitle: string
  authorName: string
  featuredBookCodes: string[]
  home: Section[]
  read: Section[]
}

/**
 * 甲：每個位置都用到。
 * 首頁 hero 在上方全寬、精選在左、最新在中、導覽與作者在右（導覽先）、歷史收起來；
 * 精選書順序跟預設（最近更新的在前）相反，中間夾一個不存在的代碼。
 */
export const VARIANT_A: Variant = {
  name: 'a',
  siteName: '甲站 Export',
  slogan: '甲站的標語',
  heroTitle: '甲站主視覺',
  featuredTitle: '甲站精選',
  authorName: '甲作者',
  featuredBookCodes: [BOOKS.c.code, 'no-such-book', BOOKS.a.code],
  home: [
    { kind: 'hero', area: 'top', visible: true },
    { kind: 'featured', area: 'left', visible: true },
    { kind: 'recent', area: 'center', visible: true },
    { kind: 'navigation', area: 'right', visible: true },
    { kind: 'author', area: 'right' },
    { kind: 'history', area: 'bottom', visible: false },
  ],
  read: [
    { kind: 'author', area: 'top', visible: true },
    { kind: 'toc', area: 'left', visible: true },
    { kind: 'bookmenu', area: 'right', visible: true },
    { kind: 'history', area: 'bottom', visible: true },
    { kind: 'navigation', area: 'left', visible: false },
  ],
}

/**
 * 乙：中間一個看得見的區塊都沒有（唯一放中間的「最新內容」收起來）。
 * 首頁精選與作者在左（精選先）、導覽在右、hero 在下方全寬；精選只挑一本。
 * 閱讀頁書籍目錄與導覽都在左（目錄先）、文章目錄在右、作者在下方、歷史收起來。
 */
export const VARIANT_B: Variant = {
  name: 'b',
  siteName: '乙站 Export',
  slogan: '乙站的標語',
  heroTitle: '乙站主視覺',
  featuredTitle: '乙站精選',
  authorName: '乙作者',
  featuredBookCodes: [BOOKS.b.code],
  home: [
    { kind: 'featured', area: 'left', visible: true },
    { kind: 'author', area: 'left', visible: true },
    { kind: 'recent', area: 'center', visible: false },
    { kind: 'navigation', area: 'right', visible: true },
    { kind: 'hero', area: 'bottom', visible: true },
  ],
  read: [
    { kind: 'bookmenu', area: 'left', visible: true },
    { kind: 'navigation', area: 'left', visible: true },
    { kind: 'toc', area: 'right', visible: true },
    { kind: 'history', area: 'right', visible: false },
    { kind: 'author', area: 'bottom', visible: true },
  ],
}

/** 丙：文件說的「"home": [] 代表首頁不放任何區塊」，閱讀頁也一樣什麼都不放 */
export const VARIANT_EMPTY: Variant = {
  name: 'empty',
  siteName: '丙站 Export',
  slogan: '丙站的標語',
  heroTitle: '丙站主視覺',
  featuredTitle: '丙站精選',
  authorName: '丙作者',
  featuredBookCodes: [],
  home: [],
  read: [],
}

export const VARIANTS = { a: VARIANT_A, b: VARIANT_B, empty: VARIANT_EMPTY } as const
export type VariantName = keyof typeof VARIANTS

/** 作者的設定檔全文（跟 Arthub「下載設定檔」一樣是 JSON 文字） */
export function siteConfigText(variant: Variant): string {
  return `${JSON.stringify({
    $schema: './site.config.schema.json',
    version: 1,
    site: {
      name: variant.siteName,
      slogan: { 'zh-TW': variant.slogan, 'en': `${variant.slogan} (en)` },
      description: '',
      url: '',
      locale: 'zh-TW',
      copyright: `© ${variant.siteName}`,
    },
    theme: { name: 'classic' },
    author: { name: variant.authorName, bio: `${variant.authorName}的簡介`, avatar: '' },
    contact: { enabled: false, fromName: variant.siteName, subjectPrefix: '[export]' },
    hero: {
      title: variant.heroTitle,
      description: `${variant.heroTitle}的說明`,
      primary: { label: '探索作品', to: '/works' },
      secondary: { label: '', to: '' },
    },
    home: {
      featuredTitle: variant.featuredTitle,
      featuredBookCodes: variant.featuredBookCodes,
      recentLimit: 3,
    },
    navigation: { root: '/content', title: `${variant.siteName}導覽` },
    layout: { home: variant.home, read: variant.read },
    seo: { title: '', ogImage: '', twitterCard: 'summary_large_image' },
    analytics: { ga4Id: '', gtmId: '', searchConsoleVerification: '', adsenseClient: '' },
  }, null, 2)}\n`
}

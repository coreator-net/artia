/**
 * site.config.json 的型別（補上預設值之後的樣子）
 *
 * 格式的正本是 repo 根目錄的 site.config.schema.json；這裡的型別要跟它一致，
 * test/unit/siteConfig.spec.ts 會比對兩邊的欄位清單。
 * 建置時 nuxt.config.ts 讀檔、驗證、補預設值，放進 appConfig.site；
 * 元件用 useSiteConfig() 讀，伺服器端用 useAppConfig().site 讀。
 */

export type SiteLocale = 'zh-TW' | 'en'
export type SiteTheme = 'classic' | 'dark'

/** 可分語系的文字：一個字串（各語系共用），或依語系分開寫；解析規則見 shared/utils/localized.ts */
export type LocalizedText = string | Partial<Record<SiteLocale, string>>

/** 按鈕：文字和連結都有才顯示 */
export interface SiteLink {
  label: LocalizedText
  /** 站內路徑（/contact）或完整網址；空的就不顯示 */
  to: string
}

export type LayoutPage = 'home' | 'read'
export type LayoutArea = 'top' | 'left' | 'center' | 'right' | 'bottom'

export type HomeSectionKind = 'hero' | 'recent' | 'featured' | 'author' | 'navigation' | 'history'
export type ReadSectionKind = 'bookmenu' | 'toc' | 'history' | 'author' | 'navigation'
export type SectionKind = HomeSectionKind | ReadSectionKind

export interface LayoutSection<K extends SectionKind = SectionKind> {
  kind: K
  area: LayoutArea
  visible: boolean
}

export interface SiteConfig {
  $schema?: string
  version: 1
  site: {
    name: string
    slogan: LocalizedText
    description: LocalizedText
    url: string
    locale: SiteLocale
    copyright: LocalizedText
  }
  theme: {
    name: SiteTheme
  }
  author: {
    name: string
    bio: LocalizedText
    avatar: string
  }
  contact: {
    enabled: boolean
    fromName: string
    subjectPrefix: string
  }
  hero: {
    title: LocalizedText
    description: LocalizedText
    primary: SiteLink
    secondary: SiteLink
  }
  home: {
    featuredTitle: LocalizedText
    featuredBookCodes: string[]
    recentLimit: number
  }
  navigation: {
    root: string
    title: LocalizedText
  }
  layout: {
    home: LayoutSection<HomeSectionKind>[]
    read: LayoutSection<ReadSectionKind>[]
  }
  seo: {
    title: LocalizedText
    ogImage: string
    twitterCard: 'summary_large_image' | 'summary' | 'app' | 'player'
  }
  analytics: {
    ga4Id: string
    gtmId: string
    searchConsoleVerification: string
    adsenseClient: string
  }
}

/**
 * 網站的公開設定（site.config.json，建置時驗證並補好預設值）
 * 來源只有那一份檔案，不吃環境變數；機密不在這裡。
 */
import type { LocalizedText, SiteConfig } from '#shared/types/siteConfig'

export function useSiteConfig(): SiteConfig {
  return useAppConfig().site
}

/**
 * 把可分語系的設定文字換成目前語系的字；切換語系時跟著變
 * @example const text = useSiteText(); text(hero.title)
 */
export function useSiteText(): (value: LocalizedText) => string {
  const site = useSiteConfig()
  // 用 nuxtApp.$i18n 而不是 useI18n()：useArtiaLayout 等 composable 不一定在 setup 裡呼叫
  const { $i18n } = useNuxtApp()
  return value => resolveLocalized(value, $i18n.locale.value, site.site.locale)
}

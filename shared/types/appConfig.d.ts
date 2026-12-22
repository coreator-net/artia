/**
 * appConfig.site 的型別
 *
 * Nuxt 從 nuxt.config 的值推出來的型別太鬆（例如空陣列會變成 undefined[]），這裡明確宣告。
 * 寫成 .d.ts 是因為伺服器端的 tsconfig 只收 shared/ 底下的 .d.ts。
 */
import type { SiteConfig } from './siteConfig'

declare module 'nuxt/schema' {
  interface CustomAppConfig {
    site: SiteConfig
  }
}

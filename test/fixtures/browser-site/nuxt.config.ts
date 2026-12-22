/**
 * 瀏覽器 e2e（test/browser，Playwright）用的站：以 layer 延伸 artia 本體，換掉兩件事
 *
 * 1. 網站設定：用本目錄的 site.config.e2e.json（不動 repo 根目錄的 site.config.json）。
 *    環境變數 ARTIA_E2E_VARIANT 選變體（見 VARIANTS），每個變體各自建置到 .output/<變體>
 * 2. 內容目錄：用本目錄的 content/（測試資料），不碰 artia/content/ 的正式內容（見本目錄的 content.config.ts）
 *
 * 郵件是執行期設定：Playwright 的 globalSetup 起假 SMTP（test/e2e/fakeSmtp.ts），把主機與埠用環境變數交給站。
 * test/fixtures/site 是 vitest 整合測試（test/e2e）用的另一個站；兩邊需要的內容與網站設定不同，所以分開。
 */
import { fileURLToPath } from 'node:url'
import { loadSiteConfig } from '../../../site-config'
import { buildSiteHead } from '../../../site-config/head'
import type { SiteConfig } from '../../../shared/types/siteConfig'

const artiaRoot = fileURLToPath(new URL('../../..', import.meta.url))

/** 變體：在測試設定上再改一點（建置期的設定，只能各建一份） */
const VARIANTS: Record<string, (config: SiteConfig) => void> = {
  default: () => {},
  // 聯絡表單關閉；也沒有關於頁內文、沒開使用條款（站內頁面「沒內容」的情況一起測）
  'contact-disabled': (config) => {
    config.contact.enabled = false
    config.about.body = ''
    config.terms.enabled = false
  },
}

const variant = process.env.ARTIA_E2E_VARIANT || 'default'
if (!VARIANTS[variant]) throw new Error(`不認得的 ARTIA_E2E_VARIANT：${variant}`)
const siteConfig = loadSiteConfig(fileURLToPath(new URL('./site.config.e2e.json', import.meta.url)))
VARIANTS[variant](siteConfig)

export default defineNuxtConfig({
  extends: [artiaRoot],

  // 純量設定：本專案的值蓋過 layer 的
  i18n: {
    defaultLocale: siteConfig.site.locale,
    baseUrl: siteConfig.site.url.replace(/\/+$/, ''),
  },

  nitro: {
    output: { dir: fileURLToPath(new URL(`./.output/${variant}`, import.meta.url)) },
  },

  modules: [
    (_options, nuxt) => {
      // 本體從 repo 根目錄的 site.config.json 讀設定；layer 合併會把陣列（layout、head.meta）接起來，
      // 所以這裡整份換掉，不用合併
      nuxt.options.appConfig.site = siteConfig
      nuxt.options.app.head = buildSiteHead(siteConfig)
    },
  ],
})

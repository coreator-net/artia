/**
 * 瀏覽器 e2e 共用設定：測試站的位置與埠
 *
 * 網站設定在 test/fixtures/browser-site/site.config.e2e.json（建置期）；變體見該目錄 nuxt.config.ts 的 VARIANTS
 */
import { fileURLToPath } from 'node:url'

/** 測試站只能用這個埠（vitest 的整合測試用 3101，兩邊可以同時跑） */
export const E2E_PORT = 3102

export const FIXTURE_ROOT = fileURLToPath(new URL('../../fixtures/browser-site', import.meta.url))

/** 要建置的變體（與 fixture 的 VARIANTS 對應） */
export const VARIANTS = ['default', 'contact-disabled'] as const
export type Variant = typeof VARIANTS[number]

export const outputDir = (variant: Variant) =>
  fileURLToPath(new URL(`../../fixtures/browser-site/.output/${variant}`, import.meta.url))

export const SITE_NAME = 'Artia E2E'

/** 收件人（假 SMTP 收得到任何地址；測試只用 example.invalid） */
export const MAIL_TO = 'owner@example.invalid'

/** globalSetup 起的假 SMTP 的埠，用環境變數傳給 worker（worker 會繼承主程序的環境變數） */
export const SMTP_PORT_ENV = 'ARTIA_E2E_SMTP_PORT'

/** 站的郵件設定（執行期環境變數）：指向 globalSetup 起的假 SMTP */
export const mailEnv = (): Record<string, string> => ({
  NUXT_MAIL_TO: MAIL_TO,
  NUXT_MAIL_SMTP_HOST: '127.0.0.1',
  NUXT_MAIL_SMTP_PORT: process.env[SMTP_PORT_ENV] ?? '0',
  NUXT_MAIL_SMTP_USER: 'sender@example.invalid',
  NUXT_MAIL_SMTP_PASS: 'not-a-real-password',
  NUXT_MAIL_FROM_EMAIL: 'sender@example.invalid',
})

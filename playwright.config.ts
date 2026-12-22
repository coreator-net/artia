/**
 * Playwright 瀏覽器 e2e 設定（@nuxt/test-utils/playwright 官方寫法）
 *
 * - 測試在 test/browser（test/e2e 是 vitest 的 HTTP 整合測試，兩者分開）
 * - 測試站是 test/fixtures/browser-site：以 layer 延伸 artia 本體，網站設定與內容換成測試用的
 * - globalSetup 先把每個變體 `nuxt build` 一次；每個 project 的 nuxt fixture 只負責起正式 build 的伺服器，
 *   測試失敗、worker 重開時不必重新建置
 * - 埠固定 3102；同一時間只能有一個伺服器，所以 workers 固定 1
 *
 * 執行：npm run test:e2e（見 README）
 */
import { fileURLToPath } from 'node:url'
import { defineConfig, devices } from '@playwright/test'
import type { ConfigOptions } from '@nuxt/test-utils/playwright'
import { E2E_PORT, FIXTURE_ROOT, type Variant, mailEnv, outputDir } from './test/browser/support/config'

const nuxt = (variant: Variant): ConfigOptions['nuxt'] => ({
  rootDir: FIXTURE_ROOT,
  build: false,
  port: E2E_PORT,
  // 郵件指向 globalSetup 起的假 SMTP（埠在 globalSetup 之後才知道，worker 載入設定時讀得到）
  env: mailEnv(),
  nuxtConfig: { nitro: { output: { dir: outputDir(variant) } } },
})

export default defineConfig<ConfigOptions>({
  testDir: fileURLToPath(new URL('./test/browser', import.meta.url)),
  globalSetup: fileURLToPath(new URL('./test/browser/support/global-setup.ts', import.meta.url)),
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : [['list']],
  use: {
    ...devices['Desktop Chrome'],
    trace: 'retain-on-failure',
    locale: 'zh-TW',
  },
  projects: [
    {
      name: 'site',
      testIgnore: /contact-disabled\.spec\.ts/,
      use: { nuxt: nuxt('default') },
    },
    {
      // 聯絡表單關閉（site.config 的 contact.enabled: false）
      name: 'contact-disabled',
      testMatch: /contact-disabled\.spec\.ts/,
      use: { nuxt: nuxt('contact-disabled') },
    },
  ],
})

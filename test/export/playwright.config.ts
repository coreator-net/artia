/**
 * 「產出的專案」e2e（Playwright）：Arthub「我的 Artia」產的專案包真的跑得起來，而且照作者的設定排版
 *
 * - globalSetup 照 export-ignore.json 把 artia 複製到暫存資料夾、放進作品內容（見 support/exportProject.ts）
 * - 每個排版變體（support/siteConfigs.ts）換上作者的 site.config.json，用作者的啟動檔（start.bat／start.sh）安裝、建置、起站
 * - 埠固定 3391；同一時間只有一個站，所以 workers 固定 1
 *
 * 執行：npm run test:e2e:export（見 README）。設 E2E_KEEP_INSTALL=1 沿用上次裝好的 node_modules
 */
import { fileURLToPath } from 'node:url'
import { defineConfig, devices } from '@playwright/test'
import { BASE_URL } from './support/exportProject'

export default defineConfig({
  testDir: fileURLToPath(new URL('.', import.meta.url)),
  globalSetup: fileURLToPath(new URL('./support/global-setup.ts', import.meta.url)),
  outputDir: fileURLToPath(new URL('../../test-results/export', import.meta.url)),
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [['list'], ['html', { open: 'never', outputFolder: fileURLToPath(new URL('../../playwright-report/export', import.meta.url)) }]] : [['list']],
  use: {
    ...devices['Desktop Chrome'],
    // xl（1280px）以上側欄才會展開成欄位，排版的位置才看得出來
    viewport: { width: 1440, height: 900 },
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    locale: 'zh-TW',
  },
})

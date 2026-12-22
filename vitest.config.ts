/**
 * Vitest 設定（@nuxt/test-utils 官方的多專案寫法）
 *
 * - unit：純函式（排序、導覽樹、受保護內容、聯絡表單、Arthub front matter 轉換），跑在 node 環境
 * - nuxt：元件與 composable，跑在 Nuxt 執行環境，自動匯入以 mockNuxtImport 替換
 * - e2e：建置整合測試站、起站後以 HTTP 驗證伺服器 API 與頁面（見 test/e2e）
 */
import { defineConfig } from 'vitest/config'
import { defineVitestProject } from '@nuxt/test-utils/config'

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          include: ['test/unit/**/*.{test,spec}.ts'],
          environment: 'node',
        },
      },
      {
        // 整合測試：建置 test/fixtures/site（繼承 artia、內容換成測試專用）後起站，從 HTTP 打進去。
        // 只有一個站、固定埠 3101，所以檔案之間不並行。
        test: {
          name: 'e2e',
          include: ['test/e2e/**/*.{test,spec}.ts'],
          environment: 'node',
          fileParallelism: false,
          testTimeout: 60_000,
          hookTimeout: 900_000,
        },
      },
      await defineVitestProject({
        test: {
          name: 'nuxt',
          include: ['test/nuxt/**/*.{test,spec}.ts'],
          environment: 'nuxt',
          environmentOptions: {
            nuxt: {
              domEnvironment: 'happy-dom',
            },
          },
        },
      }),
    ],
  },
})

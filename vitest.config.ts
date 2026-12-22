/**
 * Vitest 設定（@nuxt/test-utils 官方的雙專案寫法）
 *
 * - unit：純函式（排序、導覽樹、受保護內容、聯絡表單、Arthub front matter 轉換），跑在 node 環境
 * - nuxt：元件與 composable，跑在 Nuxt 執行環境，自動匯入以 mockNuxtImport 替換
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

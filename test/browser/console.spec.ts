/**
 * 主要頁面載入與 hydration 時，瀏覽器不能有錯誤或 Vue 的 hydration mismatch
 */
import { expect, test } from '@nuxt/test-utils/playwright'
import type { Page } from '@playwright/test'
import { BOOK, LOCKED } from './support/content'

const pages = ['/', '/en', BOOK.page1, `/en${BOOK.page1}`, LOCKED.page, '/contact']

const collectProblems = (page: Page) => {
  const problems: string[] = []
  page.on('pageerror', error => problems.push(`pageerror: ${error.message}`))
  page.on('console', (msg) => {
    if (msg.type() === 'error' || /hydration/i.test(msg.text())) problems.push(`${msg.type()}: ${msg.text()}`)
  })
  return problems
}

for (const path of pages) {
  test(`${path} 載入沒有錯誤或 hydration mismatch`, async ({ page, goto }) => {
    const problems = collectProblems(page)
    await goto(path, { waitUntil: 'hydration' })
    await page.waitForLoadState('networkidle')
    expect(problems).toEqual([])
  })
}

test.describe('訪客在不同時區', () => {
  // 伺服器與瀏覽器時區不同（例如海外讀者）
  test.use({ timezoneId: 'America/Los_Angeles' })

  // 歷史時間軸以前用執行環境的時區格式化時間（toLocaleDateString），SSR（伺服器時區）與瀏覽器（訪客時區）
  // 結果不同，造成 hydration mismatch；現在 SSR 輸出 UTC、掛載後才換成訪客時區（LocalTime）。
  // SSR 的字也不經過 Intl：伺服器與瀏覽器的 ICU 版本不同時，同一組選項排出來的空白字元可能不同
  // （Node 24 的 ICU 78 在 zh-TW 放 U+2009），一樣會 mismatch，見 formatUtcStable
  test(`閱讀頁的歷史時間沒有 hydration mismatch`, async ({ page, goto }) => {
    const problems = collectProblems(page)
    await goto(BOOK.page1, { waitUntil: 'hydration' })
    await page.waitForLoadState('networkidle')
    expect(problems).toEqual([])
    // 掛載後換成訪客（洛杉磯）的時間：2026-01-02T08:00Z 是當地 1 月 2 日 00:00
    await expect(page.locator('time[datetime="2026-01-02T08:00:00.0000000Z"]')).toHaveText(/2026\/01\/02 上午12:00$/)
  })
})

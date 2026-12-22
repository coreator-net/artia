/**
 * 基本無障礙：用 axe 掃主要頁面（桌面與手機寬度）。
 *
 * - WCAG 2.1 A/AA：一定要守住
 * - best-practice：axe 的建議規則（地標、標題層級…）
 *
 * 違規清單附在每個測試的 attachments（axe-violations.json）。
 */
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@nuxt/test-utils/playwright'
import type { Page, TestInfo } from '@playwright/test'
import { BOOK, LOCKED } from './support/content'

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']

const pages = [
  { name: '首頁', path: '/' },
  { name: '英文首頁', path: '/en' },
  { name: '閱讀頁', path: BOOK.page1 },
  { name: '受保護頁', path: LOCKED.page },
  { name: '聯絡表單', path: '/contact' },
  { name: '續頁', path: BOOK.page2 },
  { name: '作品清單', path: '/works' },
  { name: '關於', path: '/about' },
  { name: '使用條款', path: '/terms' },
]

const scan = async (page: Page, testInfo: TestInfo, tags: string[]) => {
  const results = await new AxeBuilder({ page }).withTags(tags).analyze()
  const summary = results.violations.map(v => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    targets: v.nodes.map(n => n.target.join(' ')),
  }))
  await testInfo.attach('axe-violations.json', { body: JSON.stringify(summary, null, 2), contentType: 'application/json' })
  return summary
}

for (const { name, path } of pages) {
  test(`${name}（${path}）沒有 WCAG A/AA 違規`, async ({ page, goto }, testInfo) => {
    await goto(path, { waitUntil: 'hydration' })
    expect(await scan(page, testInfo, WCAG_TAGS)).toEqual([])
  })

  test(`${name}（${path}）沒有 best-practice 違規`, async ({ page, goto }, testInfo) => {
    await goto(path, { waitUntil: 'hydration' })
    expect(await scan(page, testInfo, ['best-practice'])).toEqual([])
  })
}

test.describe('手機寬度', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  for (const { name, path } of pages) {
    test(`${name}（${path}）手機寬度沒有 WCAG A/AA 違規`, async ({ page, goto }, testInfo) => {
      await goto(path, { waitUntil: 'hydration' })
      expect(await scan(page, testInfo, WCAG_TAGS)).toEqual([])
    })
  }

  test('閱讀頁打開側欄面板後沒有 WCAG A/AA 與 best-practice 違規', async ({ page, goto }, testInfo) => {
    await goto(BOOK.page1, { waitUntil: 'hydration' })
    await page.getByRole('button', { name: /章節、目錄與歷史/ }).click()
    await expect(page.getByRole('complementary', { name: '章節目錄' })).toBeVisible()
    expect(await scan(page, testInfo, [...WCAG_TAGS, 'best-practice'])).toEqual([])
  })
})

/**
 * 基本無障礙：用 axe 掃主要頁面（桌面與手機寬度）。
 *
 * - WCAG 2.1 A/AA：一定要守住
 * - best-practice：axe 的建議規則（地標、標題層級…）
 *
 * 違規清單附在每個測試的 attachments（axe-violations.json）。
 * 目前已知有違規的頁面標成 fixme（原因寫在 KNOWN_*），修好後從清單拿掉就會守住。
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
]

/** 已知的 WCAG 違規（新 bug，見 e2e 回報） */
const KNOWN_WCAG: Record<string, string> = {
  '/': 'color-contrast：精選書卡片的日期（.artia-card-meta）對比不足',
  '/en': 'color-contrast：精選書卡片的日期（.artia-card-meta）對比不足',
  [BOOK.page1]: 'color-contrast：歷史時間軸的相對時間與日期（.artia-sidebar-history-time／-datetime）對比不足',
  [LOCKED.page]: 'color-contrast：「此頁面沒有目錄」「沒有歷史記錄」（-empty）對比不足',
}


/** best-practice 目前每一頁都有：
 * landmark-unique（頁首兩個 nav 沒有名稱）、region（側欄標題與歷史不在地標裡）、
 * page-has-heading-one（閱讀頁沒有 h1，頁名沒顯示在內文上方）、heading-order（頁尾 h4 跳級） */
const KNOWN_BEST_PRACTICE = 'landmark-unique／region／page-has-heading-one／heading-order（新 bug，見 e2e 回報）'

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
    test.fixme(!!KNOWN_WCAG[path], KNOWN_WCAG[path])
    await goto(path, { waitUntil: 'hydration' })
    expect(await scan(page, testInfo, WCAG_TAGS)).toEqual([])
  })

  test(`${name}（${path}）沒有 best-practice 違規`, async ({ page, goto }, testInfo) => {
    test.fixme(true, KNOWN_BEST_PRACTICE)
    await goto(path, { waitUntil: 'hydration' })
    expect(await scan(page, testInfo, ['best-practice'])).toEqual([])
  })
}

test.describe('手機寬度', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  for (const { name, path } of pages) {
    test(`${name}（${path}）手機寬度沒有 WCAG A/AA 違規`, async ({ page, goto }, testInfo) => {
      // 手機寬度側欄收起來，只剩首頁精選書卡片的對比問題
      const known = path === '/' || path === '/en' ? KNOWN_WCAG[path] : undefined
      test.fixme(!!known, known)
      await goto(path, { waitUntil: 'hydration' })
      expect(await scan(page, testInfo, WCAG_TAGS)).toEqual([])
    })
  }
})

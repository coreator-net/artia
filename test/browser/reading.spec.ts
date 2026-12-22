/**
 * 閱讀頁：書籍目錄（側欄）、上一頁／下一頁、TOC 錨點、歷史時間軸、內文圖片
 */
import { expect, test } from '@nuxt/test-utils/playwright'
import type { Page } from '@playwright/test'
import { BOOK } from './support/content'
import { SITE_NAME } from './support/config'
import { nextLink, pageNumberLink, prevLink } from './support/page'

const bookMenu = (page: Page) => page.locator('aside', { has: page.getByRole('heading', { name: '章節目錄' }) })

test.describe('書籍目錄（側欄）', () => {
  test('列出書的介紹與各章，目前這一章是粗體', async ({ page, goto }) => {
    await goto(BOOK.page1, { waitUntil: 'hydration' })
    const menu = bookMenu(page)
    await expect(menu.locator(`a[href="${BOOK.intro}"]`)).toHaveAttribute('href', BOOK.intro)
    await expect(menu.getByRole('link', { name: /第一章$/ })).toHaveClass(/font-bold/)
    await expect(menu.getByRole('link', { name: /第二章/ })).not.toHaveClass(/font-bold/)
    await expect(menu).not.toContainText('草稿章')
  })

  test('點章節換頁，粗體跟著換', async ({ page, goto }) => {
    await goto(BOOK.page1, { waitUntil: 'hydration' })
    await bookMenu(page).getByRole('link', { name: /第二章/ }).click()
    await expect(page).toHaveURL(BOOK.page3)
    await expect(page.getByText('第二章的內文。')).toBeVisible()
    await expect(bookMenu(page).getByRole('link', { name: /第二章/ })).toHaveClass(/font-bold/)
  })

  // Content v3 會用檔名替沒有標題的頁面補上標題（「1. 第一章_1.md」→「第一章1」）；
  // artia-content 以 Arthub 寫的空標題為準，目錄、上一頁／下一頁、頁名都顯示「第一章 (2)」
  test('沒有標題的續頁顯示成「上一章標題 (2)」', async ({ page, goto }) => {
    await goto(BOOK.page1, { waitUntil: 'hydration' })
    await expect(bookMenu(page).getByRole('link', { name: /第一章 \(2\)/ })).toHaveAttribute('href', BOOK.page2)
    await expect(page.locator('body')).not.toContainText('第一章1')
    await goto(BOOK.page2, { waitUntil: 'hydration' })
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('第一章 (2)')
    await expect(page).toHaveTitle(/^第一章 \(2\)/)
  })

  // 書名用書籍介紹檔的 title（「E2E 測試書」），不是資料夾節點由資料夾名推出的「E2e Book」
  test('目錄頂端的書名是書的標題', async ({ page, goto }) => {
    await goto(BOOK.page1, { waitUntil: 'hydration' })
    await expect(bookMenu(page).locator(`a[href="${BOOK.intro}"]`)).toHaveText(new RegExp(BOOK.title))
  })
})

test.describe('上一頁／下一頁', () => {
  test('第一頁沒有上一頁，下一頁到續頁；頁碼標出目前頁', async ({ page, goto }) => {
    await goto(BOOK.page1, { waitUntil: 'hydration' })
    await expect(prevLink(page)).toHaveCount(0)
    await expect(pageNumberLink(page, 1)).toHaveAttribute('href', BOOK.page1)
    await expect(pageNumberLink(page, 1)).toHaveAttribute('aria-current', 'page')
    await expect(pageNumberLink(page, 3)).toHaveAttribute('href', BOOK.page3)
    await nextLink(page).click()
    await expect(page).toHaveURL(BOOK.page2)
    await expect(page.getByText('第一章續頁的內文。')).toBeVisible()
  })

  test('中間頁有上一頁和下一頁，最後一頁沒有下一頁', async ({ page, goto }) => {
    await goto(BOOK.page2, { waitUntil: 'hydration' })
    await expect(prevLink(page)).toHaveAttribute('href', BOOK.page1)
    await nextLink(page).click()
    await expect(page).toHaveURL(BOOK.page3)
    await expect(nextLink(page)).toHaveCount(0)
    await prevLink(page).click()
    await expect(page).toHaveURL(BOOK.page2)
  })

  test('草稿不算進頁碼', async ({ page, goto }) => {
    await goto(BOOK.page3, { waitUntil: 'hydration' })
    await expect(pageNumberLink(page, 4)).toHaveCount(0)
  })
})

test.describe('目錄（TOC）', () => {
  test('列出 h2／h3，點下去捲到該標題', async ({ page, goto }) => {
    await goto(BOOK.page1, { waitUntil: 'hydration' })
    const toc = page.locator('aside', { has: page.getByRole('heading', { name: '目錄', exact: true }) })
    await expect(toc.getByRole('link')).toHaveText(['出發的早晨', '路上的地圖', '地圖的角落', '抵達'])
    await expect(toc.getByRole('link', { name: '抵達' })).toHaveAttribute('href', '#抵達')

    await page.setViewportSize({ width: 1400, height: 400 })
    await toc.getByRole('link', { name: '抵達' }).click()
    await expect(page.getByRole('heading', { name: '抵達', level: 2 })).toBeInViewport()
  })

  test('直接開帶錨點的網址會停在該標題', async ({ page, goto }) => {
    await page.setViewportSize({ width: 1400, height: 400 })
    await goto(`${BOOK.page1}#${encodeURIComponent('抵達')}`, { waitUntil: 'hydration' })
    await expect(page.getByRole('heading', { name: '抵達', level: 2 })).toBeInViewport()
  })

  test('沒有標題的頁面顯示沒有目錄', async ({ page, goto }) => {
    await goto(BOOK.page2, { waitUntil: 'hydration' })
    const toc = page.locator('aside', { has: page.getByRole('heading', { name: '目錄', exact: true }) })
    await expect(toc.getByRole('link')).toHaveCount(0)
    await expect(toc).toContainText('此頁面沒有目錄')
  })
})

test.describe('歷史時間軸', () => {
  test('依紀錄列出說明與時間；修改者只有代碼，不顯示', async ({ page, goto }) => {
    await goto(BOOK.page1, { waitUntil: 'hydration' })
    const history = page.locator('aside', { has: page.getByRole('heading', { name: '歷史記錄' }) })
    await expect(history.getByText('Create Page')).toBeVisible()
    await expect(history.getByText('修正錯字')).toBeVisible()
    // 打包只給修改者的代碼（code），對讀者沒有意義，名字從哪裡來定案前不顯示
    await expect(history).not.toContainText('tester')
    await expect(history).not.toContainText('proofreader')
    await expect(history.locator('time')).toHaveCount(2)
  })

  test('沒有紀錄時顯示沒有歷史記錄', async ({ page, goto }) => {
    await goto(BOOK.page2, { waitUntil: 'hydration' })
    const history = page.locator('aside', { has: page.getByRole('heading', { name: '歷史記錄' }) })
    await expect(history).toContainText('沒有歷史記錄')
  })
})

test.describe('內文圖片', () => {
  /** 等圖片載完，回傳 naturalWidth（0 代表破圖） */
  const naturalWidth = (page: Page, alt: string) =>
    page.getByRole('img', { name: alt }).evaluate(async (img: HTMLImageElement) => {
      if (!img.complete) await new Promise(resolve => { img.onload = img.onerror = resolve })
      return img.naturalWidth
    })

  for (const prefix of ['', '/en']) {
    test(`英文檔名的圖片載得出來（${prefix || '預設語系'}）`, async ({ page, goto }) => {
      await goto(`${prefix}${BOOK.page1}`, { waitUntil: 'hydration' })
      expect(await naturalWidth(page, 'map')).toBe(32)
    })

    test(`中文檔名的圖片載得出來（${prefix || '預設語系'}）`, async ({ page, goto }) => {
      await goto(`${prefix}${BOOK.page1}`, { waitUntil: 'hydration' })
      const img = page.getByRole('img', { name: '封面插圖' })
      await expect(img).toHaveAttribute('src', /^\/content\/e2e-book\//)
      expect(await naturalWidth(page, '封面插圖')).toBe(64)
    })
  }
})

test.describe('頁面標題', () => {
  test('內容頁的 <title> 是「頁名 – 站名」', async ({ page, goto }) => {
    await goto(BOOK.page1, { waitUntil: 'hydration' })
    await expect(page).toHaveTitle(`第一章 – ${SITE_NAME}`)
  })
})

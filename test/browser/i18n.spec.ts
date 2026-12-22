/**
 * i18n（prefix_except_default）：預設語系沒有前綴、英文有 /en 前綴；
 * 切換語系停在同一篇；站內連結帶著目前語系；<html lang>、hreflang、canonical
 */
import { expect, test } from '@nuxt/test-utils/playwright'
import type { Page } from '@playwright/test'
import { BOOK } from './support/content'
import { E2E_PORT } from './support/config'
import { nextLink } from './support/page'

const ORIGIN = `http://127.0.0.1:${E2E_PORT}`

/** 頁面上所有站內連結（排除資產與錨點） */
const internalLinks = (page: Page) =>
  page.locator('a[href^="/"]').evaluateAll(links =>
    links.map(a => a.getAttribute('href')!).filter(href => !href.startsWith('/_nuxt/') && !href.startsWith('/__')))

test.describe('語系網址', () => {
  test('預設語系沒有前綴，<html lang> 是 zh-TW', async ({ page, goto }) => {
    const res = await goto(BOOK.page1, { waitUntil: 'hydration' })
    expect(res?.status()).toBe(200)
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-TW')
    await expect(page.getByRole('banner')).toContainText('首頁')
  })

  test('英文有 /en 前綴，<html lang> 是 en-US，介面是英文', async ({ page, goto }) => {
    const res = await goto(`/en${BOOK.page1}`, { waitUntil: 'hydration' })
    expect(res?.status()).toBe(200)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
    await expect(page.getByRole('banner')).toContainText('Home')
    await expect(page.getByRole('heading', { name: 'Chapters' })).toBeVisible()
    await expect(page.getByText('第一章開頭的段落。')).toBeVisible()
  })

  test('預設語系不接受 /zh-TW 前綴（不產生重複網址）', async ({ request }) => {
    const res = await request.get(`/zh-TW${BOOK.page1}`, { maxRedirects: 0 })
    // 導回無前綴網址或 404 都可以，就是不能 200 出一份重複內容
    expect(res.status()).not.toBe(200)
  })
})

test.describe('語系切換', () => {
  test('從中文切英文停在同一篇，再切回來也是', async ({ page, goto }) => {
    await goto(BOOK.page3, { waitUntil: 'hydration' })
    await page.getByRole('banner').getByRole('link', { name: 'English' }).click()
    await expect(page).toHaveURL(`/en${BOOK.page3}`)
    await expect(page.getByText('第二章的內文。')).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')

    await page.getByRole('banner').getByRole('link', { name: '繁體中文' }).click()
    await expect(page).toHaveURL(BOOK.page3)
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-TW')
  })

  test('首頁切語系', async ({ page, goto }) => {
    await goto('/', { waitUntil: 'hydration' })
    await page.getByRole('banner').getByRole('link', { name: 'English' }).click()
    await expect(page).toHaveURL('/en')
    await expect(page.getByRole('heading', { name: 'Recent Content' })).toBeVisible()
  })
})

test.describe('站內連結帶著目前語系', () => {
  for (const path of ['/en', `/en${BOOK.page1}`, '/en/contact']) {
    test(`${path} 的站內連結都在 /en 底下（語系切換連結除外）`, async ({ page, goto }) => {
      await goto(path, { waitUntil: 'hydration' })
      const switcher = await page.getByRole('banner').getByRole('link', { name: '繁體中文' }).getAttribute('href')
      const links = (await internalLinks(page)).filter(href => href !== switcher && href !== '/favicon.ico')
      expect(links.length).toBeGreaterThan(0)
      expect(links.filter(href => href !== '/en' && !href.startsWith('/en/'))).toEqual([])
    })
  }

  test('英文頁裡 client 端導覽（側欄、上一頁／下一頁、精選書）都留在 /en', async ({ page, goto }) => {
    await goto(`/en${BOOK.page1}`, { waitUntil: 'hydration' })
    await nextLink(page).click()
    await expect(page).toHaveURL(`/en${BOOK.page2}`)
    await page.getByRole('link', { name: /第二章/ }).first().click()
    await expect(page).toHaveURL(`/en${BOOK.page3}`)

    await page.getByRole('banner').getByRole('link', { name: 'Home' }).click()
    await expect(page).toHaveURL('/en')
    await page.getByRole('heading', { name: 'E2E 測試書' }).click()
    await expect(page).toHaveURL(`/en${BOOK.page1}`)
  })

  test('Markdown 內文裡的站內連結帶著目前語系', async ({ page, goto }) => {
    await goto(BOOK.page3, { waitUntil: 'hydration' })
    await expect(page.getByRole('link', { name: '回到第一章' })).toHaveAttribute('href', BOOK.page1)
    await goto(`/en${BOOK.page3}`, { waitUntil: 'hydration' })
    const link = page.getByRole('link', { name: '回到第一章' })
    await expect(link).toHaveAttribute('href', `/en${BOOK.page1}`)
    await link.click()
    await expect(page).toHaveURL(`/en${BOOK.page1}`)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
  })

  test('英文首頁的內容清單介紹按鈕到 /en 的介紹頁', async ({ page, goto }) => {
    await goto('/en', { waitUntil: 'hydration' })
    await page.getByRole('button', { name: BOOK.title, exact: true }).locator('xpath=following-sibling::button').click()
    await expect(page).toHaveURL(`/en${BOOK.intro}`)
  })
})

test.describe('SEO：hreflang、canonical（測試設定有 site.url）', () => {
  // 介面頁（首頁、/contact）每個語系各是一頁：canonical 指向自己，並列出各語系的 hreflang
  for (const [path, zh, en] of [['/', '/', '/en'], ['/en', '/', '/en'], ['/contact', '/contact', '/en/contact'], ['/en/contact', '/contact', '/en/contact']] as const) {
    test(`介面頁 ${path}：canonical 指向自己，hreflang 列出兩個語系`, async ({ page, goto }) => {
      await goto(path, { waitUntil: 'hydration' })
      const canonical = page.locator('link[rel="canonical"]')
      await expect(canonical).toHaveCount(1)
      expect(new URL((await canonical.getAttribute('href'))!).pathname).toBe(path)
      await expect(page.locator('link[rel="alternate"][hreflang="zh-TW"]')).toHaveAttribute('href', new RegExp(`^${ORIGIN}${zh === '/' ? '/?' : zh}$`))
      await expect(page.locator('link[rel="alternate"][hreflang="en-US"]')).toHaveAttribute('href', `${ORIGIN}${en}`)
      await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveCount(1)
    })
  }

  // 內容頁只有一份語言：canonical 一律指向預設語系的網址，不輸出 hreflang（artia-siteconfig 的設計）
  for (const path of [BOOK.page1, `/en${BOOK.page1}`]) {
    test(`內容頁 ${path}：canonical 指向預設語系的同一篇，不輸出 hreflang`, async ({ page, goto }) => {
      await goto(path, { waitUntil: 'hydration' })
      const canonical = page.locator('link[rel="canonical"]')
      await expect(canonical).toHaveCount(1)
      await expect(canonical).toHaveAttribute('href', `${ORIGIN}${BOOK.page1}`)
      await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(0)
    })
  }

  test('client 端換頁後 canonical 跟著換', async ({ page, goto }) => {
    await goto(BOOK.page1, { waitUntil: 'hydration' })
    await nextLink(page).click()
    await expect(page).toHaveURL(BOOK.page2)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${ORIGIN}${BOOK.page2}`)
  })

  test('/en 底下的介面字都是英文', async ({ page, goto }) => {
    await goto(`/en${BOOK.page1}`, { waitUntil: 'hydration' })
    for (const zh of ['目錄', '此頁面沒有目錄', '關於我們', '聯絡方式', '使用條款']) {
      await expect(page.locator('body')).not.toContainText(zh)
    }
    await goto(`/en/content/e2e-locked/0000-0101`, { waitUntil: 'hydration' })
    await expect(page.locator('main')).not.toContainText('此內容受密碼保護')
    await expect(page.getByPlaceholder('請輸入密碼')).toHaveCount(0)
  })
})

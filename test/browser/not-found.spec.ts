/**
 * 404：不存在的內容、不存在的語系路徑（純 HTTP 的 404／畸形編碼／轉址由 test/e2e/site.spec.ts 涵蓋）
 */
import { expect, test } from '@nuxt/test-utils/playwright'
import { BOOK } from './support/content'

test.describe('不存在的內容', () => {
  test('內容 API 對不存在的內容回 404', async ({ request }) => {
    const res = await request.get('/api/content/content/e2e-book/no-such-page')
    expect(res.status()).toBe(404)
  })

  test('草稿當作不存在', async ({ request }) => {
    expect((await request.get(`/api/content${BOOK.draft}`)).status()).toBe(404)
  })

  for (const path of ['/content/e2e-book/no-such-page', '/en/content/e2e-book/no-such-page', BOOK.draft]) {
    test(`${path} 回 404 並顯示找不到頁面`, async ({ page, goto }) => {
      const res = await goto(path, { waitUntil: 'hydration' })
      expect(res?.status()).toBe(404)
      await expect(page.getByTestId('error-page')).toBeVisible()
      await expect(page.locator('body')).toContainText(path.startsWith('/en') ? 'Page Not Found' : '找不到頁面')
    })
  }

  test('不存在的語系前綴（/fr/…）回 404', async ({ request }) => {
    expect((await request.get('/fr/content/e2e-book/no-such-page')).status()).toBe(404)
    expect((await request.get('/ja')).status()).toBe(404)
  })

  // 網址最後一段是現有內容的 ID 時，任何前綴都 301 到正規網址（不是 200 出一份重複內容）
  test('不存在的語系前綴接現有內容，301 到正規網址', async ({ request }) => {
    const res = await request.get(`/fr${BOOK.page1}`, { maxRedirects: 0 })
    expect(res.status()).toBe(301)
    expect(decodeURI(new URL(res.headers().location!, 'http://x').pathname)).toBe(BOOK.page1)
  })

  // 頁首的「關於」以前連到不存在的 /about；現在關於頁與使用條款有內容才列連結。
  // 除了狀態碼也看畫面，避免把錯誤頁當成正常頁
  test('頁首與頁尾的連結都不是死連結', async ({ page, goto }) => {
    await goto('/', { waitUntil: 'hydration' })
    const hrefs = await page.locator('header a[href^="/"], footer a[href^="/"]').evaluateAll(as => [...new Set(as.map(a => a.getAttribute('href')!))])
    expect(hrefs).toEqual(expect.arrayContaining(['/about', '/contact', '/terms']))
    for (const href of hrefs) {
      const res = await goto(href, { waitUntil: 'hydration' })
      expect(res?.status(), href).toBe(200)
      await expect(page.locator('main'), href).not.toContainText(/Content not found|Loading or not found|找不到頁面|Page Not Found/)
    }
  })

})

test('健康檢查 /api/health 回 ok', async ({ request }) => {
  const res = await request.get('/api/health')
  expect(res.status()).toBe(200)
  expect(await res.json()).toMatchObject({ status: 'ok' })
})

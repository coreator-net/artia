/**
 * 受保護內容：解鎖前看不到內文（畫面、SSR HTML、__NUXT__、client 端導覽載入的資料、
 * 首頁清單與搜尋都不能有祕密標記）；密碼錯有錯誤訊息；密碼對之後內文與目錄同時出現；密碼走 POST body
 *
 * 純 HTTP 的檢查（內容 API、Content 的 SQL dump／query 端點、頻率限制）由 test/e2e/site.spec.ts 涵蓋
 */
import { gunzipSync } from 'node:zlib'
import { expect, test } from '@nuxt/test-utils/playwright'
import type { Page } from '@playwright/test'
import { BODY_MARKERS, DESCRIPTION_MARKER, LOCKED, SECRET_MARKERS } from './support/content'

const expectNoSecret = (text: string, markers: string[] = SECRET_MARKERS) => {
  for (const marker of markers) expect(text, `不該出現 ${marker}`).not.toContain(marker)
}

/** 瀏覽器裡的 Nuxt payload：window.__NUXT__（config）與 #__NUXT_DATA__（useAsyncData 的資料） */
const nuxtPayload = (page: Page) => page.evaluate(() =>
  JSON.stringify((window as unknown as { __NUXT__?: unknown }).__NUXT__ ?? null)
  + (document.getElementById('__NUXT_DATA__')?.textContent ?? ''))

const unlock = async (page: Page, password: string) => {
  await page.getByPlaceholder('請輸入密碼').fill(password)
  await page.getByRole('button', { name: '解鎖' }).click()
}

const tocOf = (page: Page) => page.locator('aside', { has: page.getByRole('heading', { name: '目錄', exact: true }) })

test.describe('受保護內容：解鎖前', () => {
  test('畫面只有密碼框，沒有內文與目錄', async ({ page, goto }) => {
    await goto(LOCKED.page, { waitUntil: 'hydration' })
    await expect(page.getByRole('heading', { name: /此內容受密碼保護/ })).toBeVisible()
    await expect(page.getByPlaceholder('請輸入密碼')).toBeVisible()
    expectNoSecret(await page.locator('body').innerText())
    await expect(tocOf(page).getByRole('link')).toHaveCount(0)
  })

  test('SSR HTML 原始碼（含 __NUXT__ payload）沒有內文', async ({ request }) => {
    const res = await request.get(LOCKED.page)
    expect(res.status()).toBe(200)
    expectNoSecret(await res.text(), BODY_MARKERS)
  })

  test('瀏覽器裡的 __NUXT__ 沒有內文', async ({ page, goto }) => {
    await goto(LOCKED.page, { waitUntil: 'hydration' })
    expectNoSecret(await nuxtPayload(page), BODY_MARKERS)
  })

  test('SSR HTML 與 __NUXT__ 也沒有 description', async ({ page, goto, request }) => {
    expectNoSecret(await (await request.get(LOCKED.page)).text(), [DESCRIPTION_MARKER])
    await goto(LOCKED.page, { waitUntil: 'hydration' })
    expectNoSecret(await nuxtPayload(page), [DESCRIPTION_MARKER])
  })

  test('內容 API 不帶密碼時不回傳內文與密碼雜湊', async ({ request }) => {
    const res = await request.get(`/api/content${LOCKED.page}`)
    expect(res.status()).toBe(200)
    const body = await res.json()
    expect(body._passwordRequired).toBe(true)
    expect(body.body).toBeNull()
    expect(body).not.toHaveProperty('passwordHash')
    expectNoSecret(JSON.stringify(body), BODY_MARKERS)
  })

  test('client 端導覽後，瀏覽器載入的資料沒有祕密標記', async ({ page, goto }) => {
    const bodies: string[] = []
    page.on('response', async (res) => {
      if (!res.url().includes('/__nuxt_content/') && !res.url().includes('/api/')) return
      const raw = await res.body().catch(() => Buffer.alloc(0))
      let text = raw.toString('utf8')
      try { text += gunzipSync(Buffer.from(text, 'base64')).toString('utf8') } catch { /* 不是 dump */ }
      bodies.push(text)
    })
    await goto('/contact', { waitUntil: 'hydration' })
    await page.getByRole('banner').getByRole('link', { name: '首頁' }).click()
    await page.getByPlaceholder('搜尋內容...').fill('密室')
    await expect(page.getByRole('heading', { name: /搜尋結果/ })).toBeVisible()
    await page.waitForLoadState('networkidle')
    for (const text of bodies) expectNoSecret(text)
    // 瀏覽器端的 Content 資料庫（WASM SQLite）也不該有
    expectNoSecret(await page.locator('body').innerText())
  })

  test('首頁 HTML、最新內容（全部載入後）與搜尋結果都沒有祕密標記', async ({ page, goto, request }) => {
    expectNoSecret(await (await request.get('/')).text())

    await goto('/', { waitUntil: 'hydration' })
    const loadMore = page.getByRole('button', { name: '載入更多' })
    while (await loadMore.isVisible()) await loadMore.click()
    await expect(page.getByRole('heading', { name: '密室' })).toBeVisible()
    expectNoSecret(await page.locator('body').innerText())

    await page.getByPlaceholder('搜尋內容...').fill('LOCKED')
    await expect(page.getByText('沒有找到相關內容')).toBeVisible()
  })
})

test.describe('受保護內容：輸入密碼', () => {
  test('沒輸入就送出，提示要輸入密碼', async ({ page, goto }) => {
    await goto(LOCKED.page, { waitUntil: 'hydration' })
    await page.getByRole('button', { name: '解鎖' }).click()
    await expect(page.getByText('請輸入密碼', { exact: true }).last()).toBeVisible()
  })

  test('密碼錯有錯誤訊息，內文仍然看不到', async ({ page, goto }) => {
    await goto(LOCKED.page, { waitUntil: 'hydration' })
    await unlock(page, 'wrong-password')
    await expect(page.getByText('密碼錯誤')).toBeVisible()
    await expect(page.getByPlaceholder('請輸入密碼')).toHaveAttribute('aria-invalid', 'true')
    expectNoSecret(await page.locator('body').innerText())
  })

  test('密碼對之後內文與目錄同時出現', async ({ page, goto }) => {
    await goto(LOCKED.page, { waitUntil: 'hydration' })
    await unlock(page, LOCKED.password)
    await expect(page.getByText('LOCKED-SENTINEL 只有輸入密碼才看得到的內文。')).toBeVisible()
    await expect(page.getByRole('heading', { name: '密室的門' })).toBeVisible()
    await expect(tocOf(page).getByRole('link', { name: '密室的門' })).toBeVisible()
    await expect(page.getByPlaceholder('請輸入密碼')).toHaveCount(0)
  })

  test('解鎖後重新整理會回到上鎖狀態（密碼不留在網址或儲存空間）', async ({ page, goto }) => {
    await goto(LOCKED.page, { waitUntil: 'hydration' })
    await unlock(page, LOCKED.password)
    await expect(page.getByText(/LOCKED-SENTINEL/)).toBeVisible()
    expect(page.url()).not.toContain('password')

    await page.reload()
    await expect(page.getByPlaceholder('請輸入密碼')).toBeVisible()
    expectNoSecret(await page.locator('body').innerText())
  })

  test('在英文語系也能解鎖', async ({ page, goto }) => {
    await goto(`/en${LOCKED.page}`, { waitUntil: 'hydration' })
    await page.locator('input[type=password]').fill(LOCKED.password)
    await page.locator('form button[type=submit]').click()
    await expect(page.getByText(/LOCKED-SENTINEL/)).toBeVisible()
  })

  test('密碼用 POST body 送，不放在網址', async ({ page, goto }) => {
    await goto(LOCKED.page, { waitUntil: 'hydration' })
    const request = page.waitForRequest(req => req.url().includes('/api/content/'))
    await unlock(page, LOCKED.password)
    const req = await request
    expect(req.method()).toBe('POST')
    expect(req.url()).not.toContain('password')
    expect(req.postData() ?? '').toContain('password')
  })

})

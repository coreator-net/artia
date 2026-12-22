/**
 * 聯絡表單關閉（site.config 的 contact.enabled: false，例如沒設郵件的部署）：
 * 站台照常運作；頁首不顯示「聯絡」連結；/contact 告知目前未開放；API 不寄信
 */
import { expect, test } from '@nuxt/test-utils/playwright'

test('站台照常運作', async ({ page, goto }) => {
  const res = await goto('/', { waitUntil: 'hydration' })
  expect(res?.status()).toBe(200)
  await expect(page.getByRole('heading', { name: 'Hero E2E' })).toBeVisible()
})

// 郵件設定（假 SMTP）照樣給，關閉與否只看 contact.enabled
test('API 回 503 contact-unavailable，不會寄信', async ({ request }) => {
  const res = await request.post('/api/contact', {
    data: { name: 'a', email: 'a@example.invalid', subject: 's', message: 'm' },
  })
  expect(res.status()).toBe(503)
  expect(await res.json()).toMatchObject({ data: { code: 'contact-unavailable' } })
})

test('頁首與頁尾都沒有聯絡連結（兩個語系）', async ({ page, goto }) => {
  for (const path of ['/', '/en']) {
    await goto(path, { waitUntil: 'hydration' })
    // 頁首（banner）與頁尾（contentinfo）；Hero 的按鈕是站台設定自己指定的，不在這裡管
    await expect(page.getByRole('banner').locator('a[href$="/contact"]')).toHaveCount(0)
    await expect(page.getByRole('contentinfo').locator('a[href$="/contact"]')).toHaveCount(0)
  }
  await expect(page.getByRole('banner').getByRole('link', { name: 'Contact' })).toHaveCount(0)
})

test('/en/contact 也顯示未開放（英文）', async ({ page, goto }) => {
  await goto('/en/contact', { waitUntil: 'hydration' })
  await expect(page.locator('form')).toHaveCount(0)
  await expect(page.getByText('The contact form is not open at the moment.')).toBeVisible()
  await expect(page.locator('main')).not.toContainText('目前未開放聯絡')
})

test('/contact 顯示目前未開放聯絡，沒有表單', async ({ page, goto }) => {
  await goto('/contact', { waitUntil: 'hydration' })
  await expect(page.getByText('目前未開放聯絡')).toBeVisible()
  await expect(page.locator('form')).toHaveCount(0)
  await expect(page.locator('main')).not.toContainText('Contact form is not enabled')
})

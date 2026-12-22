/**
 * 關於頁（/about）與使用條款（/terms）：內容來自 site.config 的 about、terms（測試設定見 site.config.e2e.json）
 * 沒內容時的行為（不列連結、頁面只說明沒有）在 contact-disabled.spec.ts（那個變體也沒有關於頁與條款）
 */
import { expect, test } from '@nuxt/test-utils/playwright'

test('頁首與頁尾列出關於；頁尾列出使用條款，點了打得開', async ({ page, goto }) => {
  await goto('/', { waitUntil: 'hydration' })
  await expect(page.getByRole('banner').getByRole('link', { name: '關於' })).toHaveAttribute('href', '/about')
  await page.getByRole('contentinfo').getByRole('link', { name: '使用條款' }).click()
  await expect(page).toHaveURL('/terms')
  await expect(page.getByRole('heading', { level: 1, name: '使用條款' })).toBeVisible()
})

test('關於頁顯示設定的內文，依語系分段', async ({ page, goto }) => {
  const res = await goto('/about', { waitUntil: 'hydration' })
  expect(res?.status()).toBe(200)
  await expect(page.getByRole('heading', { level: 1, name: '關於' })).toBeVisible()
  await expect(page.getByTestId('about-body').locator('p')).toHaveText(['ABOUT-E2E 第一段', '第二段'])

  await goto('/en/about', { waitUntil: 'hydration' })
  await expect(page.getByRole('heading', { level: 1, name: 'About' })).toBeVisible()
  await expect(page.getByTestId('about-body')).toHaveText('ABOUT-E2E first paragraph')
})

test('使用條款帶入站主、站名、生效日期與補充條款；聯絡表單開放時請讀者用它聯絡', async ({ page, goto }) => {
  const res = await goto('/terms', { waitUntil: 'hydration' })
  expect(res?.status()).toBe(200)
  await expect(page.getByText('生效日期：2026-01-01')).toBeVisible()
  await expect(page.getByTestId('terms-scope')).toContainText('本條款由 E2E 站主（以下稱「站主」）訂定，適用於您瀏覽與閱讀「Artia E2E」上的內容。')
  await expect(page.getByTestId('terms-additional')).toContainText('TERMS-E2E 補充條款')
  await expect(page.getByTestId('terms-contact').getByRole('link')).toHaveAttribute('href', '/contact')

  await goto('/en/terms', { waitUntil: 'hydration' })
  await expect(page.getByRole('heading', { level: 1, name: 'Terms of use' })).toBeVisible()
  await expect(page.getByTestId('terms-scope')).toContainText('These terms are set by E2E 站主')
})

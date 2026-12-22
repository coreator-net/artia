/**
 * 聯絡表單（測試設定 contact.enabled: true；郵件經 nodemailer 寄到 globalSetup 起的假 SMTP，不會真的寄出）
 *
 * 純 API 的行為（欄位驗證、誘捕欄位、頻率限制、錯誤碼）由 test/e2e/site.spec.ts 涵蓋；
 * 這裡只看畫面。伺服器同一 IP 每 10 分鐘限 5 次，真的打到 API 的測試請控制在這個數量內。
 */
import { expect, test } from '@nuxt/test-utils/playwright'
import type { Page } from '@playwright/test'

const fill = async (page: Page, values: Partial<Record<'name' | 'email' | 'subject' | 'message', string>>) => {
  if (values.name !== undefined) await page.getByLabel('您的姓名').fill(values.name)
  if (values.email !== undefined) await page.getByLabel('電子郵件').fill(values.email)
  if (values.subject !== undefined) await page.getByLabel('主旨').fill(values.subject)
  if (values.message !== undefined) await page.getByLabel('訊息內容').fill(values.message)
}

const valid = {
  name: '測試者',
  email: 'tester@example.invalid',
  subject: 'e2e 主旨',
  message: 'e2e 訊息內容',
}

test.describe('聯絡表單', () => {
  test.beforeEach(async ({ goto }) => {
    await goto('/contact', { waitUntil: 'hydration' })
  })

  test('顯示標題與四個欄位', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1, name: '聯絡我們' })).toBeVisible()
    for (const label of ['您的姓名', '電子郵件', '主旨', '訊息內容']) {
      await expect(page.getByLabel(label)).toBeVisible()
    }
  })

  test('全部空白送出，每個欄位都有錯誤訊息，不會呼叫 API', async ({ page }) => {
    let called = false
    page.on('request', (req) => { if (req.url().includes('/api/contact')) called = true })
    await page.getByRole('button', { name: '送出訊息' }).click()
    for (const message of ['請輸入姓名', '請輸入電子郵件', '請輸入主旨', '請輸入訊息內容']) {
      await expect(page.getByText(message)).toBeVisible()
    }
    expect(called).toBe(false)
  })

  test('電子郵件格式不對有錯誤訊息', async ({ page }) => {
    await fill(page, { ...valid, email: 'not-an-email' })
    // type=email 的瀏覽器驗證會擋住送出；表單自己的驗證要在 novalidate 或繞過時也成立
    await page.locator('form').evaluate((form: HTMLFormElement) => { form.noValidate = true })
    await page.getByRole('button', { name: '送出訊息' }).click()
    await expect(page.getByText('請輸入有效的電子郵件')).toBeVisible()
  })

  test('只填空白字元也算沒填', async ({ page }) => {
    await fill(page, { ...valid, name: '   ' })
    await page.getByRole('button', { name: '送出訊息' }).click()
    await expect(page.getByText('請輸入姓名')).toBeVisible()
  })

  test('填好送出：API 收到表單內容、畫面顯示成功並清空表單', async ({ page }) => {
    await fill(page, valid)
    const [request, response] = await Promise.all([
      page.waitForRequest(req => req.url().endsWith('/api/contact')),
      page.waitForResponse(res => res.url().endsWith('/api/contact')),
      page.getByRole('button', { name: '送出訊息' }).click(),
    ])
    expect(request.method()).toBe('POST')
    expect(request.postDataJSON()).toMatchObject(valid)
    expect(response.status()).toBe(200)
    expect(await response.json()).toMatchObject({ success: true })
    await expect(page.getByText('訊息已成功送出！我們會盡快回覆您。')).toBeVisible()
    await expect(page.locator('form')).toHaveCount(0)
  })

  test('送出中按鈕停用並顯示傳送中', async ({ page }) => {
    await fill(page, valid)
    let release!: () => void
    await page.route('**/api/contact', async (route) => {
      await new Promise<void>(resolve => { release = resolve })
      await route.continue()
    })
    await page.getByRole('button', { name: '送出訊息' }).click()
    await expect(page.getByRole('button', { name: '傳送中...' })).toBeDisabled()
    await expect(page.getByLabel('您的姓名')).toBeDisabled()
    release()
    await expect(page.getByText('訊息已成功送出！我們會盡快回覆您。')).toBeVisible()
  })

  test('API 失敗時顯示錯誤訊息，表單內容保留', async ({ page }) => {
    await fill(page, valid)
    await page.route('**/api/contact', route => route.fulfill({ status: 500, body: 'boom' }))
    await page.getByRole('button', { name: '送出訊息' }).click()
    await expect(page.getByText('送出失敗，請稍後再試。')).toBeVisible()
    await expect(page.getByLabel('您的姓名')).toHaveValue(valid.name)
  })
})

test.describe('聯絡表單：伺服器回錯誤碼', () => {
  test.beforeEach(async ({ goto }) => {
    await goto('/contact', { waitUntil: 'hydration' })
  })

  // 伺服器的錯誤一律是 HTTP 錯誤，錯誤碼在 data.code（見 shared/types/contact.ts）
  const failWith = (page: Page, status: number, data: Record<string, unknown>) =>
    page.route('**/api/contact', route => route.fulfill({
      status,
      contentType: 'application/json',
      body: JSON.stringify({ statusCode: status, data }),
    }))

  for (const [status, code, message] of [
    [429, 'rate-limited', '送出太頻繁了，請稍後再試。'],
    [502, 'send-failed', '郵件寄送失敗，請稍後再試。'],
  ] as const) {
    test(`${code}（${status}）顯示對應訊息，表單內容保留`, async ({ page }) => {
      await fill(page, valid)
      await failWith(page, status, { code })
      await page.getByRole('button', { name: '送出訊息' }).click()
      await expect(page.getByRole('alert')).toHaveText(message)
      await expect(page.getByLabel('您的姓名')).toHaveValue(valid.name)
    })
  }

  test('invalid-form（400）把伺服器列的欄位錯誤標在欄位上', async ({ page }) => {
    await fill(page, valid)
    await failWith(page, 400, { code: 'invalid-form', fields: { email: 'invalid' } })
    await page.getByRole('button', { name: '送出訊息' }).click()
    await expect(page.getByRole('alert')).toHaveText('表單內容有誤，請檢查後再送出。')
    await expect(page.getByText('請輸入有效的電子郵件')).toBeVisible()
  })

  test('contact-unavailable（503）改成顯示無法寄信，送出按鈕停用', async ({ page }) => {
    await fill(page, valid)
    await failWith(page, 503, { code: 'contact-unavailable' })
    await page.getByRole('button', { name: '送出訊息' }).click()
    await expect(page.getByTestId('contact-mail-unavailable')).toHaveText('目前無法寄信，請改用其他方式聯絡，或稍後再試。')
    await expect(page.getByRole('button', { name: '送出訊息' })).toBeDisabled()
  })
})

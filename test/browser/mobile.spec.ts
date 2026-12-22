/**
 * 手機寬度：頁首選單、側欄（書籍目錄）的開合，以及滑動換頁
 */
import { expect, test } from '@nuxt/test-utils/playwright'
import { devices } from '@playwright/test'
import type { Locator } from '@playwright/test'
import { BOOK } from './support/content'
import { nextLink } from './support/page'

const { defaultBrowserType: _ignored, ...pixel } = devices['Pixel 7']
test.use(pixel)

/** 從 target 的中心模擬水平滑動（dx < 0 為左滑）；事件從 target 冒泡到內文區的監聽 */
const swipe = (target: Locator, dx: number) =>
  target.first().evaluate((el, dx) => {
    const rect = el.getBoundingClientRect()
    const x = rect.left + rect.width / 2
    const y = rect.top + rect.height / 2
    const touch = (clientX: number) => new Touch({ identifier: 1, target: el, clientX, clientY: y, screenX: clientX, screenY: y })
    el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, changedTouches: [touch(x)], touches: [touch(x)] }))
    el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, changedTouches: [touch(x + dx)], touches: [] }))
  }, dx)

test.describe('手機頁首', () => {
  test('桌面版選單收起來，只剩選單按鈕', async ({ page, goto }) => {
    await goto('/', { waitUntil: 'hydration' })
    await expect(page.getByRole('banner').getByRole('link', { name: '聯絡我們' })).toBeHidden()
    await expect(page.getByRole('banner').getByRole('button')).toBeVisible()
  })

  test('選單按鈕可以打開選單，裡面有導覽與語系切換，再按一次收起', async ({ page, goto }) => {
    await goto('/', { waitUntil: 'hydration' })
    const button = page.getByRole('banner').getByRole('button', { name: /選單|menu/i })
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await button.click()
    await expect(button).toHaveAttribute('aria-expanded', 'true')
    await expect(page.getByRole('banner').getByRole('link', { name: '聯絡我們' })).toBeVisible()
    await page.getByRole('banner').getByRole('link', { name: 'English' }).click()
    await expect(page).toHaveURL('/en')
    const enButton = page.getByRole('banner').getByRole('button', { name: /menu/i })
    await enButton.click()
    await enButton.click()
    await expect(page.getByRole('banner').getByRole('link', { name: 'Contact' })).toBeHidden()
  })

  test('打開選單後焦點移到第一個連結，按 Esc 收起並把焦點還給選單按鈕', async ({ page, goto }) => {
    await goto('/', { waitUntil: 'hydration' })
    const button = page.getByRole('banner').getByRole('button', { name: /選單/ })
    await button.click()
    await expect(button).toHaveAttribute('aria-expanded', 'true')
    await expect(page.getByRole('banner').getByRole('link', { name: '首頁' }).last()).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await expect(button).toBeFocused()
    await expect(page.getByRole('banner').getByRole('link', { name: '聯絡我們' })).toBeHidden()
  })

  test('在選單裡點連結會換頁並收起選單', async ({ page, goto }) => {
    await goto('/', { waitUntil: 'hydration' })
    const button = page.getByRole('banner').getByRole('button', { name: /選單/ })
    await button.click()
    await page.getByRole('banner').getByRole('link', { name: '聯絡我們' }).click()
    await expect(page).toHaveURL('/contact')
    await expect(button).toHaveAttribute('aria-expanded', 'false')
  })
})

test.describe('手機閱讀頁', () => {
  test('內文佔滿寬度，上一頁／下一頁看得到', async ({ page, goto }) => {
    await goto(BOOK.page1, { waitUntil: 'hydration' })
    await expect(page.getByText('第一章開頭的段落。')).toBeVisible()
    await expect(nextLink(page)).toBeVisible()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBeLessThanOrEqual(0)
  })

  // 書籍目錄、TOC、歷史在 xl 以下收起來；內容上方有一顆開關把它們展開
  test('有按鈕可以打開書籍目錄並跳章，再收起來', async ({ page, goto }) => {
    await goto(BOOK.page1, { waitUntil: 'hydration' })
    const toggle = page.getByRole('button', { name: /章節、目錄與歷史/ })
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    const panel = page.locator(`#${await toggle.getAttribute('aria-controls')}`)
    const menu = panel.getByRole('complementary', { name: '章節目錄' })
    await expect(menu).toBeVisible()
    await expect(panel.getByRole('complementary', { name: '目錄', exact: true })).toBeVisible()
    await expect(panel.getByRole('complementary', { name: '歷史記錄' })).toBeVisible()
    await menu.getByRole('link', { name: /第二章/ }).click()
    await expect(page).toHaveURL(BOOK.page3)
    await expect(panel).toBeHidden()
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })

  test('側欄開關可以用鍵盤操作：Enter 打開、Esc 收起並回到按鈕', async ({ page, goto }) => {
    await goto(BOOK.page1, { waitUntil: 'hydration' })
    const toggle = page.getByRole('button', { name: /章節、目錄與歷史/ })
    await toggle.focus()
    await page.keyboard.press('Enter')
    const panel = page.locator(`#${await toggle.getAttribute('aria-controls')}`)
    await expect(panel).toBeVisible()
    expect(await panel.evaluate(el => el.contains(document.activeElement))).toBe(true)
    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
    await expect(toggle).toBeFocused()
  })

  test('在內文左滑到下一頁、右滑回上一頁', async ({ page, goto }) => {
    await goto(BOOK.page1, { waitUntil: 'hydration' })
    await swipe(page.getByText('第一章開頭的段落。'), -120)
    await expect(page).toHaveURL(BOOK.page2)
    await expect(page.getByText('第一章續頁的內文。')).toBeVisible()
    await swipe(page.getByText('第一章續頁的內文。'), 120)
    await expect(page).toHaveURL(BOOK.page1)
  })

  test('滑動距離太短不換頁', async ({ page, goto }) => {
    await goto(BOOK.page1, { waitUntil: 'hydration' })
    await swipe(page.getByText('第一章開頭的段落。'), -30)
    await page.waitForTimeout(500)
    await expect(page).toHaveURL(BOOK.page1)
  })

  test('在頁首或頁尾滑動不換頁（只有內文區會）', async ({ page, goto }) => {
    await goto(BOOK.page1, { waitUntil: 'hydration' })
    await swipe(page.getByRole('contentinfo'), -120)
    await page.waitForTimeout(500)
    await expect(page).toHaveURL(BOOK.page1)
  })

  // 對照組：同一頁從內文段落起手的滑動會換頁，確認下面兩個測試不換頁是因為起點在表格／程式碼
  test('第二章從段落右滑回上一頁', async ({ page, goto }) => {
    await goto(BOOK.page3, { waitUntil: 'hydration' })
    await swipe(page.getByText('第二章的內文。'), 120)
    await expect(page).toHaveURL(BOOK.page2)
  })

  for (const selector of ['main pre', 'main table']) {
    test(`橫向捲動 ${selector.split(' ')[1]} 不會換頁`, async ({ page, goto }) => {
      await goto(BOOK.page3, { waitUntil: 'hydration' })
      await swipe(page.locator(selector), 120)
      await page.waitForTimeout(500)
      await expect(page).toHaveURL(BOOK.page3)
    })
  }
})

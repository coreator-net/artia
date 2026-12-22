/**
 * 首頁：頁首導覽、Hero、最新內容、精選書、內容清單，以及連結點下去到對的頁
 */
import { expect, test } from '@nuxt/test-utils/playwright'
import { BOOK, DRAFT_MARKER, LOCKED } from './support/content'
import { SITE_NAME } from './support/config'

test.describe('首頁', () => {
  test.beforeEach(async ({ goto }) => {
    await goto('/', { waitUntil: 'hydration' })
  })

  test('頁首顯示站名與導覽連結', async ({ page }) => {
    const header = page.getByRole('banner')
    await expect(header.getByRole('link', { name: SITE_NAME })).toHaveAttribute('href', '/')
    await expect(header.getByRole('link', { name: '首頁' })).toHaveAttribute('href', '/')
    await expect(header.getByRole('link', { name: '聯絡我們' })).toHaveAttribute('href', '/contact')
    await expect(header.getByRole('link', { name: 'English' })).toHaveAttribute('href', '/en')
  })

  test('Hero 顯示 site.config 的標題與說明', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1, name: 'Hero E2E' })).toBeVisible()
    await expect(page.getByText('e2e hero description')).toBeVisible()
  })

  test('Hero 的次要按鈕到聯絡表單', async ({ page }) => {
    await page.getByRole('main').getByRole('link', { name: '聯絡我們' }).click()
    await expect(page).toHaveURL('/contact')
    await expect(page.getByRole('heading', { level: 1, name: '聯絡我們' })).toBeVisible()
  })

  // 「探索作品」連到作品清單頁 /works（內容路徑 /content 沒有文件，以前連過去是死連結）
  test('Hero 的主要按鈕「探索作品」不是死連結', async ({ page }) => {
    const link = page.getByRole('main').getByRole('link', { name: '探索作品' })
    await expect(link).toHaveAttribute('href', '/works')
    await link.click()
    await expect(page).toHaveURL('/works')
    await expect(page.getByRole('heading', { level: 1, name: '所有作品' })).toBeVisible()
    await expect(page.locator('main').getByRole('link', { name: new RegExp(BOOK.title) })).toHaveAttribute('href', BOOK.page1)
    await expect(page.locator('main')).not.toContainText(/Error|Loading or not found/)
  })

  test('最新內容依修改時間由新到舊，筆數受 RECENT_LIMIT 限制，載入更多會補上', async ({ page }) => {
    const recent = page.locator('section', { has: page.getByRole('heading', { name: '最新內容' }) }).last()
    const titles = recent.locator('li h3')
    await expect(titles).toHaveCount(3)
    await expect(titles.nth(0)).toHaveText('第二章')
    await expect(titles.nth(1)).toHaveText('第一章')

    await recent.getByRole('button', { name: '載入更多' }).click()
    await expect(titles).toHaveCount(4)
    await expect(recent.getByRole('button', { name: '載入更多' })).toBeHidden()
  })

  test('最新內容的排序按鈕可以切成由舊到新', async ({ page }) => {
    const recent = page.locator('section', { has: page.getByRole('heading', { name: '最新內容' }) }).last()
    await recent.getByTitle('最新優先').click()
    // 由舊到新：最舊的頁面是上鎖書的「密室」（2026-02-02）
    await expect(recent.locator('li h3').first()).toHaveText('密室')
  })

  test('最新內容點下去到該篇', async ({ page }) => {
    await page.getByRole('link', { name: /第二章/ }).first().click()
    await expect(page).toHaveURL(BOOK.page3)
    await expect(page.getByText('第二章的內文。')).toBeVisible()
  })

  test('搜尋找得到標題，找不到時顯示沒有結果', async ({ page }) => {
    const recent = page.locator('section', { has: page.getByPlaceholder('搜尋內容...') }).last()
    await page.getByPlaceholder('搜尋內容...').fill('第二章')
    await expect(recent.getByRole('heading', { name: /搜尋結果/ })).toBeVisible()
    await expect(recent.locator('li h3')).toHaveText(['第二章'])

    await page.getByPlaceholder('搜尋內容...').fill('不存在的字串xyz')
    await expect(recent.getByText('沒有找到相關內容')).toBeVisible()
  })

  test('精選書顯示書名，點下去到書的第一頁', async ({ page }) => {
    const featured = page.locator('section', { has: page.getByRole('heading', { name: 'Featured E2E' }) }).last()
    await expect(featured.getByRole('heading', { name: BOOK.title })).toBeVisible()
    await expect(featured.getByRole('heading', { name: LOCKED.title })).toBeVisible()
    await featured.getByRole('link', { name: new RegExp(BOOK.title) }).click()
    await expect(page).toHaveURL(BOOK.page1)
    await expect(page.getByText('第一章開頭的段落。')).toBeVisible()
  })

  test('內容清單展開資料夾後列出章節，點章節到該頁', async ({ page }) => {
    const nav = page.locator('aside', { has: page.getByRole('heading', { name: '內容清單' }) })
    // 資料夾顯示書名（介紹檔的標題），不是由資料夾名推出來的「E2e Book」
    const folder = nav.getByRole('button', { name: BOOK.title, exact: true })
    await expect(nav.getByRole('link', { name: /第二章/ })).toHaveCount(0)
    await folder.click()
    await nav.getByRole('link', { name: /第二章/ }).click()
    await expect(page).toHaveURL(BOOK.page3)
  })

  test('內容清單的介紹按鈕到書的介紹頁', async ({ page }) => {
    const nav = page.locator('aside', { has: page.getByRole('heading', { name: '內容清單' }) })
    await nav.getByRole('button', { name: BOOK.title, exact: true }).locator('xpath=following-sibling::button').click()
    await expect(page).toHaveURL(BOOK.intro)
    await expect(page.getByText('這是 E2E 測試書的介紹頁。')).toBeVisible()
  })

  test('草稿不出現在首頁任何地方', async ({ page }) => {
    await expect(page.locator('body')).not.toContainText('草稿章')
    await expect(page.locator('body')).not.toContainText(DRAFT_MARKER)
  })

  // 曾經有除錯字串「(navigation: exists, length: 0)」（4fdc03d 修好），這裡釘住不再出現
  test('不出現除錯字串', async ({ page }) => {
    await expect(page.locator('body')).not.toContainText('navigation: exists')
    await expect(page.locator('body')).not.toContainText('length:')
  })
})

// 精選書卡片的連結以前內容是 <figure>（figcaption 是頭像字），可存取名稱只剩頭像字（例如「E」）
test('精選書卡片連結的可存取名稱包含書名', async ({ page, goto }) => {
  await goto('/', { waitUntil: 'hydration' })
  const featured = page.locator('section', { has: page.getByRole('heading', { name: 'Featured E2E' }) }).last()
  await expect(featured.getByRole('link', { name: new RegExp(`^${BOOK.title}`) })).toHaveCount(1)
})

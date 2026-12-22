/**
 * 變體甲（support/siteConfigs.ts 的 VARIANT_A）：每個位置都用到、精選書順序跟預設相反
 *
 * 專案是照 Arthub「產專案＋內容」的規則產出、用作者的啟動檔跑起來的（見 support/exportProject.ts）
 */
import { blocks, expect, expectArea, expectStackedInOrder, test } from './support/fixtures'
import { BOOKS, READ_PAGE } from './support/siteConfigs'

test.use({ variant: 'a' })

test.describe('甲：首頁', () => {
  test.beforeEach(async ({ page, config }) => {
    void config
    await page.goto('/', { waitUntil: 'networkidle' })
  })

  test('站名在頁首與分頁標題、標語與版權在頁尾', async ({ page, config }) => {
    await expect(page.getByRole('banner').getByRole('link', { name: config.siteName, exact: true })).toBeVisible()
    await expect(page).toHaveTitle(new RegExp(config.siteName))
    await expect(page.getByRole('contentinfo')).toContainText(config.slogan)
    await expect(page.getByRole('contentinfo')).toContainText(`© ${config.siteName}`)
  })

  test('各區塊在設定的位置：hero 上方、精選左、最新中、導覽與作者右（導覽在上）', async ({ page, config }) => {
    const b = blocks(page, config)
    await expectArea(page, b.hero, 'top')
    await expectArea(page, b.featured, 'left')
    await expectArea(page, b.recent, 'center')
    await expectArea(page, b.navigation, 'right')
    await expectArea(page, b.author, 'right')
    await expectStackedInOrder([b.navigation, b.author])
  })

  test('visible: false 的區塊不出現，其他區塊各只出現一次', async ({ page, config }) => {
    const b = blocks(page, config)
    await expect(b.history).toHaveCount(0)
    await expect(b.heroHeading).toHaveCount(1)
    await expect(b.featured).toHaveCount(1)
    await expect(b.recentHeading).toHaveCount(1)
    await expect(b.navigation).toHaveCount(1)
    await expect(b.author).toHaveCount(1)
  })

  test('精選書照 featuredBookCodes 的順序，不存在的代碼略過', async ({ page, config }) => {
    const featured = blocks(page, config).featured
    await expect(featured.getByRole('heading', { level: 3 })).toHaveText([BOOKS.c.title, BOOKS.a.title])
  })

  test('精選書點下去到那本書的第一頁', async ({ page, config }) => {
    await blocks(page, config).featured.getByRole('link', { name: new RegExp(`^${BOOKS.c.title}`) }).click()
    await expect(page).toHaveURL(BOOKS.c.page)
    await expect(page.getByText('丙之一的內文。')).toBeVisible()
  })
})

test.describe('甲：閱讀頁', () => {
  test.beforeEach(async ({ page, config }) => {
    void config
    await page.goto(READ_PAGE.path, { waitUntil: 'networkidle' })
  })

  test('文章在主內容裡', async ({ page }) => {
    await expect(page.getByRole('main').getByRole('heading', { level: 1, name: READ_PAGE.title })).toBeVisible()
    await expect(page.getByRole('main')).toContainText('甲之一的內文。')
  })

  test('各區塊在設定的位置：作者上方、文章目錄左、書籍目錄右、歷史下方', async ({ page, config }) => {
    const b = blocks(page, config)
    await expectArea(page, b.author, 'top')
    await expectArea(page, b.toc, 'left')
    await expectArea(page, b.bookmenu, 'right')
    await expectArea(page, b.history, 'bottom')
    await expect(b.toc.getByRole('link', { name: READ_PAGE.heading })).toBeVisible()
    await expect(b.history).toContainText(READ_PAGE.commit)
  })

  test('visible: false 的作品導覽不出現', async ({ page, config }) => {
    await expect(blocks(page, config).navigation).toHaveCount(0)
  })
})

test.describe('甲：窄螢幕', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  // 窄螢幕側欄類的區塊會收起來（不管放在哪個位置），要能從「章節、目錄與歷史」按鈕打開；
  // 放在上方／下方的（甲的作者在上、歷史在下）以前不在面板裡，窄螢幕就完全看不到
  test('閱讀頁：放在上方與下方的作者、歷史也收進面板，打開看得到', async ({ page, config }) => {
    await page.goto(READ_PAGE.path, { waitUntil: 'networkidle' })
    const b = blocks(page, config)
    await expect(b.author).toBeHidden()
    await page.getByRole('button', { name: '章節、目錄與歷史' }).click()
    await expect(b.author.filter({ visible: true })).toHaveCount(1)
    await expect(b.history.filter({ visible: true })).toContainText(READ_PAGE.commit)
    await expect(b.toc.filter({ visible: true })).toHaveCount(1)
    await expect(b.bookmenu.filter({ visible: true })).toHaveCount(1)
  })
})

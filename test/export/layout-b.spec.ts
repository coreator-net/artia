/**
 * 變體乙（support/siteConfigs.ts 的 VARIANT_B）：首頁中間沒有任何看得見的區塊、hero 在下方、精選只挑一本；
 * 閱讀頁同一側放兩個區塊
 */
import { blocks, expect, expectArea, expectStackedInOrder, test } from './support/fixtures'
import { BOOKS, READ_PAGE } from './support/siteConfigs'

test.use({ variant: 'b' })

test.describe('乙：首頁', () => {
  test.beforeEach(async ({ page, config }) => {
    void config
    await page.goto('/', { waitUntil: 'networkidle' })
  })

  test('站名與標語換成乙站的', async ({ page, config }) => {
    await expect(page.getByRole('banner').getByRole('link', { name: config.siteName, exact: true })).toBeVisible()
    await expect(page).toHaveTitle(new RegExp(config.siteName))
    await expect(page.getByRole('contentinfo')).toContainText(config.slogan)
  })

  test('各區塊在設定的位置：精選與作者左（精選在上）、導覽右、hero 下方', async ({ page, config }) => {
    const b = blocks(page, config)
    await expectArea(page, b.featured, 'left')
    await expectArea(page, b.author, 'left')
    await expectStackedInOrder([b.featured, b.author])
    await expectArea(page, b.navigation, 'right')
    await expectArea(page, b.hero, 'bottom')
  })

  // 中間唯一的區塊收起來了：首頁不能自己補上預設的 hero／精選／最新內容
  test('中間沒有可見區塊時不補預設區塊：收起來的最新內容不出現，hero 與精選不重複', async ({ page, config }) => {
    const b = blocks(page, config)
    await expect(b.recentHeading).toHaveCount(0)
    await expect(page.getByPlaceholder('搜尋內容...')).toHaveCount(0)
    await expect(b.heroHeading).toHaveCount(1)
    await expect(b.featured).toHaveCount(1)
    await expect(page.getByRole('main').getByRole('heading')).toHaveCount(0)
  })

  test('精選只有 featuredBookCodes 挑的那一本', async ({ page, config }) => {
    await expect(blocks(page, config).featured.getByRole('heading', { level: 3 })).toHaveText([BOOKS.b.title])
  })
})

test.describe('乙：閱讀頁', () => {
  test.beforeEach(async ({ page, config }) => {
    void config
    await page.goto(READ_PAGE.path, { waitUntil: 'networkidle' })
  })

  test('各區塊在設定的位置：書籍目錄與導覽左（書籍目錄在上）、文章目錄右、作者下方', async ({ page, config }) => {
    const b = blocks(page, config)
    await expectArea(page, b.bookmenu, 'left')
    await expectArea(page, b.navigation, 'left')
    await expectStackedInOrder([b.bookmenu, b.navigation])
    await expectArea(page, b.toc, 'right')
    await expectArea(page, b.author, 'bottom')
  })

  test('visible: false 的歷史不出現', async ({ page, config }) => {
    await expect(blocks(page, config).history).toHaveCount(0)
    await expect(page.getByText(READ_PAGE.commit)).toHaveCount(0)
  })
})

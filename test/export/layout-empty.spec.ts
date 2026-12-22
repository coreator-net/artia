/**
 * 變體丙（support/siteConfigs.ts 的 VARIANT_EMPTY）：layout.home 與 layout.read 都是空陣列。
 * 文件（docs/LAYOUT.md）說「"home": [] 代表首頁不放任何區塊」
 */
import { blocks, expect, test } from './support/fixtures'
import { READ_PAGE } from './support/siteConfigs'

test.use({ variant: 'empty' })

const ALL = ['hero', 'featured', 'navigation', 'author', 'history', 'bookmenu', 'toc'] as const

test('首頁不放任何區塊，頁首頁尾照常', async ({ page, config }) => {
  await page.goto('/', { waitUntil: 'networkidle' })
  await expect(page.getByRole('banner').getByRole('link', { name: config.siteName, exact: true })).toBeVisible()
  await expect(page.getByRole('contentinfo')).toContainText(config.slogan)
  const b = blocks(page, config)
  for (const kind of ALL) await expect(b[kind], kind).toHaveCount(0)
  await expect(b.recentHeading).toHaveCount(0)
  await expect(page.getByRole('main').getByRole('heading')).toHaveCount(0)
})

test('閱讀頁只有文章本身', async ({ page, config }) => {
  await page.goto(READ_PAGE.path, { waitUntil: 'networkidle' })
  await expect(page.getByRole('main').getByRole('heading', { level: 1, name: READ_PAGE.title })).toBeVisible()
  const b = blocks(page, config)
  for (const kind of ALL) await expect(b[kind], kind).toHaveCount(0)
  await expect(page.getByRole('complementary')).toHaveCount(0)
})

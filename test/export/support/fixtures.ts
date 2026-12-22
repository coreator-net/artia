/**
 * 每個排版變體一個 worker：寫入作者的 site.config.json → 跑啟動檔（第一次會 npm ci，再建置、起站）→ 測完收掉。
 *
 * 換變體就是換 worker（spec 檔用 test.use({ variant }) 指定），workers 固定 1，所以同一時間只有一個站在 3391。
 */
import { test as base, expect, type Locator, type Page } from '@playwright/test'
import { type Launch, isServing, launch, stop, waitUntilStarted, writeSiteConfig } from './exportProject'
import { VARIANTS, type Variant, type VariantName, siteConfigText } from './siteConfigs'

/** 第一次要 npm ci（幾分鐘）再建置；給足時間 */
const LAUNCH_TIMEOUT = 20 * 60_000

export const test = base.extend<{ config: Variant }, { variant: VariantName, site: Launch }>({
  variant: ['a', { scope: 'worker', option: true }],
  site: [async ({ variant }, use) => {
    if (await isServing()) throw new Error('埠 3391 已經有東西在跑，先關掉它再測')
    writeSiteConfig(siteConfigText(VARIANTS[variant]))
    const run = launch()
    try {
      await waitUntilStarted(run, LAUNCH_TIMEOUT)
      await use(run)
    }
    finally {
      await stop(run)
    }
  }, { scope: 'worker', timeout: LAUNCH_TIMEOUT + 60_000 }],
  // 測試裡用到 site 才會起站；config 是這個變體的期待值
  config: async ({ variant, site }, use) => {
    void site
    await use(VARIANTS[variant])
  },
})

export { expect }

type Box = { x: number, y: number, width: number, height: number }

const boxOf = async (locator: Locator, { mustBeVisible = true } = {}): Promise<Box> => {
  // 主內容可以是空的（中間沒有區塊的首頁）：高度 0 算「看不見」，但位置還是在
  if (mustBeVisible) await expect(locator).toBeVisible()
  else await expect(locator).toBeAttached()
  const box = await locator.boundingBox()
  if (!box) throw new Error(`拿不到位置：${String(locator)}`)
  return box
}

/** 1px 的誤差（小數像素） */
const EPS = 1

/**
 * 區塊在畫面上的哪個位置，以主內容（<main>）為準：
 * - top：整塊在 main 上面；bottom：整塊在 main 下面
 * - left：整塊在 main 左邊；right：整塊在 main 右邊
 * - center：整塊在 main 裡面
 */
export async function expectArea(page: Page, block: Locator, area: 'top' | 'left' | 'center' | 'right' | 'bottom') {
  const main = await boxOf(page.getByRole('main'), { mustBeVisible: false })
  const box = await boxOf(block)
  const where = {
    top: box.y + box.height <= main.y + EPS,
    bottom: box.y >= main.y + main.height - EPS,
    left: box.x + box.width <= main.x + EPS,
    right: box.x >= main.x + main.width - EPS,
    center: box.x >= main.x - EPS && box.x + box.width <= main.x + main.width + EPS
      && box.y >= main.y - EPS && box.y + box.height <= main.y + main.height + EPS,
  }
  expect(where[area], `${String(block)} 應該在 ${area}（區塊 ${JSON.stringify(box)}，main ${JSON.stringify(main)}）`).toBe(true)
}

/** 同一個位置裡，照給的順序由上往下排 */
export async function expectStackedInOrder(blocks: Locator[]) {
  const boxes = await Promise.all(blocks.map(block => boxOf(block)))
  for (let i = 1; i < boxes.length; i++) {
    expect(boxes[i]!.y, `${String(blocks[i])} 應該在 ${String(blocks[i - 1])} 下面`).toBeGreaterThanOrEqual(boxes[i - 1]!.y + boxes[i - 1]!.height - EPS)
  }
}

/** 首頁與閱讀頁各區塊的定位（用畫面上看得到的標題與地標名稱） */
export const blocks = (page: Page, config: Variant) => ({
  hero: page.locator('header').filter({ has: page.getByRole('heading', { level: 1, name: config.heroTitle, exact: true }) }),
  heroHeading: page.getByRole('heading', { level: 1, name: config.heroTitle, exact: true }),
  featured: page.getByRole('region', { name: config.featuredTitle, exact: true }),
  recentHeading: page.getByRole('heading', { level: 2, name: '最新內容', exact: true }),
  recent: page.locator('section').filter({ has: page.getByRole('heading', { level: 2, name: '最新內容', exact: true }) }).last(),
  navigation: page.getByRole('complementary', { name: `${config.siteName}導覽`, exact: true }),
  author: page.getByRole('complementary', { name: config.authorName, exact: true }),
  history: page.getByRole('complementary', { name: '歷史記錄', exact: true }),
  bookmenu: page.getByRole('complementary', { name: '章節目錄', exact: true }),
  toc: page.getByRole('complementary', { name: '目錄', exact: true }),
})

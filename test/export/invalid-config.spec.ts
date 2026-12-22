/**
 * 作者的 site.config.json 有錯時，產出的專案怎麼反應（照 artia 的設計：site-config/index.ts 在建置時驗證）：
 * 啟動檔在「建置」這一步停下來、結束碼 1、印出「建置失敗」的說明，並逐條列出哪個欄位、哪裡錯；網站不會起來
 */
import { expect, test } from './support/fixtures'
import { type Launch, isServing, launch, stop, waitUntilStarted, writeSiteConfig } from './support/exportProject'
import { VARIANT_A, VARIANT_B, type Variant, siteConfigText } from './support/siteConfigs'

/** 第一個跑到的測試可能要先 npm ci */
test.setTimeout(20 * 60_000)

async function launchUntilExit(text: string): Promise<{ code: number | null, output: string }> {
  expect(await isServing(), '埠 3391 已經有東西在跑').toBe(false)
  writeSiteConfig(text)
  const run: Launch = launch()
  try {
    const code = await run.exited
    return { code, output: run.output() }
  }
  finally {
    await stop(run)
  }
}

const withChanges = (variant: Variant, change: (config: Record<string, any>) => void) => {
  const config = JSON.parse(siteConfigText(variant)) as Record<string, any>
  change(config)
  return JSON.stringify(config, null, 2)
}

test('格式說明不合：列出每個錯的欄位，建置失敗、網站沒有起來', async () => {
  const { code, output } = await launchUntilExit(withChanges(VARIANT_A, (config) => {
    config.layout.home[0].area = 'middle'
    config.site.smtpPassword = 'not-a-secret'
    config.home.recentLimit = 'three'
  }))
  expect(code, output).toBe(1)
  expect(output).toMatch(/site\.config\.json 有 3 個問題/)
  expect(output).toContain('layout.home[0].area：只能是 "top"、"left"、"center"、"right"、"bottom" 其中之一')
  expect(output).toContain('site.smtpPassword：不認得的欄位')
  expect(output).toContain('home.recentLimit：型別應該是')
  expect(output).toContain('建置失敗，請看上面的訊息（常見原因：site.config.json 有欄位寫錯）。')
  // 第一次執行（還沒裝套件）也一樣是「建置失敗」，不能在安裝那一步就被誤報成「安裝套件失敗（常見原因：沒有網路）」
  expect(output).not.toContain('安裝套件失敗')
  expect(output).not.toContain('網站已啟動')
  expect(await isServing()).toBe(false)
})

test('同一頁同一種區塊放兩次（格式說明表達不了的規則）也擋下來', async () => {
  const { code, output } = await launchUntilExit(withChanges(VARIANT_B, (config) => {
    // 乙的首頁有 5 項（上限 6），hero 在 [4]
    config.layout.home.push({ kind: 'hero', area: 'top' })
  }))
  expect(code, output).toBe(1)
  expect(output).toContain('layout.home[5].kind：「hero」在 layout.home[4] 已經出現過，同一頁每種區塊只能放一次')
  expect(output).toContain('建置失敗')
  expect(await isServing()).toBe(false)
})

test('不是合法的 JSON 也擋下來', async () => {
  const { code, output } = await launchUntilExit(`${siteConfigText(VARIANT_A).trimEnd().slice(0, -1)},\n`)
  expect(code, output).toBe(1)
  expect(output).toContain('不是合法的 JSON')
  expect(output).toContain('建置失敗')
  expect(await isServing()).toBe(false)
})

test('改回正確的設定，同一個專案再跑一次就起得來', async ({ page }) => {
  writeSiteConfig(siteConfigText(VARIANT_A))
  const run = launch()
  try {
    await waitUntilStarted(run, 15 * 60_000)
    await page.goto('/')
    await expect(page.getByRole('banner').getByRole('link', { name: VARIANT_A.siteName, exact: true })).toBeVisible()
  }
  finally {
    await stop(run)
  }
})

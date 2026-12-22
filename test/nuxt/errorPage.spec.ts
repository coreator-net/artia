/**
 * 錯誤頁（app/error.vue）：404 與其他錯誤都只顯示翻譯過的說明，不顯示伺服器的英文訊息
 * HTTP 狀態碼本身由 e2e（test/e2e/site.spec.ts）從真正的回應驗證
 */
import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ErrorPage from '~/error.vue'

function mountError(statusCode: number, message: string) {
  return mountSuspended(ErrorPage, { props: { error: { statusCode, message, statusMessage: message } as never } })
}

describe('error.vue', () => {
  it('404：顯示「找不到頁面」與回首頁按鈕', async () => {
    const page = await mountError(404, 'Content not found')

    expect(page.find('[data-testid="error-page"]').text()).toContain('找不到頁面')
    expect(page.find('[data-testid="error-page"] button').text()).toBe('回到首頁')
    expect(page.text()).not.toContain('Content not found')
  })

  it('其他錯誤：顯示翻譯過的錯誤，不顯示伺服器的英文訊息', async () => {
    const page = await mountError(500, '[GET] "/api/content/x": 500 Internal Server Error')

    expect(page.find('[data-testid="error-page"]').text()).toContain('內容載入失敗，請稍後再試。')
    expect(page.text()).not.toContain('Internal Server Error')
  })
})

/**
 * 密碼保護內容：以密碼向內容 API 換取完整內容（密碼放在 POST body，不放網址）
 */
import type { ContentPageResponse, UnlockContentRequest } from '#shared/types/content'
import { contentApiUrl } from '~/utils/contentPath'

/**
 * 驗證失敗的原因（給畫面挑翻譯用，不帶伺服器的英文訊息）
 * - incorrect：內容 API 回 401，密碼不對
 * - failed：其他錯誤（網路、伺服器錯誤……），請讀者重試
 */
export type VerifyPasswordFailure = 'incorrect' | 'failed'

export type VerifyPasswordResult =
  | { success: true; content: ContentPageResponse }
  | { success: false; reason: VerifyPasswordFailure }

/** ofetch 的 FetchError 把 HTTP 狀態碼放在 statusCode（舊版是 status） */
function httpStatusOf(error: unknown): number | undefined {
  const e = error as { statusCode?: number; status?: number } | null
  return e?.statusCode ?? e?.status
}

export const useProtectedContent = () => {
  /** contentPath 是內容路徑（見 useContentPath），不是帶語系前綴的路由路徑 */
  const verifyPassword = async (contentPath: string, password: string): Promise<VerifyPasswordResult> => {
    try {
      const content = await $fetch<ContentPageResponse>(contentApiUrl(contentPath), {
        method: 'POST',
        body: { password } satisfies UnlockContentRequest,
      })
      return { success: true, content }
    } catch (error: unknown) {
      return { success: false, reason: httpStatusOf(error) === 401 ? 'incorrect' : 'failed' }
    }
  }

  return {
    verifyPassword,
  }
}

/**
 * 密碼保護內容：以密碼向內容 API 換取完整內容
 */
import type { ContentPageResponse } from '#shared/types/content'
import { contentApiUrl } from '~/utils/contentPath'

export type VerifyPasswordResult =
  | { success: true; content: ContentPageResponse }
  | { success: false; error: string }

export const useProtectedContent = () => {
  /** contentPath 是內容路徑（見 useContentPath），不是帶語系前綴的路由路徑 */
  const verifyPassword = async (contentPath: string, password: string): Promise<VerifyPasswordResult> => {
    try {
      const content = await $fetch<ContentPageResponse>(contentApiUrl(contentPath), {
        query: { password },
      })
      return { success: true, content }
    } catch (error: unknown) {
      const message = (error as { data?: { message?: string } })?.data?.message
      return { success: false, error: message || 'Invalid password' }
    }
  }

  return {
    verifyPassword,
  }
}

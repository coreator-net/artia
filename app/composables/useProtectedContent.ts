/**
 * 密碼保護內容：以密碼向內容 API 換取完整內容
 */
import type { ContentPageResponse } from '#shared/types/content'

export type VerifyPasswordResult =
  | { success: true; content: ContentPageResponse }
  | { success: false; error: string }

export const useProtectedContent = () => {
  const verifyPassword = async (path: string, password: string): Promise<VerifyPasswordResult> => {
    try {
      const content = await $fetch<ContentPageResponse>(`/api/content${toContentPath(path)}`, {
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

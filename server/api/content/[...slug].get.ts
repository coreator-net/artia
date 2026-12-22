/**
 * 內容頁 API（GET）：依路徑取得內容。受保護頁只回上鎖的摘要；密碼以 POST 送（見 [...slug].post.ts）。
 *
 * 頁面由 SSR 呼叫，SEO 不受影響。
 */
import { defineHandler, getRouterParam } from 'nuxt/server'
import type { ContentPageResponse } from '#shared/types/content'

export default defineHandler(async (event): Promise<ContentPageResponse> => {
  const content = await findPublishedContent(event, getRouterParam(event, 'slug'))
  return content.protected ? lockedSummary(content) : content
})

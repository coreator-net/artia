/**
 * 內容頁 API：依路徑取得內容，並處理密碼保護
 *
 * 頁面由 SSR 呼叫，SEO 不受影響；受保護的頁面在提供正確密碼前不回傳內文。
 */
import { createError, defineHandler, getQuery, getRouterParam } from 'nuxt/server'
import type { ContentCollectionItem } from '@nuxt/content'
// Content v3 的伺服器端查詢：自動匯入版本已標為 deprecated，官方改為從 @nuxt/content/server 匯入
import { queryCollection } from '@nuxt/content/server'

export default defineHandler(async (event) => {
  const path = slugToContentPath(getRouterParam(event, 'slug'))

  const published = () =>
    queryCollection(event, 'content')
      .where('draft', '=', false)
      .where('partial', '=', false)

  // 先以頁面路徑精確查詢；找不到時以最後一段當 Arthub ID 再查一次
  const content: ContentCollectionItem | null =
    (await published().path(path).first())
    ?? (await published().where('arthubId', '=', lastPathSegment(path)).first())

  if (!content) {
    throw createError({ statusCode: 404, message: 'Content not found' })
  }

  const { password } = getQuery<{ password?: string }>(event)
  const result = resolveProtectedContent(content, password || undefined)

  if (result.status === 'invalid-password') {
    throw createError({ statusCode: 401, message: 'Invalid password' })
  }

  return result.content
})

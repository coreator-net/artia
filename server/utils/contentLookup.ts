/**
 * 內容 API 共用的查詢：路由參數 → 已發布的內容
 */
import { createError } from 'nuxt/server'
import type { ContentCollectionItem } from '@nuxt/content'
// Content v3 的伺服器端查詢：自動匯入版本已標為 deprecated，官方改為從 @nuxt/content/server 匯入
import { queryCollection } from '@nuxt/content/server'

/**
 * 找已發布（非草稿、非片段）的內容：先以頁面路徑精確查詢；找不到時以最後一段當 Arthub ID 再查一次
 * （頁面會再把這種非正規網址 301 轉到正規網址）。
 * 路徑編碼不合法回 400，找不到回 404。
 */
/** queryCollection 接受的請求事件 */
type ContentQueryEvent = Parameters<typeof queryCollection>[0]

export async function findPublishedContent(event: ContentQueryEvent, slug: string | undefined): Promise<ContentCollectionItem> {
  const parsed = parseContentSlug(slug)
  if (!parsed.ok) {
    throw createError({ statusCode: 400, message: 'Malformed content path' })
  }

  const published = () =>
    queryCollection(event, 'content')
      .where('draft', '=', false)
      .where('partial', '=', false)

  const content: ContentCollectionItem | null =
    (await published().path(parsed.path).first())
    ?? (await published().where('arthubId', '=', lastPathSegment(parsed.path)).first())

  if (!content) {
    throw createError({ statusCode: 404, message: 'Content not found' })
  }
  return content
}

/** 讀出建置期打包進伺服器的受保護內容（見 protectedContentStore.ts） */
export async function readProtectedContent(stem: string): Promise<ProtectedContentRecord | undefined> {
  const store = await useStorage(`assets:${PROTECTED_CONTENT_STORE.baseName}`)
    .getItem<Record<string, ProtectedContentRecord>>(PROTECTED_CONTENT_STORE.key)
  return store?.[stem]
}

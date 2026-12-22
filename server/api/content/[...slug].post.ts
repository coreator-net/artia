/**
 * 內容頁 API（POST { password }）：以密碼換取受保護頁的完整內容
 *
 * 密碼放在 body（不放查詢字串，避免進到存取紀錄與瀏覽紀錄）；同一個來源對同一頁有嘗試次數上限。
 * 公開頁不需要密碼，照常回完整內容。
 */
import { createError, defineHandler, getRequestIP, getRouterParam, readBody } from 'nuxt/server'
import type { ContentPageResponse } from '#shared/types/content'

/** 同一個來源對同一頁每 10 分鐘最多 10 次 */
const limiter = createRateLimiter({ limit: 10, windowMs: 10 * 60 * 1000 })

export default defineHandler(async (event): Promise<ContentPageResponse> => {
  const content = await findPublishedContent(event, getRouterParam(event, 'slug'))
  if (!content.protected) return content

  const limit = limiter.hit(`${getRequestIP(event) ?? 'unknown'} ${content.path}`)
  if (!limit.allowed) {
    event.res.headers.set('retry-after', String(limit.retryAfterSeconds))
    throw createError({ statusCode: 429, message: 'Too many attempts' })
  }

  const body = await readBody<Partial<Record<string, unknown>>>(event)
  const password = typeof body?.password === 'string' ? body.password : ''

  const record = await readProtectedContent(content.stem)
  if (!record) {
    // 建置產物跟資料庫對不上：維持上鎖，記錯誤
    console.error(`[content] 找不到受保護內容的完整內文：${content.stem}`)
    throw createError({ statusCode: 500, message: 'Protected content unavailable' })
  }

  if (!password || !(await verifyContentPassword(password, record.passwordHash))) {
    throw createError({ statusCode: 401, message: 'Invalid password' })
  }

  return {
    ...content,
    ...record.details,
    body: record.body as typeof content.body,
    _protected: true,
    _authenticated: true,
  }
})

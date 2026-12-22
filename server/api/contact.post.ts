/**
 * 聯絡表單送出：頻率限制 → 能不能寄 → 誘捕欄位 → 欄位驗證 → 寄信
 * 回應契約見 shared/types/contact.ts（錯誤碼放在錯誤回應的 data.code）。
 */
import { createError, defineHandler, getRequestIP, readBody } from 'nuxt/server'
import type { ContactErrorData, ContactSentResponse } from '#shared/types/contact'

/** 同一個來源 IP 每 10 分鐘最多送 5 次 */
const limiter = createRateLimiter({ limit: 5, windowMs: 10 * 60 * 1000 })

const STATUS: Record<ContactErrorData['code'], number> = {
  'invalid-form': 400,
  'rate-limited': 429,
  'contact-unavailable': 503,
  'send-failed': 502,
}

const fail = (data: ContactErrorData) => createError({ statusCode: STATUS[data.code], data })

export default defineHandler(async (event): Promise<ContactSentResponse> => {
  const limit = limiter.hit(getRequestIP(event) ?? 'unknown')
  if (!limit.allowed) {
    event.res.headers.set('retry-after', String(limit.retryAfterSeconds))
    throw fail({ code: 'rate-limited' })
  }

  const mail = currentContactMail()
  if (!mail.available) {
    throw fail({ code: 'contact-unavailable' })
  }

  const body = await readBody(event)
  if (isContactHoneypotFilled(body)) {
    return { success: true }
  }

  const parsed = parseContactForm(body)
  if (!parsed.ok) {
    throw fail({ code: 'invalid-form', fields: parsed.issues })
  }

  const result = await sendContactMail(parsed.form, mail.settings)
  if (!result.sent) {
    console.error('[contact] 寄信失敗：', result.error instanceof Error ? result.error.message : result.error)
    throw fail({ code: 'send-failed' })
  }
  return { success: true }
})

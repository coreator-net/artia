/**
 * 聯絡表單的錯誤 → 要顯示的翻譯 key（純函式）
 *
 * 伺服器回的錯誤字串是英文、給開發者看的，不直接顯示給讀者；
 * 只依錯誤碼挑翻譯，認不得的一律顯示通用的「送出失敗」。
 *
 * 錯誤碼與 /api/contact 的契約一致（錯誤回應的 data.code）：
 * contact-unavailable、invalid-form、rate-limited、send-failed。
 * 錯誤碼缺少時再看 HTTP 狀態碼（503、400、429、502）。
 */
import type { ContactErrorCode } from '#shared/types/contact'

const KEY_BY_CODE: Record<ContactErrorCode, string> = {
  'contact-unavailable': 'contact.errors.unavailable',
  'invalid-form': 'contact.errors.invalidForm',
  'rate-limited': 'contact.errors.rateLimited',
  'send-failed': 'contact.errors.sendFailed',
}

const KEY_BY_STATUS: Record<number, string> = {
  503: 'contact.errors.unavailable',
  400: 'contact.errors.invalidForm',
  429: 'contact.errors.rateLimited',
  502: 'contact.errors.sendFailed',
}

export const CONTACT_GENERIC_ERROR_KEY = 'contact.error'

type ErrorLike = {
  code?: unknown
  statusCode?: unknown
  status?: unknown
  data?: { code?: unknown; data?: { code?: unknown } }
} | null | undefined

/**
 * 從 $fetch 丟出的錯誤（或回應本體）找出錯誤碼：
 * - h3 createError({ data: { code } }) 的回應本體是 { data: { code } }，FetchError.data 就是本體
 * - 回應本體自己帶 code 也認
 */
function errorCodeOf(error: ErrorLike): string | undefined {
  const candidates = [error?.data?.data?.code, error?.data?.code, error?.code]
  return candidates.find((c): c is string => typeof c === 'string')
}

function isContactErrorCode(code: string | undefined): code is ContactErrorCode {
  return code !== undefined && Object.hasOwn(KEY_BY_CODE, code)
}

/** 錯誤裡認得的錯誤碼（認不得或沒有就是 undefined） */
export function contactErrorCodeOf(error: unknown): ContactErrorCode | undefined {
  const code = errorCodeOf(error as ErrorLike)
  return isContactErrorCode(code) ? code : undefined
}

function httpStatusOf(error: ErrorLike): number | undefined {
  const status = error?.statusCode ?? error?.status
  return typeof status === 'number' ? status : undefined
}

/** 錯誤 → i18n key；永遠回傳一個存在的 key */
export function contactErrorMessageKey(error: unknown): string {
  const e = error as ErrorLike
  const code = contactErrorCodeOf(e)
  if (code) return KEY_BY_CODE[code]
  const status = httpStatusOf(e)
  if (status !== undefined && KEY_BY_STATUS[status]) return KEY_BY_STATUS[status]
  return CONTACT_GENERIC_ERROR_KEY
}

/**
 * 聯絡表單的欄位規則：前端（即時提示）與伺服器（最後把關）共用同一份
 */
import type { ContactField, ContactFieldIssues, ContactFormData } from '../types/contact'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** 各欄位的長度上限（去掉頭尾空白後的字元數）；Email 依 RFC 5321 的 254 */
export const CONTACT_FIELD_MAX_LENGTH: Readonly<Record<ContactField, number>> = {
  name: 100,
  email: 254,
  subject: 200,
  message: 5000,
}

/**
 * 誘捕欄位：畫面上藏起來、真人不會填；有值就是機器人。
 * 伺服器對機器人回「已寄出」但不寄，不讓它知道被擋。
 */
export const CONTACT_HONEYPOT_FIELD = 'website'

const CONTACT_FIELDS = Object.keys(CONTACT_FIELD_MAX_LENGTH) as ContactField[]

/** 只認字串；去掉頭尾空白，只有空白視為沒填 */
const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '')

export type ParsedContactForm =
  | { ok: true; form: ContactFormData }
  | { ok: false; issues: ContactFieldIssues }

/**
 * 把任意輸入（伺服器收到的 body 不可信）整理成表單：
 * - 合法：只留四個欄位、去掉頭尾空白；其他欄位（例如 to、cc、bcc、attachments）一律丟掉
 * - 不合法：逐欄列出原因（沒填、Email 格式不對、太長）
 */
export function parseContactForm(data: unknown): ParsedContactForm {
  const record = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>
  const form: ContactFormData = {
    name: text(record.name),
    email: text(record.email),
    subject: text(record.subject),
    message: text(record.message),
  }

  const issues: ContactFieldIssues = {}
  for (const field of CONTACT_FIELDS) {
    if (!form[field]) issues[field] = 'required'
    else if (form[field].length > CONTACT_FIELD_MAX_LENGTH[field]) issues[field] = 'too-long'
  }
  if (!issues.email && !EMAIL_PATTERN.test(form.email)) issues.email = 'invalid'

  return Object.keys(issues).length > 0 ? { ok: false, issues } : { ok: true, form }
}

/** 誘捕欄位有值（見 CONTACT_HONEYPOT_FIELD） */
export function isContactHoneypotFilled(data: unknown): boolean {
  if (!data || typeof data !== 'object') return false
  return text((data as Record<string, unknown>)[CONTACT_HONEYPOT_FIELD]) !== ''
}

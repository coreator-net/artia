/**
 * 聯絡表單 API（/api/contact）的契約，前後端共用
 *
 * - GET  /api/contact → ContactStatusResponse：表單現在能不能寄信（聯絡頁據此停用表單、告訴使用者）
 * - POST /api/contact → 成功回 ContactSentResponse；失敗回 HTTP 錯誤，錯誤的 data 是 ContactErrorData
 */

export interface ContactFormData {
  name: string
  email: string
  subject: string
  message: string
}

export type ContactField = keyof ContactFormData

/** 單一欄位不合法的原因：沒填、格式不對、超過長度上限 */
export type ContactFieldIssue = 'required' | 'invalid' | 'too-long'

/** 每個不合法的欄位一筆；全部合法時是空物件 */
export type ContactFieldIssues = Partial<Record<ContactField, ContactFieldIssue>>

export interface ContactStatusResponse {
  available: boolean
}

export interface ContactSentResponse {
  success: true
}

/**
 * POST 失敗的錯誤碼（放在錯誤回應的 data.code）
 * - contact-unavailable（503）：站方關閉表單，或郵件沒設定好
 * - invalid-form（400）：欄位不合法，原因逐欄列在 data.fields
 * - rate-limited（429）：同一個來源送太多次，Retry-After 標頭告訴多久後再試
 * - send-failed（502）：郵件伺服器拒絕或連不上
 */
export type ContactErrorData =
  | { code: 'contact-unavailable' }
  | { code: 'invalid-form'; fields: ContactFieldIssues }
  | { code: 'rate-limited' }
  | { code: 'send-failed' }

export type ContactErrorCode = ContactErrorData['code']

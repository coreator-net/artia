/**
 * 聯絡表單的驗證與郵件組裝（純函式，方便單元測試）
 */
export interface ContactFormData {
  name: string
  email: string
  subject: string
  message: string
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** 驗證表單；通過回傳 null，否則回傳第一個錯誤訊息 */
export function validateContactForm(data: Partial<ContactFormData> | null | undefined): string | null {
  const field = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

  if (!field(data?.name)) return 'Name is required'
  if (!field(data?.email)) return 'Email is required'
  if (!EMAIL_PATTERN.test(field(data?.email))) return 'Invalid email format'
  if (!field(data?.subject)) return 'Subject is required'
  if (!field(data?.message)) return 'Message is required'
  return null
}

export interface ContactMailOptions {
  subjectPrefix?: string
  fromName?: string
  fromEmail?: string
}

/** 組出交給 nuxt-mail 的郵件內容（收件者由 nuxt-mail 設定決定，這裡不能指定） */
export function buildContactMail(form: ContactFormData, options: ContactMailOptions = {}) {
  const subjectPrefix = options.subjectPrefix || '[Contact]'
  const fromName = options.fromName || 'Contact Form'
  const from = options.fromEmail ? `"${fromName}" <${options.fromEmail}>` : undefined

  const text = `
新的聯絡表單訊息

寄件者資訊：
- 姓名：${form.name}
- 電子郵件：${form.email}

主旨：${form.subject}

訊息內容：
${form.message}

---
此郵件由 Artia 聯絡表單自動發送
  `.trim()

  return {
    from,
    replyTo: form.email,
    subject: `${subjectPrefix} ${form.subject}`,
    text,
  }
}

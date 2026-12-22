/**
 * 聯絡表單：驗證規則與交給 nuxt-mail 的郵件內容
 */
import { describe, expect, it } from 'vitest'
import { buildContactMail, validateContactForm } from '../../server/utils/contactForm'

const valid = { name: '王小明', email: 'ming@example.com', subject: '合作', message: '你好' }

describe('validateContactForm', () => {
  it('四個欄位都填好時通過', () => {
    expect(validateContactForm(valid)).toBeNull()
  })

  it('依序檢查：姓名、Email、Email 格式、主旨、內容，回報第一個錯誤', () => {
    expect(validateContactForm({})).toBe('Name is required')
    expect(validateContactForm({ ...valid, email: '' })).toBe('Email is required')
    expect(validateContactForm({ ...valid, email: 'not-an-email' })).toBe('Invalid email format')
    expect(validateContactForm({ ...valid, subject: '' })).toBe('Subject is required')
    expect(validateContactForm({ ...valid, message: '' })).toBe('Message is required')
  })

  it('只有空白視為沒填', () => {
    expect(validateContactForm({ ...valid, name: '   ' })).toBe('Name is required')
  })

  it('body 不是物件、或欄位不是字串時不丟例外，當成沒填', () => {
    expect(validateContactForm(null)).toBe('Name is required')
    expect(validateContactForm({ ...valid, name: 123 as unknown as string })).toBe('Name is required')
  })
})

describe('buildContactMail', () => {
  it('主旨加前綴、回覆地址是訪客、內文帶入訪客資料', () => {
    const mail = buildContactMail(valid, { subjectPrefix: '[Artia]', fromName: '網站', fromEmail: 'noreply@example.com' })
    expect(mail.subject).toBe('[Artia] 合作')
    expect(mail.replyTo).toBe('ming@example.com')
    expect(mail.from).toBe('"網站" <noreply@example.com>')
    expect(mail.text).toContain('姓名：王小明')
    expect(mail.text).toContain('電子郵件：ming@example.com')
    expect(mail.text).toContain('你好')
  })

  it('沒設定時用預設前綴；沒有寄件地址就不帶 from（交給 nuxt-mail 預設）', () => {
    const mail = buildContactMail(valid)
    expect(mail.subject).toBe('[Contact] 合作')
    expect(mail.from).toBeUndefined()
  })

  it('不能指定收件者：收件者由 nuxt-mail 設定固定，避免被當成垃圾信跳板', () => {
    expect(buildContactMail(valid)).not.toHaveProperty('to')
  })
})

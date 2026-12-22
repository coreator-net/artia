/**
 * 聯絡表單的欄位規則（前端與伺服器共用 shared/utils/contactForm.ts）
 */
import { describe, expect, it } from 'vitest'
import {
  CONTACT_FIELD_MAX_LENGTH,
  CONTACT_HONEYPOT_FIELD,
  isContactHoneypotFilled,
  parseContactForm,
} from '../../shared/utils/contactForm'

const valid = { name: '王小明', email: 'ming@example.invalid', subject: '合作', message: '你好' }

describe('parseContactForm', () => {
  it('四個欄位都合法時回傳整理好的表單（去掉頭尾空白）', () => {
    expect(parseContactForm({ ...valid, name: '  王小明 ' })).toEqual({ ok: true, form: valid })
  })

  it('其他欄位（to、cc、bcc、attachments、envelope）一律丟掉，不會流到寄信', () => {
    const parsed = parseContactForm({
      ...valid,
      to: 'attacker@example.invalid',
      cc: 'x@example.invalid',
      attachments: [{ path: '/etc/passwd' }],
      envelope: { to: 'attacker@example.invalid' },
    })
    expect(parsed).toEqual({ ok: true, form: valid })
  })

  it('逐欄列出原因，不只第一個', () => {
    expect(parseContactForm({})).toEqual({
      ok: false,
      issues: { name: 'required', email: 'required', subject: 'required', message: 'required' },
    })
    expect(parseContactForm({ ...valid, email: 'not-an-email', message: ' ' })).toEqual({
      ok: false,
      issues: { email: 'invalid', message: 'required' },
    })
  })

  it('只有空白視為沒填', () => {
    expect(parseContactForm({ ...valid, name: '   ' })).toEqual({ ok: false, issues: { name: 'required' } })
  })

  it('超過長度上限是 too-long；剛好上限可以', () => {
    for (const [field, max] of Object.entries(CONTACT_FIELD_MAX_LENGTH)) {
      const atLimit = field === 'email' ? `${'a'.repeat(max - 12)}@example.com` : 'a'.repeat(max)
      const over = field === 'email' ? `${'a'.repeat(max - 11)}@example.com` : 'a'.repeat(max + 1)
      expect(parseContactForm({ ...valid, [field]: atLimit }).ok, field).toBe(true)
      expect(parseContactForm({ ...valid, [field]: over }), field).toEqual({ ok: false, issues: { [field]: 'too-long' } })
    }
  })

  it('body 不是物件、或欄位不是字串時不丟例外，當成沒填', () => {
    expect(parseContactForm(null)).toMatchObject({ ok: false, issues: { name: 'required' } })
    expect(parseContactForm('x')).toMatchObject({ ok: false })
    expect(parseContactForm({ ...valid, name: 123 })).toEqual({ ok: false, issues: { name: 'required' } })
  })
})

describe('isContactHoneypotFilled', () => {
  it('誘捕欄位有值才算機器人；空白、沒有這個欄位、body 不是物件都不算', () => {
    expect(isContactHoneypotFilled({ ...valid, [CONTACT_HONEYPOT_FIELD]: 'http://spam.invalid' })).toBe(true)
    expect(isContactHoneypotFilled({ ...valid, [CONTACT_HONEYPOT_FIELD]: '  ' })).toBe(false)
    expect(isContactHoneypotFilled(valid)).toBe(false)
    expect(isContactHoneypotFilled(null)).toBe(false)
  })
})

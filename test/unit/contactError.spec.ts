/**
 * 聯絡表單的錯誤 → 翻譯 key：依錯誤碼挑翻譯，絕不把伺服器的英文字串顯示給讀者
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CONTACT_GENERIC_ERROR_KEY, contactErrorMessageKey } from '../../app/utils/contactError'

/** 模擬 $fetch 對 h3 createError({ statusCode, data: { code } }) 丟出的 FetchError */
const fetchError = (statusCode: number, code?: string) => ({
  statusCode,
  data: { statusCode, message: 'Server message in English', ...(code ? { data: { code } } : {}) },
})

describe('contactErrorMessageKey', () => {
  it.each([
    ['contact-unavailable', 503, 'contact.errors.unavailable'],
    ['invalid-form', 400, 'contact.errors.invalidForm'],
    ['rate-limited', 429, 'contact.errors.rateLimited'],
    ['send-failed', 502, 'contact.errors.sendFailed'],
  ])('錯誤碼 %s → 對應的翻譯', (code, status, key) => {
    expect(contactErrorMessageKey(fetchError(status, code))).toBe(key)
  })

  it('錯誤碼優先於狀態碼', () => {
    expect(contactErrorMessageKey(fetchError(500, 'rate-limited'))).toBe('contact.errors.rateLimited')
  })

  it('回應本體直接帶 code 也認得', () => {
    expect(contactErrorMessageKey({ success: false, code: 'send-failed' })).toBe('contact.errors.sendFailed')
  })

  it('沒有錯誤碼時看狀態碼', () => {
    expect(contactErrorMessageKey(fetchError(429))).toBe('contact.errors.rateLimited')
  })

  it('認不得的錯誤（舊的英文字串、網路錯誤、未知碼）一律用通用訊息', () => {
    expect(contactErrorMessageKey({ success: false, error: 'Contact form is not enabled' })).toBe(CONTACT_GENERIC_ERROR_KEY)
    expect(contactErrorMessageKey(new Error('fetch failed'))).toBe(CONTACT_GENERIC_ERROR_KEY)
    expect(contactErrorMessageKey(fetchError(500, 'something-new'))).toBe(CONTACT_GENERIC_ERROR_KEY)
    expect(contactErrorMessageKey(null)).toBe(CONTACT_GENERIC_ERROR_KEY)
  })

  it('回傳的每個 key 在兩個語系都有翻譯', () => {
    const keys = [
      CONTACT_GENERIC_ERROR_KEY,
      ...['contact-unavailable', 'invalid-form', 'rate-limited', 'send-failed'].map(c => contactErrorMessageKey({ code: c })),
    ]
    for (const locale of ['zh-TW', 'en']) {
      const messages = JSON.parse(readFileSync(join(__dirname, '..', '..', 'i18n', 'locales', `${locale}.json`), 'utf8'))
      for (const key of keys) {
        const value = key.split('.').reduce((node: any, part) => node?.[part], messages)
        expect(typeof value, `${locale}: ${key}`).toBe('string')
      }
    }
  })
})

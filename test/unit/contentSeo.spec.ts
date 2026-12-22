/**
 * 內容頁的 SEO 標題、描述與內容語言
 */
import { describe, expect, it } from 'vitest'
import { contentLanguage, contentPageDescription, contentPageTitle } from '../../app/utils/contentSeo'

describe('contentPageTitle', () => {
  it('頁名 – 站名', () => {
    expect(contentPageTitle({ title: '第一章' }, 'Artia')).toBe('第一章 – Artia')
  })

  it('沒有頁名（或只有空白）時只用站名；沒有站名時只用頁名', () => {
    expect(contentPageTitle({ title: '  ' }, 'Artia')).toBe('Artia')
    expect(contentPageTitle(null, 'Artia')).toBe('Artia')
    expect(contentPageTitle({ title: '第一章' }, '')).toBe('第一章')
  })
})

describe('contentPageDescription', () => {
  it('一般頁面用該頁的描述', () => {
    expect(contentPageDescription({ description: '這一章在講什麼' })).toBe('這一章在講什麼')
  })

  it('受保護的頁面不帶描述（即使 API 有回）', () => {
    expect(contentPageDescription({ description: '秘密摘要', _protected: true })).toBeUndefined()
  })

  it('沒有描述或沒有頁面：不覆寫', () => {
    expect(contentPageDescription({ description: '' })).toBeUndefined()
    expect(contentPageDescription(undefined)).toBeUndefined()
  })
})

describe('contentLanguage', () => {
  const locales = [{ code: 'zh-TW', language: 'zh-TW' }, { code: 'en', language: 'en-US' }]

  it('取預設語系的 language（BCP 47）', () => {
    expect(contentLanguage(locales, 'zh-TW')).toBe('zh-TW')
    expect(contentLanguage(locales, 'en')).toBe('en-US')
  })

  it('找不到時退回語系代碼', () => {
    expect(contentLanguage(locales, 'ja')).toBe('ja')
  })
})

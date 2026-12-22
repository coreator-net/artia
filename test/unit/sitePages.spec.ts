/**
 * sitePages：站內固定頁面有沒有內容，以及連到它們的連結要不要列出
 */
import { describe, expect, it } from 'vitest'
import { isLinkAvailable, isSitePageAvailable } from '../../shared/utils/sitePages'

const config = (contactEnabled: boolean) => ({
  contact: { enabled: contactEnabled, fromName: '', subjectPrefix: '' },
})

describe('isSitePageAvailable', () => {
  it('聯絡頁：聯絡表單開放才算有內容', () => {
    expect(isSitePageAvailable('contact', config(true))).toBe(true)
    expect(isSitePageAvailable('contact', config(false))).toBe(false)
  })
})

describe('isLinkAvailable', () => {
  it('連到沒有內容的站內頁面時不列出', () => {
    expect(isLinkAvailable('/contact', config(false))).toBe(false)
    expect(isLinkAvailable('/contact', config(true))).toBe(true)
  })

  it('其他目的地（作品清單、內容頁、外部網址）照常列出', () => {
    for (const to of ['/works', '/content/書/1', 'https://example.com/contact']) {
      expect(isLinkAvailable(to, config(false))).toBe(true)
    }
  })
})

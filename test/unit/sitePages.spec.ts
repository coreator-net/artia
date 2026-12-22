/**
 * sitePages：站內固定頁面（關於、聯絡、使用條款）有沒有內容，以及連到它們的連結要不要列出
 */
import { describe, expect, it } from 'vitest'
import { isLinkAvailable, isSitePageAvailable, paragraphs, termsOwner } from '../../shared/utils/sitePages'
import type { LocalizedText } from '../../shared/types/siteConfig'

const config = ({ contact = false, about = '' as LocalizedText, terms = false } = {}) => ({
  contact: { enabled: contact, fromName: '', subjectPrefix: '' },
  about: { body: about },
  terms: { enabled: terms, owner: '', effectiveDate: terms ? '2026-01-01' : '', additional: '' },
})

describe('isSitePageAvailable', () => {
  it('聯絡頁：聯絡表單開放才算有內容', () => {
    expect(isSitePageAvailable('contact', config({ contact: true }))).toBe(true)
    expect(isSitePageAvailable('contact', config())).toBe(false)
  })

  it('關於頁：任一語系寫了內文才算有內容；只有空白不算', () => {
    expect(isSitePageAvailable('about', config({ about: '寫故事的地方' }))).toBe(true)
    expect(isSitePageAvailable('about', config({ about: { en: 'About me' } }))).toBe(true)
    expect(isSitePageAvailable('about', config())).toBe(false)
    expect(isSitePageAvailable('about', config({ about: '  \n ' }))).toBe(false)
    expect(isSitePageAvailable('about', config({ about: { 'zh-TW': '', en: ' ' } }))).toBe(false)
  })

  it('使用條款：terms.enabled 才有', () => {
    expect(isSitePageAvailable('terms', config({ terms: true }))).toBe(true)
    expect(isSitePageAvailable('terms', config())).toBe(false)
  })
})

describe('isLinkAvailable', () => {
  it('連到沒有內容的站內頁面時不列出', () => {
    for (const to of ['/contact', '/about', '/terms']) {
      expect(isLinkAvailable(to, config())).toBe(false)
    }
    expect(isLinkAvailable('/contact', config({ contact: true }))).toBe(true)
    expect(isLinkAvailable('/about', config({ about: '介紹' }))).toBe(true)
    expect(isLinkAvailable('/terms', config({ terms: true }))).toBe(true)
  })

  it('其他目的地（作品清單、內容頁、外部網址）照常列出', () => {
    for (const to of ['/works', '/content/書/1', 'https://example.com/contact']) {
      expect(isLinkAvailable(to, config())).toBe(true)
    }
  })
})

describe('termsOwner', () => {
  const owner = (terms: string, author: string, site = '小島書房') =>
    termsOwner({ terms: { enabled: true, owner: terms, effectiveDate: '', additional: '' }, author: { name: author, bio: '', avatar: '' }, site: { name: site, slogan: '', description: '', url: '', locale: 'zh-TW', copyright: '' } })

  it('terms.owner 優先，空的用作者名，再空用站名', () => {
    expect(owner('站主', '作者')).toBe('站主')
    expect(owner(' ', '作者')).toBe('作者')
    expect(owner('', '')).toBe('小島書房')
  })
})

describe('paragraphs', () => {
  it('空一行（含只有空白的行、CRLF）分段，去掉前後空白與空段落', () => {
    expect(paragraphs('第一段\n同一段\n\n第二段\r\n  \r\n第三段\n\n\n')).toEqual(['第一段\n同一段', '第二段', '第三段'])
    expect(paragraphs('')).toEqual([])
  })
})

/**
 * 受保護內容：密碼比對與回應內容的決定
 * 重點是「什麼情況會把內文交出去」——錯一個分支就是外洩
 */
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import type { ContentCollectionItem } from '@nuxt/content'
import {
  hashPassword,
  isPasswordMatch,
  lastPathSegment,
  resolveProtectedContent,
  slugToContentPath,
} from '../../server/utils/protectedContent'

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex')

const body = { type: 'minimark', value: [['p', {}, '秘密內文']], toc: { title: '', searchDepth: 2, depth: 2, links: [] } }

const item = (overrides: Partial<ContentCollectionItem> = {}): ContentCollectionItem => ({
  id: 'content/content/book/1.md',
  stem: 'content/book/1',
  extension: 'md',
  meta: {},
  path: '/content/book/1',
  title: '第一章',
  description: '摘要',
  seo: {},
  navigation: true,
  body,
  draft: false,
  partial: false,
  ...overrides,
} as ContentCollectionItem)

describe('hashPassword / isPasswordMatch', () => {
  it('與 Arthub 相同：SHA-256 十六進位', () => {
    expect(hashPassword('abc')).toBe(sha256('abc'))
  })

  it('正確密碼相符；雜湊的大小寫與前後空白不影響', () => {
    expect(isPasswordMatch('秘密', sha256('秘密'))).toBe(true)
    expect(isPasswordMatch('秘密', ` ${sha256('秘密').toUpperCase()} `)).toBe(true)
  })

  it('錯誤密碼、或雜湊格式不對（長度不同）時不相符，且不丟例外', () => {
    expect(isPasswordMatch('wrong', sha256('秘密'))).toBe(false)
    expect(isPasswordMatch('秘密', 'not-a-hash')).toBe(false)
  })
})

describe('resolveProtectedContent', () => {
  it('沒設密碼（undefined、null、空字串、空白）：回傳完整內容，不帶保護標記', () => {
    for (const passwordHash of [undefined, null, '', '   ']) {
      const result = resolveProtectedContent(item({ passwordHash }), undefined)
      expect(result.status).toBe('ok')
      if (result.status !== 'ok') continue
      expect(result.content.body).toEqual(body)
      expect(result.content._protected).toBeUndefined()
    }
  })

  it('設了密碼但沒提供：拿掉內文，保留標題與摘要，標記需要密碼', () => {
    const result = resolveProtectedContent(item({ passwordHash: sha256('pw'), passwordHint: '生日' }), undefined)
    expect(result).toEqual({
      status: 'ok',
      content: expect.objectContaining({
        title: '第一章',
        description: '摘要',
        passwordHint: '生日',
        body: null,
        _protected: true,
        _passwordRequired: true,
      }),
    })
  })

  it('密碼正確：回傳完整內文並標記已解鎖', () => {
    const result = resolveProtectedContent(item({ passwordHash: sha256('pw') }), 'pw')
    expect(result.status).toBe('ok')
    if (result.status !== 'ok') return
    expect(result.content.body).toEqual(body)
    expect(result.content._authenticated).toBe(true)
    expect(result.content._passwordRequired).toBeUndefined()
  })

  it('密碼錯誤：只回傳 invalid-password，不帶任何內容', () => {
    expect(resolveProtectedContent(item({ passwordHash: sha256('pw') }), 'nope')).toEqual({ status: 'invalid-password' })
  })

  it('任何情況都不把 passwordHash 傳出去', () => {
    const hash = sha256('pw')
    const cases = [
      resolveProtectedContent(item({ passwordHash: hash }), undefined),
      resolveProtectedContent(item({ passwordHash: hash }), 'pw'),
      resolveProtectedContent(item({ passwordHash: '' }), undefined),
    ]
    for (const result of cases) {
      expect(result.status).toBe('ok')
      if (result.status !== 'ok') continue
      expect(result.content).not.toHaveProperty('passwordHash')
      expect(JSON.stringify(result.content)).not.toContain(hash)
    }
  })

  it('沒有密碼的頁面帶了密碼參數也照常回傳（不會誤判成錯誤）', () => {
    const result = resolveProtectedContent(item(), 'anything')
    expect(result.status).toBe('ok')
  })
})

describe('slugToContentPath', () => {
  it('逐段解碼 URL 編碼的路由參數（中文、空白）', () => {
    expect(slugToContentPath('content/%E6%9B%B8/1.%20%E6%B8%AC%E8%A9%A6')).toBe('/content/書/1. 測試')
  })

  it('陣列參數也接受', () => {
    expect(slugToContentPath(['content', 'a'])).toBe('/content/a')
  })

  it('沒有參數時是 /（與前端的 contentPathFromSlug 相同）', () => {
    expect(slugToContentPath(undefined)).toBe('/')
    expect(slugToContentPath('')).toBe('/')
    expect(slugToContentPath([])).toBe('/')
  })
})

describe('lastPathSegment', () => {
  it('取最後一段當 Arthub ID 備援查詢', () => {
    expect(lastPathSegment('/content/book/019bfe34-d944')).toBe('019bfe34-d944')
    expect(lastPathSegment('/content/book/')).toBe('book')
    expect(lastPathSegment('/')).toBe('')
  })
})

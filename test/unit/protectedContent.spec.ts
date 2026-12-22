/**
 * 內容 API 的判斷：路由參數解析、上鎖頁的欄位白名單
 * 重點是「上鎖時交出去什麼」——多一個欄位就是外洩
 */
import { describe, expect, it } from 'vitest'
import type { ContentCollectionItem } from '@nuxt/content'
import { lastPathSegment, lockedSummary, parseContentSlug } from '../../server/utils/protectedContent'

const item = (overrides: Partial<ContentCollectionItem> = {}): ContentCollectionItem => ({
  id: 'content/content/book/1.md',
  stem: 'content/book/1',
  extension: 'md',
  meta: { modifier: { code: 'geng' } },
  path: '/content/book/1',
  title: '第一章',
  description: '摘要（可能洩漏內文）',
  seo: { title: '第一章', description: '摘要（可能洩漏內文）' },
  navigation: true,
  body: { type: 'minimark', value: [], toc: { title: '', searchDepth: 2, depth: 2, links: [] } },
  draft: false,
  partial: false,
  protected: true,
  type: 'page',
  bookCode: 'book',
  dir: '/content/book',
  sortAnchor: '0001',
  passwordHint: '生日',
  historyRecords: [{ code: 'geng', recordTime: '2026-01-01T00:00:00Z', commit: '加入伏筆' }],
  ...overrides,
} as ContentCollectionItem)

describe('lockedSummary', () => {
  it('只回白名單欄位：路徑、標題、類型、書、目錄、排序、密碼提示與旗標', () => {
    expect(lockedSummary(item())).toEqual({
      path: '/content/book/1',
      title: '第一章',
      type: 'page',
      bookCode: 'book',
      dir: '/content/book',
      sortAnchor: '0001',
      passwordHint: '生日',
      body: null,
      _protected: true,
      _passwordRequired: true,
    })
  })

  it('摘要、SEO、歷史紀錄、meta 一律不出去', () => {
    const json = JSON.stringify(lockedSummary(item()))
    expect(json).not.toContain('摘要')
    expect(json).not.toContain('伏筆')
    expect(json).not.toContain('geng')
  })
})

describe('parseContentSlug', () => {
  it('陣列或字串都接受，逐段解碼', () => {
    expect(parseContentSlug(['content', '%E6%9B%B8', 'a%20b'])).toEqual({ ok: true, path: '/content/書/a b' })
    expect(parseContentSlug('content/%E6%9B%B8')).toEqual({ ok: true, path: '/content/書' })
  })

  it('沒有參數時是 /（與前端的 contentPathFromSlug 相同）；空段忽略', () => {
    expect(parseContentSlug(undefined)).toEqual({ ok: true, path: '/' })
    expect(parseContentSlug('')).toEqual({ ok: true, path: '/' })
    expect(parseContentSlug([])).toEqual({ ok: true, path: '/' })
    expect(parseContentSlug('a//b/')).toEqual({ ok: true, path: '/a/b' })
  })

  it('編碼不合法回 ok: false（API 回 400），不丟例外', () => {
    expect(parseContentSlug('content/%E0%A4%A')).toEqual({ ok: false })
    expect(parseContentSlug(['100%'])).toEqual({ ok: false })
  })
})

describe('lastPathSegment', () => {
  it('取最後一段作為 Arthub ID', () => {
    expect(lastPathSegment('/content/書/019bfe34')).toBe('019bfe34')
    expect(lastPathSegment('/')).toBe('')
  })
})

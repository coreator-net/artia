/**
 * contentPath：路由參數 → 內容路徑 → 內容 API 網址
 * 與伺服器端的 parseContentSlug 對接：前端編碼、伺服器解碼後要拿回同一條路徑
 */
import { describe, expect, it } from 'vitest'
import { contentApiUrl, contentPathFromSlug } from '../../app/utils/contentPath'
import { parseContentSlug } from '../../server/utils/protectedContent'

describe('contentPathFromSlug', () => {
  it('catch-all 陣列參數串成以 / 開頭的路徑', () => {
    expect(contentPathFromSlug(['content', '書', 'uuid'])).toBe('/content/書/uuid')
  })

  it('首頁（沒有參數或空陣列）是 /', () => {
    expect(contentPathFromSlug(undefined)).toBe('/')
    expect(contentPathFromSlug([])).toBe('/')
  })

  it('字串參數與多餘的斜線（結尾 /）都正規化', () => {
    expect(contentPathFromSlug('content/a/')).toBe('/content/a')
    expect(contentPathFromSlug(['content', '', 'a'])).toBe('/content/a')
  })
})

describe('contentApiUrl', () => {
  it('每一段各自編碼：中文、空白、? 與 # 不會破壞網址', () => {
    expect(contentApiUrl('/content/1. 測試?#')).toBe('/api/content/content/1.%20%E6%B8%AC%E8%A9%A6%3F%23')
  })

  it('根目錄打到 /api/content/', () => {
    expect(contentApiUrl('/')).toBe('/api/content/')
  })

  it('前端與伺服器端對同一個路由參數給出同一條內容路徑（包含首頁）', () => {
    for (const slug of [undefined, '', [], ['content', 'a'], 'content/a/']) {
      expect(parseContentSlug(slug), JSON.stringify(slug)).toEqual({ ok: true, path: contentPathFromSlug(slug) })
    }
  })

  it('根目錄打到 API 後，伺服器端拿回 /', () => {
    const slug = contentApiUrl('/').replace(/^\/api\/content\/?/, '')
    expect(parseContentSlug(slug)).toEqual({ ok: true, path: '/' })
  })

  it('伺服器端解碼後拿回原本的內容路徑', () => {
    const contentPath = '/content/劊子手：晚頓悟的仁者無敵/1. 測試_0'
    const slug = contentApiUrl(contentPath).replace(/^\/api\/content\//, '')
    expect(parseContentSlug(slug)).toEqual({ ok: true, path: contentPath })
  })
})

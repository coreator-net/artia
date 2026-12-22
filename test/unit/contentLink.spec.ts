/**
 * Markdown 內文連結：站內絕對路徑補語系前綴，其餘原樣
 */
import { describe, expect, it, vi } from 'vitest'
import { localizeContentHref } from '../../app/utils/contentLink'

/** 模擬 prefix_except_default 在 en 語系下的 localePath */
const enOptions = () => ({
  localePath: vi.fn((path: string) => `/en${path === '/' ? '' : path}`),
  localeCodes: ['zh-TW', 'en'],
})

describe('localizeContentHref', () => {
  it('站內絕對路徑經過 localePath', () => {
    const options = enOptions()
    expect(localizeContentHref('/content/書/第一章', options)).toBe('/en/content/書/第一章')
    expect(options.localePath).toHaveBeenCalledWith('/content/書/第一章')
  })

  it('首頁 / 也換成語系首頁', () => {
    expect(localizeContentHref('/', enOptions())).toBe('/en')
  })

  it('?query 與 #hash 保留在後面，只有路徑交給 localePath', () => {
    const options = enOptions()
    expect(localizeContentHref('/content/a?x=1#part-2', options)).toBe('/en/content/a?x=1#part-2')
    expect(options.localePath).toHaveBeenCalledWith('/content/a')
  })

  it.each([
    'https://example.com/a',
    'http://example.com',
    '//cdn.example.com/a.js',
    'mailto:a@example.com',
    'tel:+886',
    '#heading',
    './sibling',
    'relative/path',
  ])('外部、錨點、相對連結不動：%s', (href) => {
    const options = enOptions()
    expect(localizeContentHref(href, options)).toBe(href)
    expect(options.localePath).not.toHaveBeenCalled()
  })

  it.each([
    '/en/content/a',
    '/zh-TW/content/a',
    '/content/書/插圖.png',
    '/files/report.PDF',
    '/api/content/a',
    '/_nuxt/entry.js',
  ])('已帶語系、檔案、API 路徑不動：%s', (href) => {
    const options = enOptions()
    expect(localizeContentHref(href, options)).toBe(href)
    expect(options.localePath).not.toHaveBeenCalled()
  })

  it('空值回空字串', () => {
    expect(localizeContentHref(undefined, enOptions())).toBe('')
    expect(localizeContentHref('', enOptions())).toBe('')
  })
})

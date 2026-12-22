/**
 * modules/artia-content：Arthub front matter（Content v2 的 `_` 系統欄位）→ Content v3 正式欄位
 */
import { describe, expect, it } from 'vitest'
import type { ParsedContent } from '../../modules/artia-content/transform'
import {
  applyArthubFrontMatter,
  decodeRelativeAssetUrls,
  normalizeContentPath,
  preprocessMarkdownFile,
} from '../../modules/artia-content/transform'

describe('normalizeContentPath', () => {
  it('補上開頭的 /、去掉結尾的 /，根目錄維持 /', () => {
    expect(normalizeContentPath('content/a/')).toBe('/content/a')
    expect(normalizeContentPath('/content/a//')).toBe('/content/a')
    expect(normalizeContentPath('/')).toBe('/')
  })
})

describe('applyArthubFrontMatter', () => {
  it('_path 取代由檔名推導出的 path（Arthub 的檔名不是網址）', () => {
    const content = applyArthubFrontMatter<ParsedContent>({
      path: '/content/thisistestbook/1.-測試_0',
      meta: { _path: '/content/thisistestbook/019bfe34/' },
    })
    expect(content.path).toBe('/content/thisistestbook/019bfe34')
  })

  it('_dir、_id 轉成 dir、arthubId', () => {
    const content = applyArthubFrontMatter<ParsedContent>({ meta: { _dir: 'content/book', _id: 'abc-123' } })
    expect(content.dir).toBe('/content/book')
    expect(content.arthubId).toBe('abc-123')
  })

  it('front matter 已直接寫了新欄位（dir、arthubId）時以新欄位為準', () => {
    const content = applyArthubFrontMatter<ParsedContent>({ dir: '/new', arthubId: 'new-id', meta: { _dir: '/old', _id: 'old-id' } })
    expect(content.dir).toBe('/new')
    expect(content.arthubId).toBe('new-id')
  })

  it('_draft、_partial 為 true 才標記；false 不會蓋掉既有值', () => {
    expect(applyArthubFrontMatter<ParsedContent>({ meta: { _draft: true, _partial: true } })).toMatchObject({ draft: true, partial: true })
    expect(applyArthubFrontMatter<ParsedContent>({ draft: false, meta: { _draft: false } }).draft).toBe(false)
  })

  it('空白字串的 _path、_dir、_id 視為沒填，不動既有值', () => {
    const content = applyArthubFrontMatter<ParsedContent>({ path: '/from-file', meta: { _path: '  ', _dir: '', _id: ' ' } })
    expect(content.path).toBe('/from-file')
    expect(content.dir).toBeUndefined()
    expect(content.arthubId).toBeUndefined()
  })

  it('處理完把舊欄位從 meta 拿掉，其他 meta 保留', () => {
    const content = applyArthubFrontMatter<ParsedContent>({
      meta: { _path: '/a', _dir: '/b', _draft: false, _partial: false, _id: 'x', _source: 'arthub', buildVersion: 2026.1 },
    })
    expect(content.meta).toEqual({ _source: 'arthub', buildVersion: 2026.1 })
  })

  it('沒有 meta 也不會出錯，回傳同一個物件', () => {
    const input = { path: '/a' }
    expect(applyArthubFrontMatter(input)).toBe(input)
  })
})

describe('preprocessMarkdownFile', () => {
  it('只處理 .md；其他檔案原封不動', () => {
    const file = { id: 'content/data.json', body: '{"a":\n1}' }
    preprocessMarkdownFile(file)
    expect(file.body).toBe('{"a":\n1}')
  })

  it('Markdown 經過 remark-wysiwyg-breaks，front matter 保持原樣', () => {
    const file = { id: 'content/a.md', body: '---\ntitle: T\n---\n第一行\n第二行\n' }
    preprocessMarkdownFile(file)
    expect(file.body.startsWith('---\ntitle: T\n---\n')).toBe(true)
    // 所見即所得的單一換行改成 Markdown 硬換行（行尾兩個空白），不會被併成同一段
    expect(file.body).toContain('第一行  \n第二行  \n')
  })
})

describe('decodeRelativeAssetUrls', () => {
  it('minimark：把編碼過的相對圖片網址解碼回原字，讓 nuxt-content-assets 比對得到中文檔名', () => {
    const body = {
      type: 'minimark',
      value: [['p', {}, ['img', { alt: '圖', src: './%E7%AC%A6%E5%A5%91%E5%B8%AB.png' }]]],
    }
    decodeRelativeAssetUrls(body)
    expect(body.value[0]![2]).toEqual(['img', { alt: '圖', src: './符契師.png' }])
  })

  it('hast：巢狀節點的 src、href、poster 都處理', () => {
    const body = {
      type: 'root',
      children: [{
        type: 'element',
        tag: 'p',
        props: {},
        children: [
          { type: 'element', tag: 'a', props: { href: '%E9%99%84%E4%BB%B6.pdf' }, children: [] },
          { type: 'element', tag: 'video', props: { poster: 'media/%E5%B0%81%E9%9D%A2.jpg', src: 'a%20b.mp4' }, children: [] },
        ],
      }],
    }
    decodeRelativeAssetUrls(body)
    const [link, video] = body.children[0]!.children
    expect(link!.props).toEqual({ href: '附件.pdf' })
    expect(video!.props).toEqual({ poster: 'media/封面.jpg', src: 'a b.mp4' })
  })

  it('絕對路徑、外部網址、錨點不動（那些不是 nuxt-content-assets 要改寫的對象）', () => {
    const props = {
      a: { href: 'https://example.com/%E4%B8%AD' },
      b: { src: '/content/%E4%B8%AD.png' },
      c: { href: '#%E4%B8%AD' },
      d: { href: 'mailto:a%40b.c' },
    }
    const body = { type: 'minimark', value: Object.values(props).map(p => ['a', p]) }
    decodeRelativeAssetUrls(body)
    expect(props).toEqual({
      a: { href: 'https://example.com/%E4%B8%AD' },
      b: { src: '/content/%E4%B8%AD.png' },
      c: { href: '#%E4%B8%AD' },
      d: { href: 'mailto:a%40b.c' },
    })
  })

  it('不合法的編碼維持原樣，不丟例外；其他屬性不動', () => {
    const body = { type: 'minimark', value: [['img', { src: './100%.png', alt: '%E4%B8%AD' }]] }
    decodeRelativeAssetUrls(body)
    expect(body.value[0]).toEqual(['img', { src: './100%.png', alt: '%E4%B8%AD' }])
  })

  it('沒有 body 時什麼都不做', () => {
    expect(() => decodeRelativeAssetUrls(undefined)).not.toThrow()
    expect(() => decodeRelativeAssetUrls(null)).not.toThrow()
  })
})

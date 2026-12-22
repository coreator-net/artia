/**
 * modules/artia-content/assets.ts：內文資產網址
 *
 * 釘住的行為：Windows 與 Linux 產生一樣的網址（只有 /、每段編碼）；只改 src、href、poster、srcset，alt 不動。
 */
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  assetPublicUrl,
  collectAssetReferences,
  contentRelativePath,
  isAssetFile,
  resolveAssetReference,
  rewriteAssetUrls,
} from '../../modules/artia-content/assets'

describe('contentRelativePath', () => {
  it('Windows：反斜線轉成 /，中文檔名也一樣（crosspath 遇到非 ASCII 就不轉，是上游反斜線問題的起點）', () => {
    expect(contentRelativePath('E:\\site\\content', 'E:\\site\\content\\content\\測試書\\符契師.png', path.win32))
      .toBe('content/測試書/符契師.png')
  })

  it('Windows：磁碟機代號大小寫不同仍視為同一個目錄', () => {
    expect(contentRelativePath('e:\\site\\content', 'E:\\site\\content\\a\\b.png', path.win32)).toBe('a/b.png')
  })

  it('Linux', () => {
    expect(contentRelativePath('/site/content', '/site/content/content/測試書/符契師.png', path.posix))
      .toBe('content/測試書/符契師.png')
  })

  it('不在內容目錄底下回 null', () => {
    expect(contentRelativePath('/site/content', '/site/secret.png', path.posix)).toBeNull()
    expect(contentRelativePath('C:\\site\\content', 'D:\\other\\a.png', path.win32)).toBeNull()
  })
})

describe('isAssetFile', () => {
  it('內容檔（Markdown、資料檔）與隱藏檔不是資產', () => {
    expect(isAssetFile('content/書/符契師.png')).toBe(true)
    expect(isAssetFile('content/書/附件.PDF')).toBe(true)
    expect(isAssetFile('content/書/1. 第一章.md')).toBe(false)
    expect(isAssetFile('content/data.yml')).toBe(false)
    expect(isAssetFile('content/.git/config')).toBe(false)
    expect(isAssetFile('content/書/.DS_Store')).toBe(false)
    expect(isAssetFile('content/書/README')).toBe(false)
  })
})

describe('resolveAssetReference', () => {
  it('相對網址先解碼再解析 . 與 ..；保留 ?query#hash', () => {
    expect(resolveAssetReference('content/測試書', './%E7%AC%A6%E5%A5%91%E5%B8%AB.png'))
      .toEqual({ path: 'content/測試書/符契師.png', suffix: '' })
    expect(resolveAssetReference('content/測試書', '符契師.png?v=2#x'))
      .toEqual({ path: 'content/測試書/符契師.png', suffix: '?v=2#x' })
    expect(resolveAssetReference('content/測試書/章', '../images/a%20b.png'))
      .toEqual({ path: 'content/測試書/images/a b.png', suffix: '' })
  })

  it('絕對路徑、外部網址、錨點、跑出內容目錄、不合法的編碼都不算', () => {
    for (const url of ['/content/a.png', 'https://example.invalid/a.png', '//cdn.invalid/a.png', '#top', 'mailto:a@b.c', '../../../etc/passwd', './100%.png', '']) {
      expect(resolveAssetReference('content/書', url), url).toBeNull()
    }
  })
})

describe('assetPublicUrl', () => {
  it('每一段各自編碼、只用 / 分隔', () => {
    expect(assetPublicUrl('content/測試書/images/a b#1.png'))
      .toBe('/content/%E6%B8%AC%E8%A9%A6%E6%9B%B8/images/a%20b%231.png')
  })
})

describe('rewriteAssetUrls', () => {
  const publicUrl = (reference: string, suffix: string) =>
    reference.endsWith('.png') ? assetPublicUrl(reference) + suffix : undefined

  it('minimark：只改 src，alt 跟檔名一樣也不動', () => {
    const body = { type: 'minimark', value: [['p', {}, ['img', { alt: '符契師.png', src: './符契師.png' }]]] }
    rewriteAssetUrls(body, 'content/書', publicUrl)
    expect(body.value[0]![2]).toEqual(['img', { alt: '符契師.png', src: '/content/%E6%9B%B8/%E7%AC%A6%E5%A5%91%E5%B8%AB.png' }])
  })

  it('hast：巢狀節點的 href、poster、srcset 都處理；不認得的資產不動', () => {
    const body = {
      type: 'root',
      children: [{
        type: 'element',
        tag: 'p',
        props: {},
        children: [
          { type: 'element', tag: 'a', props: { href: '附件.pdf', title: 'a.png' }, children: [] },
          { type: 'element', tag: 'video', props: { poster: 'media/%E5%B0%81.png' }, children: [] },
          { type: 'element', tag: 'img', props: { srcset: 'a.png 1x, b.png?x=1 2x' }, children: [] },
        ],
      }],
    }
    const found = rewriteAssetUrls(body, 'content/書', publicUrl)
    const [link, video, img] = body.children[0]!.children
    expect(link!.props).toEqual({ href: '附件.pdf', title: 'a.png' })
    expect(video!.props).toEqual({ poster: '/content/%E6%9B%B8/media/%E5%B0%81.png' })
    expect(img!.props).toEqual({ srcset: '/content/%E6%9B%B8/a.png 1x, /content/%E6%9B%B8/b.png?x=1 2x' })
    expect([...found].sort()).toEqual(['content/書/a.png', 'content/書/b.png', 'content/書/media/封.png', 'content/書/附件.pdf'])
  })

  it('沒有 body 時什麼都不做', () => {
    expect(rewriteAssetUrls(undefined, 'a', publicUrl).size).toBe(0)
    expect(collectAssetReferences(null, 'a').size).toBe(0)
  })
})

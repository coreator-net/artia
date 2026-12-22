/**
 * modules/artia-content：Arthub front matter（Content v2 的 `_` 系統欄位）→ Content v3 正式欄位
 */
import { describe, expect, it } from 'vitest'
import type { ParsedContent } from '../../modules/artia-content/transform'
import {
  applyArthubFrontMatter,
  applyArthubTitle,
  EMPTY_BODY,
  isProtectedFrontMatter,
  normalizeContentPath,
  plaintextPasswordProblem,
  preprocessMarkdownFile,
  sealContent,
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

describe('applyArthubTitle', () => {
  // Content v3 在 title 是空字串時，會拿內文第一個 h1 或檔名（「1. 第一章_1」→「第一章1」）補上標題
  const parsed = (title: string): ParsedContent => ({ title })

  it('Arthub 寫的空標題保持空的（續頁），不採用 Content v3 由檔名補上的標題', () => {
    const content = applyArthubTitle(parsed('第一章1'), '---\ntitle: ""\ndescription: 續頁\n---\n\n續頁的內文。\n')
    expect(content.title).toBe('')
  })

  it('Arthub 寫的標題為準，不採用內文第一個 h1', () => {
    const content = applyArthubTitle(parsed('內文標題'), '---\ntitle: "第一章"\n---\n\n# 內文標題\n')
    expect(content.title).toBe('第一章')
  })

  it('front matter 沒寫 title（不是 Arthub 產生的檔）時維持 Content v3 的結果', () => {
    expect(applyArthubTitle(parsed('README'), '---\ndescription: x\n---\n內文\n').title).toBe('README')
    expect(applyArthubTitle(parsed('README'), '沒有 front matter\n').title).toBe('README')
  })

  it('回傳同一個物件', () => {
    const input = parsed('A')
    expect(applyArthubTitle(input, '---\ntitle: B\n---\n')).toBe(input)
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

describe('isProtectedFrontMatter', () => {
  it('passwordHash 有值才算受保護；空字串、空白、null、沒有都不算', () => {
    expect(isProtectedFrontMatter({ passwordHash: 'AQAAAAI-FAKE-HASH' })).toBe(true)
    for (const passwordHash of ['', '   ', null, undefined]) {
      expect(isProtectedFrontMatter({ passwordHash })).toBe(false)
    }
    expect(isProtectedFrontMatter({})).toBe(false)
  })
})

describe('plaintextPasswordProblem', () => {
  it('有明文 password 欄位時回傳說明（指出檔案、要改寫 passwordHash），否則 null', () => {
    expect(plaintextPasswordProblem({ password: 'x' }, 'content/a.md')).toMatch(/content\/a\.md.*passwordHash/)
    expect(plaintextPasswordProblem({ password: '' }, 'a.md')).not.toBeNull()
    expect(plaintextPasswordProblem({ passwordHash: 'x' }, 'a.md')).toBeNull()
  })
})

describe('sealContent', () => {
  const secretBody = { type: 'minimark', value: [['p', {}, '秘密內文']], toc: { title: '', searchDepth: 2, depth: 2, links: [{ id: 'x', depth: 2, text: '秘密標題' }] } }

  const parsed = (overrides: Partial<ParsedContent> = {}, meta: Record<string, unknown> = {}): ParsedContent => ({
    id: 'content/content/書/1.md',
    stem: 'content/書/1',
    path: '/content/書/1',
    title: '第一章',
    type: 'page',
    bookCode: 'book',
    dir: '/content/書',
    sortAnchor: '0001',
    passwordHint: '提示',
    historyRecords: [{ code: 'geng', recordTime: '2026-01-01', commit: '秘密伏筆' }],
    hashTags: ['秘密標籤'],
    description: '摘要',
    seo: { title: '第一章', description: '摘要' },
    body: structuredClone(secretBody),
    draft: false,
    meta: { excerpt: { type: 'minimark', value: [['p', {}, '秘密']] }, ...meta },
    ...overrides,
  })

  it('受保護（雜湊在 meta，因為 schema 沒有這個欄位）：只留白名單欄位，內文換成空的，標記 protected', () => {
    const content = sealContent(parsed({}, { passwordHash: 'AQAAAAI-FAKE-HASH' }))
    expect(content).toEqual({
      id: 'content/content/書/1.md',
      stem: 'content/書/1',
      path: '/content/書/1',
      title: '第一章',
      type: 'page',
      bookCode: 'book',
      dir: '/content/書',
      sortAnchor: '0001',
      passwordHint: '提示',
      draft: false,
      protected: true,
      meta: {},
      body: EMPTY_BODY,
      description: '',
      seo: { title: '第一章', description: '' },
    })
    expect(JSON.stringify(content)).not.toContain('秘密')
    expect(JSON.stringify(content)).not.toContain('AQAAAAI-FAKE-HASH')
  })

  it('雜湊寫在頂層時一樣處理', () => {
    const content = sealContent(parsed({ passwordHash: 'AQAAAAI-FAKE-HASH' }))
    expect(content.protected).toBe(true)
    expect(content).not.toHaveProperty('passwordHash')
    expect(content.body).toEqual(EMPTY_BODY)
  })

  it('草稿：一樣只留白名單欄位，但不是受保護', () => {
    const content = sealContent(parsed({ draft: true }))
    expect(content.protected).toBeUndefined()
    expect(content.body).toEqual(EMPTY_BODY)
    expect(content.description).toBe('')
    expect(JSON.stringify(content)).not.toContain('秘密')
  })

  it('公開頁：內文、摘要、歷史紀錄原封不動；空的 passwordHash 拿掉', () => {
    const content = sealContent(parsed({}, { passwordHash: '' }))
    expect(content.protected).toBeUndefined()
    expect(content.body).toEqual(secretBody)
    expect(content.description).toBe('摘要')
    expect(content.historyRecords).toHaveLength(1)
    expect(content.meta).not.toHaveProperty('passwordHash')
  })

  it('明文 password 不會進資料庫', () => {
    expect(sealContent(parsed({}, { password: 'hunter2' })).meta).not.toHaveProperty('password')
  })

  it('每次都是新的空內文物件（不共用、不會被改到常數）', () => {
    const a = sealContent(parsed({ draft: true }))
    const b = sealContent(parsed({ draft: true }))
    expect(a.body).not.toBe(b.body)
    expect(a.body).not.toBe(EMPTY_BODY)
  })
})

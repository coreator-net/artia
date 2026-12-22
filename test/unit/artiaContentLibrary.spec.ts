/**
 * modules/artia-content/library.ts：建置期掃描內容目錄
 *
 * 釘住的行為：只有公開頁用到的資產公開；只有受保護頁用到的資產內嵌在受保護內文裡；
 * 受保護頁的內文與雜湊只出現在受保護內容的紀錄；明文 password 欄位讓建置失敗。
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { scanContentLibrary } from '../../modules/artia-content/library'
import { parseWithMdc } from '../../modules/artia-content/markdown'

let contentDir: string

const write = (relativePath: string, text: string | Buffer) => {
  const file = path.join(contentDir, ...relativePath.split('/'))
  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(file, text)
}

const HASH = '$scrypt$ln=12,r=8,p=1$YXJ0aWEtZml4dHVyZS1zYWx0$E9ze4ipth/Uspnf8PAL3+us1zPLMG8DNfgZfsCY19UI'

beforeEach(() => {
  contentDir = mkdtempSync(path.join(tmpdir(), 'artia-library-'))
  write('content/書/公開.png', Buffer.from('public'))
  write('content/書/共用.png', Buffer.from('shared'))
  write('content/書/密圖.png', Buffer.from('private'))
  write('content/書/沒人用.png', Buffer.from('unused'))
  write('content/書/草稿圖.png', Buffer.from('draft'))
  write('content/書/1. 公開.md', '---\ntitle: 公開\n---\n\n![公開.png](./公開.png)\n\n![共用](./%E5%85%B1%E7%94%A8.png)\n')
  write('content/書/2. 密章.md', `---\ntitle: 密章\ndescription: 密章摘要\npasswordHash: "${HASH}"\nhashTags: [標籤]\nhistoryRecords:\n  - name: 梗\n    recordTime: '2026-01-01'\n    commit: 伏筆\n---\n\n## 標題\n\n秘密 SECRET\n\n![密圖](./密圖.png)\n\n![共用](./共用.png)\n`)
  write('content/書/3. 草稿.md', '---\ntitle: 草稿\n_draft: true\n---\n\n![草稿圖](./草稿圖.png)\n')
  write('content/書/4. 空密碼.md', '---\ntitle: 空密碼\npasswordHash: ""\n---\n\n公開內文\n')
})

afterEach(() => {
  rmSync(contentDir, { recursive: true, force: true })
})

describe('scanContentLibrary', () => {
  it('只有公開頁用到的資產公開（受保護頁、草稿專用的與沒人用的都不公開）', async () => {
    const library = await scanContentLibrary(contentDir, parseWithMdc)
    expect([...library.publicAssets.keys()].sort()).toEqual(['content/書/公開.png', 'content/書/共用.png'])
    expect(library.publicAssets.get('content/書/公開.png')).toBe(path.join(contentDir, 'content', '書', '公開.png'))
  })

  it('受保護頁：以 stem 為鍵，帶雜湊與完整內文；專用圖片內嵌成 data:、共用圖片用公開網址；目錄照常產生', async () => {
    const library = await scanContentLibrary(contentDir, parseWithMdc)
    expect(Object.keys(library.protectedContent)).toEqual(['content/書/2. 密章'])
    const record = library.protectedContent['content/書/2. 密章']!
    expect(record.passwordHash).toBe(HASH)
    expect(record.details).toEqual({
      description: '密章摘要',
      hashTags: ['標籤'],
      historyRecords: [{ name: '梗', recordTime: '2026-01-01', commit: '伏筆' }],
    })
    const json = JSON.stringify(record.body)
    expect(json).toContain('SECRET')
    expect(json).toContain(`data:image/png;base64,${Buffer.from('private').toString('base64')}`)
    expect(json).toContain('/content/%E6%9B%B8/%E5%85%B1%E7%94%A8.png')
    expect((record.body as { toc: { links: { text: string }[] } }).toc.links.map(link => link.text)).toEqual(['標題'])
  })

  it('front matter 有明文 password 欄位：建置失敗，指出檔案', async () => {
    write('content/書/5. 寫錯.md', '---\ntitle: 寫錯\npassword: hunter2\n---\n\n內文\n')
    await expect(scanContentLibrary(contentDir, parseWithMdc)).rejects.toThrow(/5\. 寫錯\.md.*password/)
  })

  it('內容目錄不存在時是空的', async () => {
    const library = await scanContentLibrary(path.join(contentDir, 'nope'), parseWithMdc)
    expect(library.publicAssets.size).toBe(0)
    expect(library.protectedContent).toEqual({})
  })
})

/**
 * export-ignore.json：Arthub「產專案」打包給作者時排除的路徑
 *
 * 守住兩件事：只給開發用的東西確實被排除；作者執行、建置、自架時需要的檔案一個都沒被排除。
 * 比對對象是 git 追蹤的每一個檔案（打包來源就是 repo 的內容），規則改了或新增檔案都會被檢查到。
 */
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join, matchesGlob } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(__dirname, '..', '..')
const patterns: unknown = JSON.parse(readFileSync(join(root, 'export-ignore.json'), 'utf8'))
const globs = patterns as string[]

const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' })
  .split('\0')
  .filter(Boolean)

const excluded = (path: string) => globs.some(glob => matchesGlob(path, glob))

describe('export-ignore.json', () => {
  it('是不重複、非空的字串陣列', () => {
    expect(Array.isArray(patterns)).toBe(true)
    for (const glob of globs) {
      expect(typeof glob).toBe('string')
      expect(glob.trim()).not.toBe('')
    }
    expect(new Set(globs).size).toBe(globs.length)
  })

  it('每一條規則都用得到（打包產物與安裝目錄除外，它們不在 git 裡）', () => {
    const notInGit = new Set([
      '.git/**', 'node_modules/**', '.nuxt/**', '.output/**', '.data/**', '.nitro/**', '.cache/**', 'dist/**',
      'test-results/**', 'playwright-report/**', 'coverage/**',
    ])
    for (const glob of globs.filter(glob => !notInGit.has(glob))) {
      expect(tracked.some(path => matchesGlob(path, glob)), glob).toBe(true)
    }
  })

  it('排除只給開發用的檔案：CI、編輯器設定、測試與 e2e fixtures、測試設定', () => {
    for (const path of [
      '.github/prompts/plan-contentPluginWhitespace.prompt.md',
      '.vscode/settings.json',
      'test/unit/exportIgnore.spec.ts',
      'test/browser/support/config.ts',
      'test/fixtures/browser-site/site.config.e2e.json',
      'test/fixtures/site/nuxt.config.ts',
      'test/export/playwright.config.ts',
      'test/fixtures/export-site/content/content/book-a/_intro.book-a.md',
      'playwright.config.ts',
      'vitest.config.ts',
      'export-ignore.json',
    ]) {
      expect(excluded(path), path).toBe(true)
    }
  })

  it('排除安裝與建置產物', () => {
    for (const path of [
      'node_modules/nuxt/package.json',
      '.nuxt/tsconfig.json',
      '.output/server/index.mjs',
      '.output/public/_nuxt/entry.js',
    ]) {
      expect(excluded(path), path).toBe(true)
    }
  })

  it('不排除 test/ 與上面那些以外的任何 git 檔案（執行、建置、自架都要用到）', () => {
    const devOnly = /^(?:\.github|\.vscode|test)\/|^(?:playwright\.config\.ts|vitest\.config\.ts|export-ignore\.json)$/
    const wronglyExcluded = tracked.filter(path => !devOnly.test(path) && excluded(path))
    expect(wronglyExcluded).toEqual([])
  })

  it('作者需要的關鍵檔案都在包裡', () => {
    const required = [
      'package.json', 'package-lock.json', 'nuxt.config.ts', 'content.config.ts', 'tsconfig.json', '.nuxtrc',
      'site.config.json', 'site.config.schema.json', 'site.config.example.json', '.env.example',
      'start.bat', 'start.command', 'start.sh', 'scripts/check-node-version.mjs', 'scripts/start-local.mjs',
      'Dockerfile', 'docker-compose.yml', '.dockerignore', '.gitignore', '.gitattributes',
      'LICENSE', 'TRADEMARKS.md', 'README.md', 'docs/self-hosting.zh-TW.md', 'docs/self-hosting.en.md',
      'server/utils/contentPassword.ts', 'public/favicon.ico',
    ]
    for (const path of required) {
      expect(tracked, `${path} 要在 git 裡`).toContain(path)
      expect(excluded(path), path).toBe(false)
    }
  })
})

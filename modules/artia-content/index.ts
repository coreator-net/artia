/**
 * artia-content：在建置期處理 Arthub 產生的內容
 *
 * - content:file:beforeParse  以 remark-wysiwyg-breaks 前處理換行
 *   （Content v2 時代是 Nitro 執行期 hook；v3 在建置期解析，所以改成 Nuxt 模組 hook）
 * - content:file:afterParse   把 Arthub 的 `_path`、`_dir`… 轉成 v3 的正式欄位、標題以 Arthub 寫的為準；
 *   封存受保護頁與草稿（內文不進公開的內容資料庫，見 transform.ts 的 sealContent）；
 *   把內文裡的相對資產網址改寫成公開網址（見 assets.ts）
 * - 建置期掃描內容目錄（library.ts）：公開頁用到的資產複製成 Nitro 的公開資產；
 *   受保護頁的完整內文與密碼雜湊寫成只打包進伺服器的 server asset（見 server/utils/protectedContentStore.ts）
 *
 * 內容目錄是 Nuxt Content 的預設位置：<rootDir>/content（content.config.ts 的集合沒有另外指定 cwd）。
 */
import { createHash } from 'node:crypto'
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import nodePath from 'node:path'
import { createResolver, defineNuxtModule, useLogger } from '@nuxt/kit'
import { assetPublicUrl, contentRelativePath, rewriteAssetUrls } from './assets'
import { scanContentLibrary } from './library'
import { parseWithMdc } from './markdown'
import { applyArthubFrontMatter, applyArthubTitle, preprocessMarkdownFile, sealContent } from './transform'
import { parseContentPasswordHash } from '../../server/utils/contentPassword'
import { PROTECTED_CONTENT_STORE } from '../../server/utils/protectedContentStore'

/**
 * 轉換邏輯的指紋：@nuxt/content 的解析快取以 content.build.markdown 為鍵的一部分。
 * afterParse 的結果取決於轉換程式、remark-wysiwyg-breaks 與「哪些資產公開」，任何一個變了，
 * 快取的文件就要重新解析。
 */
function transformFingerprint(publicAssets: Iterable<string>): string {
  const { resolve } = createResolver(import.meta.url)
  const require = createRequire(import.meta.url)
  return createHash('sha256')
    .update(readFileSync(resolve('./transform.ts')))
    .update(readFileSync(resolve('./assets.ts')))
    // 套件沒有匯出 package.json，改以它的程式本體代表版本
    .update(readFileSync(require.resolve('@coreator/remark-wysiwyg-breaks')))
    .update(JSON.stringify([...publicAssets].sort()))
    .digest('hex')
    .slice(0, 16)
}

export default defineNuxtModule({
  meta: {
    name: 'artia-content',
  },
  async setup(_options, nuxt) {
    const logger = useLogger('artia-content')
    const contentDir = nodePath.join(nuxt.options.rootDir, 'content')
    // buildDir 底下的 cache 不會被 nuxi build／dev 清掉
    const outputDir = nodePath.join(nuxt.options.buildDir, 'cache', 'artia-content')
    const publicDir = nodePath.join(outputDir, 'public')
    const serverDir = nodePath.join(outputDir, 'server')

    // nuxi prepare／typecheck 不建置，不需要掃描內容
    const library = nuxt.options._prepare
      ? { publicAssets: new Map<string, string>(), protectedContent: {} }
      : await scanContentLibrary(contentDir, parseWithMdc)

    if (!nuxt.options._prepare) {
      rmSync(outputDir, { recursive: true, force: true })
      mkdirSync(publicDir, { recursive: true })
      mkdirSync(serverDir, { recursive: true })
      for (const [relativePath, file] of library.publicAssets) {
        cpSync(file, nodePath.join(publicDir, ...relativePath.split('/')))
      }
      writeFileSync(nodePath.join(serverDir, PROTECTED_CONTENT_STORE.key), JSON.stringify(library.protectedContent))

      for (const [stem, entry] of Object.entries(library.protectedContent)) {
        if (!parseContentPasswordHash(entry.passwordHash)) {
          logger.warn(`${stem}：passwordHash 不是可接受的 ASP.NET Identity v3 雜湊（舊的 SHA-256、v2、HMAC-SHA1、參數超出範圍都不接受），這一頁會維持上鎖，任何密碼都解不開。`)
        }
      }
    }

    const content = (nuxt.options as { content?: { build?: { markdown?: Record<string, unknown> } } }).content ??= {}
    content.build ??= {}
    content.build.markdown ??= {}
    content.build.markdown.artiaContent = transformFingerprint(library.publicAssets.keys())

    nuxt.hook('nitro:config', (config) => {
      config.publicAssets ??= []
      config.publicAssets.push({ dir: publicDir, maxAge: 60 * 60 * 24 * 7 })
      config.serverAssets ??= []
      config.serverAssets.push({ baseName: PROTECTED_CONTENT_STORE.baseName, dir: serverDir })
    })

    nuxt.hook('content:file:beforeParse', ({ file }) => {
      preprocessMarkdownFile(file)
    })

    nuxt.hook('content:file:afterParse', ({ file, content }) => {
      applyArthubFrontMatter(content)
      if (file.id.endsWith('.md')) applyArthubTitle(content, file.body)
      sealContent(content)
      const docDir = file.path ? contentRelativePath(contentDir, nodePath.dirname(file.path)) : null
      if (docDir !== null) {
        rewriteAssetUrls(content.body, docDir, (reference, suffix) =>
          library.publicAssets.has(reference) ? assetPublicUrl(reference) + suffix : undefined)
      }
    })
  },
})

/**
 * artia-content：在建置期處理 Arthub 產生的 Markdown
 *
 * - content:file:beforeParse  以 remark-wysiwyg-breaks 前處理換行
 *   （Content v2 時代是 Nitro 執行期 hook；v3 在建置期解析，所以改成 Nuxt 模組 hook）
 * - content:file:afterParse   把 Arthub 的 `_path`、`_dir`… 轉成 v3 的正式欄位，
 *   並把內文裡編碼過的相對資產網址解碼（見 decodeRelativeAssetUrls）
 *
 * 本模組在 nuxt.config.ts 的 modules 排在 nuxt-content-assets 之前，afterParse 才會先於它執行。
 */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { createResolver, defineNuxtModule } from '@nuxt/kit'
import { applyArthubFrontMatter, decodeRelativeAssetUrls, preprocessMarkdownFile } from './transform'

/**
 * 轉換邏輯的指紋：@nuxt/content 的解析快取以 content.build.markdown 為鍵的一部分，
 * 轉換程式或 remark-wysiwyg-breaks 一變，快取的文件就要重新解析（做法同 nuxt-content-assets）。
 */
function transformFingerprint(): string {
  const { resolve } = createResolver(import.meta.url)
  const require = createRequire(import.meta.url)
  return createHash('sha256')
    .update(readFileSync(resolve('./transform.ts')))
    // 套件沒有匯出 package.json，改以它的程式本體代表版本
    .update(readFileSync(require.resolve('@coreator/remark-wysiwyg-breaks')))
    .digest('hex')
    .slice(0, 16)
}

export default defineNuxtModule({
  meta: {
    name: 'artia-content',
  },
  setup(_options, nuxt) {
    const content = (nuxt.options as { content?: { build?: { markdown?: Record<string, unknown> } } }).content ??= {}
    content.build ??= {}
    content.build.markdown ??= {}
    content.build.markdown.artiaContent = transformFingerprint()

    nuxt.hook('content:file:beforeParse', ({ file }) => {
      preprocessMarkdownFile(file)
    })

    nuxt.hook('content:file:afterParse', ({ content }) => {
      applyArthubFrontMatter(content)
      decodeRelativeAssetUrls(content.body)
    })
  },
})

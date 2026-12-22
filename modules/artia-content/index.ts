/**
 * artia-content：在建置期處理 Arthub 產生的 Markdown
 *
 * - content:file:beforeParse  以 remark-wysiwyg-breaks 前處理換行
 *   （Content v2 時代是 Nitro 執行期 hook；v3 在建置期解析，所以改成 Nuxt 模組 hook）
 * - content:file:afterParse   把 Arthub 的 `_path`、`_dir`… 轉成 v3 的正式欄位
 */
import { defineNuxtModule } from '@nuxt/kit'
import { applyArthubFrontMatter, preprocessMarkdownFile } from './transform'

export default defineNuxtModule({
  meta: {
    name: 'artia-content',
  },
  setup(_options, nuxt) {
    nuxt.hook('content:file:beforeParse', ({ file }) => {
      preprocessMarkdownFile(file)
    })

    nuxt.hook('content:file:afterParse', ({ content }) => {
      applyArthubFrontMatter(content)
    })
  },
})

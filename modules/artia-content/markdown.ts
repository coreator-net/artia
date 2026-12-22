/**
 * 建置期解析 Markdown：用 @nuxtjs/mdc 的 parseMarkdown（Nuxt Content 底下用的同一套解析器），
 * 目錄深度跟 Nuxt Content 的預設一樣（depth 2、searchDepth 2）。
 */
import type { MarkdownParser } from './library'

export const parseWithMdc: MarkdownParser = async (markdown) => {
  const { parseMarkdown } = await import('@nuxtjs/mdc/runtime')
  const parsed = await parseMarkdown(markdown, { toc: { depth: 2, searchDepth: 2 } })
  return { data: parsed.data ?? {}, body: { ...parsed.body, toc: parsed.toc } }
}

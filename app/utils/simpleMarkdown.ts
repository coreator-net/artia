/**
 * 摘要（description）的簡單格式：**粗體**、*斜體*、`程式碼`、換行
 *
 * 轉成節點清單交給 Vue 的範本渲染（SimpleMarkdown.vue），不組 HTML 字串、不用 v-html：
 * 文字一律是文字節點，內容裡的 <script>、onerror= 之類在結構上就不可能變成 HTML。
 * Arthub 的摘要偶爾帶 HTML 標籤（例如 <b>）：<br> 當換行，其他標籤拿掉、只留文字。
 */
export type SimpleMarkdownNode =
  | { kind: 'text' | 'strong' | 'em' | 'code'; text: string }
  | { kind: 'br' }

const INLINE = /\*\*(.+?)\*\*|\*(.+?)\*|`(.+?)`/g

function parseLine(line: string, nodes: SimpleMarkdownNode[]): void {
  let last = 0
  for (const match of line.matchAll(INLINE)) {
    if (match.index > last) nodes.push({ kind: 'text', text: line.slice(last, match.index) })
    const [, strong, em, code] = match
    if (strong !== undefined) nodes.push({ kind: 'strong', text: strong })
    else if (em !== undefined) nodes.push({ kind: 'em', text: em })
    else nodes.push({ kind: 'code', text: code! })
    last = match.index + match[0].length
  }
  if (last < line.length) nodes.push({ kind: 'text', text: line.slice(last) })
}

export function parseSimpleMarkdown(text: string | null | undefined): SimpleMarkdownNode[] {
  if (!text) return []
  const plain = text
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?[a-z][^>]*>/gi, '')
  const nodes: SimpleMarkdownNode[] = []
  plain.split('\n').forEach((line, index) => {
    if (index > 0) nodes.push({ kind: 'br' })
    parseLine(line, nodes)
  })
  return nodes
}

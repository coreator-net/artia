/**
 * 摘要的簡單格式（app/utils/simpleMarkdown.ts）：轉成節點，不產生 HTML 字串
 */
import { describe, expect, it } from 'vitest'
import { parseSimpleMarkdown } from '../../app/utils/simpleMarkdown'

describe('parseSimpleMarkdown', () => {
  it('粗體、斜體、程式碼、換行', () => {
    expect(parseSimpleMarkdown('a **b** *c* `d`\ne')).toEqual([
      { kind: 'text', text: 'a ' },
      { kind: 'strong', text: 'b' },
      { kind: 'text', text: ' ' },
      { kind: 'em', text: 'c' },
      { kind: 'text', text: ' ' },
      { kind: 'code', text: 'd' },
      { kind: 'br' },
      { kind: 'text', text: 'e' },
    ])
  })

  it('HTML 不會變成標籤：<br> 當換行，其他標籤拿掉只留文字', () => {
    expect(parseSimpleMarkdown('一<br>二<b>三</b><img src=x onerror=alert(1)>')).toEqual([
      { kind: 'text', text: '一' },
      { kind: 'br' },
      { kind: 'text', text: '二三' },
    ])
  })

  it('不成對的角括號與符號照原文保留（由 Vue 跳脫）', () => {
    expect(parseSimpleMarkdown('a < b && c > d')).toEqual([{ kind: 'text', text: 'a < b && c > d' }])
  })

  it('空值回傳空陣列', () => {
    expect(parseSimpleMarkdown('')).toEqual([])
    expect(parseSimpleMarkdown(null)).toEqual([])
    expect(parseSimpleMarkdown(undefined)).toEqual([])
  })
})

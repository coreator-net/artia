/**
 * 主題的文字色票對比：classic 與 dark 的文字、次要文字、弱化文字（日期、空狀態）、錯誤訊息
 * 在背景（bg）與卡片底色（surface）上都要達到 WCAG AA 的 4.5:1；
 * 弱化文字的元素都要用色票，不能各自寫一個顏色（axe 在精選書日期、歷史時間、空狀態抓到的就是這種）。
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const css = (name: string) => readFileSync(fileURLToPath(new URL(`../../app/assets/css/${name}`, import.meta.url)), 'utf8')

/** 取出某個選擇器區塊裡宣告的 --artia-color-* 變數 */
function tokens(source: string, selector: string): Record<string, string> {
  const start = source.indexOf(`${selector} {`)
  expect(start, `${selector} 不存在`).toBeGreaterThanOrEqual(0)
  const block = source.slice(start, source.indexOf('}', start))
  return Object.fromEntries([...block.matchAll(/--artia-color-([\w-]+):\s*(#[0-9a-f]{6})/gi)].map(m => [m[1]!, m[2]!.toLowerCase()]))
}

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi! + 0.05) / (lo! + 0.05)
}

const root = tokens(css('main.css'), ':root')
const themes = {
  classic: root,
  dark: { ...root, ...tokens(css('theme-dark.css'), '.artia-app-theme-dark') },
}

describe('contrast', () => {
  it('與 WCAG 的定義一致（黑白 21:1、同色 1:1）', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21)
    expect(contrast('#777777', '#777777')).toBe(1)
  })
})

describe.each(Object.entries(themes))('%s 主題', (name, colors) => {
  it.each(['text', 'text-secondary', 'text-muted', 'error'])('%s 在 bg 與 surface 上達到 4.5:1', (token) => {
    for (const background of ['bg', 'surface']) {
      expect(contrast(colors[token]!, colors[background]!), `${token} / ${background}`).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('日期、歷史時間、空狀態的文字用弱化文字的色票', () => {
    const source = css(`theme-${name}.css`)
    const rules = [...source.matchAll(/\.artia-([\w-]+?)-theme-\w+\s*\{([^}]*)\}/g)]
      .filter(([, selector]) => /(?:card-meta|history-time|history-datetime|-empty)$/.test(selector!))
    expect(rules.length).toBeGreaterThanOrEqual(5)
    for (const [, selector, body] of rules) {
      expect(body, selector).toMatch(/\bcolor:\s*var\(--artia-color-text-muted\)/)
    }
  })
})

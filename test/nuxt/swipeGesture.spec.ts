/**
 * 滑動換頁的判斷（純函式，但要 DOM，所以放在 nuxt 專案）：只有明顯的橫向滑動才算，起點在可橫向捲動的元素裡不算
 */
import { afterEach, describe, expect, it } from 'vitest'
import { startsInHorizontalScroller, swipeDirection } from '~/utils/swipe'

describe('swipeDirection', () => {
  it('左滑（手指往左）→ 下一頁；右滑 → 上一頁', () => {
    expect(swipeDirection({ x: 300, y: 100 }, { x: 200, y: 110 })).toBe('next')
    expect(swipeDirection({ x: 100, y: 100 }, { x: 200, y: 90 })).toBe('prev')
  })

  it('橫向位移不到門檻不算', () => {
    expect(swipeDirection({ x: 100, y: 0 }, { x: 149, y: 0 })).toBeNull()
    expect(swipeDirection({ x: 100, y: 0 }, { x: 150, y: 0 })).toBe('prev')
  })

  it('斜著滑（橫向沒有明顯大於縱向）多半是在捲動，不算', () => {
    // 橫向 100、縱向 60：未達 2 倍
    expect(swipeDirection({ x: 300, y: 100 }, { x: 200, y: 160 })).toBeNull()
    // 橫向 100、縱向 50：剛好 2 倍
    expect(swipeDirection({ x: 300, y: 100 }, { x: 200, y: 150 })).toBe('next')
  })

  it('可以調整門檻與比例', () => {
    expect(swipeDirection({ x: 0, y: 0 }, { x: 30, y: 0 }, { minDistance: 20 })).toBe('prev')
    expect(swipeDirection({ x: 0, y: 0 }, { x: 100, y: 40 }, { ratio: 3 })).toBeNull()
  })
})

describe('startsInHorizontalScroller', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  const setup = (html: string) => {
    document.body.innerHTML = `<div id="area">${html}</div>`
    return document.getElementById('area')!
  }

  it('一般段落不算', () => {
    const area = setup('<p id="t">內文</p>')
    expect(startsInHorizontalScroller(document.getElementById('t'), area)).toBe(false)
  })

  it.each([
    ['表格的儲存格', '<table><tbody><tr><td id="t">1</td></tr></tbody></table>'],
    ['程式碼區塊', '<pre><code><span id="t">const a = 1</span></code></pre>'],
    ['行內程式碼', '<p>看 <code id="t">npm ci</code></p>'],
  ])('%s裡算', (_name, html) => {
    const area = setup(html)
    expect(startsInHorizontalScroller(document.getElementById('t'), area)).toBe(true)
  })

  it('文字節點也往上找', () => {
    const area = setup('<pre id="p">text</pre>')
    expect(startsInHorizontalScroller(document.getElementById('p')!.firstChild, area)).toBe(true)
  })

  it('overflow-x 可捲且內容比框寬的元素裡算；不可捲或沒超出不算', () => {
    const area = setup('<div id="s" style="overflow-x:auto"><span id="t">寬</span></div><div id="n" style="overflow-x:hidden"><span id="u">寬</span></div>')
    for (const id of ['s', 'n']) {
      const el = document.getElementById(id)!
      Object.defineProperty(el, 'scrollWidth', { value: 800 })
      Object.defineProperty(el, 'clientWidth', { value: 300 })
    }
    expect(startsInHorizontalScroller(document.getElementById('t'), area)).toBe(true)
    expect(startsInHorizontalScroller(document.getElementById('u'), area)).toBe(false)
  })

  it('只找到 boundary 為止（內文區外層的表格不算）', () => {
    document.body.innerHTML = '<table><tbody><tr><td><div id="area"><p id="t">內文</p></div></td></tr></tbody></table>'
    const area = document.getElementById('area')!
    expect(startsInHorizontalScroller(document.getElementById('t'), area)).toBe(false)
  })

  it('沒有目標時不算', () => {
    expect(startsInHorizontalScroller(null)).toBe(false)
  })
})

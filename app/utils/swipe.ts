/**
 * 內文區的左右滑動換頁（純函式）
 *
 * 只有「明顯的橫向滑動」才換頁，避免捲動、縮放、操作表格時誤觸：
 * - 橫向位移至少 minDistance px
 * - 橫向位移要大於縱向位移的 ratio 倍（斜著滑多半是在捲頁面）
 * - 起點不在可以橫向捲動的元素裡（表格、程式碼區塊，或 overflow-x 可捲且內容比框寬的元素）
 */

export interface SwipePoint {
  x: number
  y: number
}

export interface SwipeOptions {
  minDistance?: number
  ratio?: number
}

export type SwipeDirection = 'next' | 'prev'

/** 左滑（手指往左）→ 下一頁；右滑 → 上一頁；不算滑動 → null */
export function swipeDirection(start: SwipePoint, end: SwipePoint, options: SwipeOptions = {}): SwipeDirection | null {
  const { minDistance = 50, ratio = 2 } = options
  const dx = start.x - end.x
  const dy = start.y - end.y
  if (Math.abs(dx) < minDistance) return null
  if (Math.abs(dx) < Math.abs(dy) * ratio) return null
  return dx > 0 ? 'next' : 'prev'
}

/** 本身就會橫向捲動或常常比畫面寬的元素 */
const HORIZONTAL_SCROLLER_SELECTOR = 'table, pre, code'

/**
 * 觸控起點是否落在可以橫向捲動的元素裡（只往上找到 boundary 為止）
 * 在這些元素裡左右滑是要捲動內容，不是換頁
 */
export function startsInHorizontalScroller(target: EventTarget | null, boundary?: Element | null): boolean {
  let el: Element | null = target instanceof Element ? target : (target as Node | null)?.parentElement ?? null
  while (el && el !== boundary) {
    if (el.matches(HORIZONTAL_SCROLLER_SELECTOR)) return true
    if (el.scrollWidth > el.clientWidth) {
      const overflowX = getComputedStyle(el).overflowX
      if (overflowX === 'auto' || overflowX === 'scroll') return true
    }
    el = el.parentElement
  }
  return false
}

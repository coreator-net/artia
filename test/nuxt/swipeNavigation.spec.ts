/**
 * 前後頁導覽的滑動換頁：只在內文區生效，頁面其他地方滑動不換頁
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import Navigation from '~/components/layout/page-content/Navigation.vue'

// 換頁走 router.push：攔下來檢查目的地，不真的導頁
let pushMock: ReturnType<typeof vi.fn>

const siblings = [
  { path: '/content/書/第一章', displayTitle: '第一章' },
  { path: '/content/書/第二章', displayTitle: '第二章' },
  { path: '/content/書/第三章', displayTitle: '第三章' },
]

let area: HTMLElement
let wrapper: VueWrapper | undefined

beforeEach(() => {
  pushMock = vi.spyOn(useRouter(), 'push').mockResolvedValue(undefined) as unknown as ReturnType<typeof vi.fn>
  area = document.createElement('div')
  area.innerHTML = '<p id="para">內文</p><pre id="code">long code</pre>'
  document.body.appendChild(area)
})

afterEach(() => {
  vi.restoreAllMocks()
  wrapper?.unmount()
  wrapper = undefined
  area.remove()
})

function touch(type: 'touchstart' | 'touchend', target: EventTarget, x: number, y: number, fingers = 1) {
  const event = new Event(type, { bubbles: true })
  const point = { clientX: x, clientY: y }
  Object.defineProperty(event, 'touches', { value: type === 'touchstart' ? Array(fingers).fill(point) : [] })
  Object.defineProperty(event, 'changedTouches', { value: [point] })
  target.dispatchEvent(event)
}

function swipe(target: EventTarget, from: [number, number], to: [number, number], fingers = 1) {
  touch('touchstart', target, ...from, fingers)
  touch('touchend', target, ...to)
}

const mountNav = async (swipeArea: HTMLElement | null = area) => {
  wrapper = await mountSuspended(Navigation, {
    props: { siblings, currentPath: '/content/書/第二章', swipeArea },
  })
  return wrapper
}

const para = () => document.getElementById('para')!

describe('滑動換頁', () => {
  it('內文區左滑 → 下一頁、右滑 → 上一頁', async () => {
    await mountNav()
    swipe(para(), [300, 100], [150, 110])
    expect(pushMock).toHaveBeenLastCalledWith(encodeURI('/content/書/第三章'))
    swipe(para(), [100, 100], [250, 100])
    expect(pushMock).toHaveBeenLastCalledWith(encodeURI('/content/書/第一章'))
  })

  it('在內文區外（document 其他地方）滑動不換頁', async () => {
    await mountNav()
    swipe(document.body, [300, 100], [100, 100])
    expect(pushMock).not.toHaveBeenCalled()
  })

  it('縱向為主的滑動（捲頁面）不換頁', async () => {
    await mountNav()
    swipe(para(), [300, 100], [220, 400])
    expect(pushMock).not.toHaveBeenCalled()
  })

  it('起點在程式碼區塊裡不換頁', async () => {
    await mountNav()
    swipe(document.getElementById('code')!, [300, 100], [100, 100])
    expect(pushMock).not.toHaveBeenCalled()
  })

  it('兩指（縮放）不換頁', async () => {
    await mountNav()
    swipe(para(), [300, 100], [100, 100], 2)
    expect(pushMock).not.toHaveBeenCalled()
  })

  it('沒有給內文區就不啟用；卸載後不再監聽', async () => {
    await mountNav(null)
    swipe(para(), [300, 100], [100, 100])
    expect(pushMock).not.toHaveBeenCalled()

    wrapper!.unmount()
    wrapper = undefined
    await mountNav()
    wrapper!.unmount()
    wrapper = undefined
    swipe(para(), [300, 100], [100, 100])
    expect(pushMock).not.toHaveBeenCalled()
  })
})

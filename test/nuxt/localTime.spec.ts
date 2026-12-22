/**
 * LocalTime：SSR 與 hydration 輸出 UTC（不經過 Intl），掛載後換成訪客的時區與語系格式；datetime 屬性保留原始 ISO 字串
 * （SSR 那一半由 dateTime.spec 的 formatUtcStable 釘住：與時區、ICU 版本無關；瀏覽器端的 hydration 由 test/browser/console.spec 守住）
 */
import { describe, expect, it, vi } from 'vitest'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import LocalTime from '~/components/LocalTime.vue'
import HistoryTimeline from '~/components/layout/HistoryTimeline.vue'
import { formatDateTime } from '~/utils/dateTime'

const ISO = '2026-01-01T20:30:00.0000000Z'

const { fetchMock } = vi.hoisted(() => ({ fetchMock: vi.fn() }))
mockNuxtImport('$fetch', () => fetchMock)

describe('LocalTime', () => {
  it('掛載後以訪客（執行環境）的時區顯示，datetime 是原始 ISO 字串', async () => {
    const wrapper = await mountSuspended(LocalTime, { props: { datetime: ISO, withTime: true } })
    const time = wrapper.find('time')
    expect(time.attributes('datetime')).toBe(ISO)
    expect(time.text()).toBe(formatDateTime(ISO, { locale: 'zh-TW', timeZone: undefined, withTime: true }))
    expect(time.text()).not.toContain('UTC')
  })

  it('英文介面用 en-US 的格式', async () => {
    const wrapper = await mountSuspended(LocalTime, { route: '/en', props: { datetime: ISO } })
    expect(wrapper.text()).toBe(formatDateTime(ISO, { locale: 'en-US', timeZone: undefined, withTime: false }))
  })

  it('不合法的時間原樣顯示', async () => {
    const wrapper = await mountSuspended(LocalTime, { props: { datetime: '不明' } })
    expect(wrapper.text()).toBe('不明')
  })
})

describe('歷史時間軸（HistoryTimeline）', () => {
  it('每筆紀錄的時間是 <time datetime>，相對時間在掛載後依「現在」計算', async () => {
    clearNuxtData()
    const yesterday = new Date(Date.now() - 36 * 60 * 60 * 1000).toISOString()
    fetchMock.mockResolvedValue({ path: '/a', title: 'A', body: null, historyRecords: [{ code: 'geng', recordTime: yesterday, commit: '修正錯字' }] })
    const wrapper = await mountSuspended(HistoryTimeline)
    expect(wrapper.find('time').attributes('datetime')).toBe(yesterday)
    expect(wrapper.find('[class*="sidebar-history-time-"]').text()).toBe('昨天')
    // 修改者只有代碼（code），名字從哪裡來定案前不顯示
    expect(wrapper.text()).not.toContain('geng')
    expect(wrapper.text()).toContain('修正錯字')
  })
})

/**
 * dateTime：時區由呼叫端指定，同一個時間在任何執行環境都格式化成同樣的字
 */
import { afterEach, describe, expect, it } from 'vitest'
import { formatDateTime, formatUtcStable, relativeTime } from '../../app/utils/dateTime'

const ISO = '2026-01-01T20:30:00.0000000Z'
const originalTz = process.env.TZ

afterEach(() => {
  process.env.TZ = originalTz
})

describe('formatDateTime', () => {
  it('指定 UTC 時與執行環境的時區無關（SSR 與 hydration 的輸出一致）', () => {
    const format = { locale: 'zh-TW', timeZone: 'UTC', withTime: true }
    process.env.TZ = 'Asia/Taipei'
    const taipei = formatDateTime(ISO, format)
    process.env.TZ = 'America/Los_Angeles'
    const losAngeles = formatDateTime(ISO, format)
    expect(taipei).toBe(losAngeles)
    expect(taipei).toContain('2026/01/01')
    expect(taipei).toContain('UTC')
  })

  it('指定訪客的時區時換成當地時間（台北已經是隔天早上）', () => {
    const text = formatDateTime(ISO, { locale: 'zh-TW', timeZone: 'Asia/Taipei', withTime: true })
    expect(text).toContain('2026/01/02')
    expect(text).toContain('04:30')
  })

  it('只要日期時不帶時、分與時區名稱', () => {
    expect(formatDateTime(ISO, { locale: 'en-US', timeZone: 'UTC', withTime: false })).toBe('01/01/2026')
  })

  it('不合法的時間回傳 null', () => {
    expect(formatDateTime('不是時間', { locale: 'zh-TW', timeZone: 'UTC', withTime: true })).toBeNull()
  })
})

describe('formatUtcStable（SSR 與 hydration 的字）', () => {
  it('UTC、只有數字與 ASCII：與執行環境的時區、ICU 版本都無關', () => {
    process.env.TZ = 'Asia/Taipei'
    const taipei = formatUtcStable(ISO, true)
    process.env.TZ = 'America/Los_Angeles'
    expect(formatUtcStable(ISO, true)).toBe(taipei)
    expect(taipei).toBe('2026-01-01 20:30 UTC')
    expect(taipei).toMatch(/^[\x20-\x7e]+$/)
  })

  it('只要日期時只有年月日（UTC 的日期，台北已經是隔天也一樣）', () => {
    expect(formatUtcStable(ISO, false)).toBe('2026-01-01')
    expect(formatUtcStable('2026-03-04T00:05:00+08:00', true)).toBe('2026-03-03 16:05 UTC')
  })

  it('不合法的時間回傳 null', () => {
    expect(formatUtcStable('不是時間', true)).toBeNull()
  })
})

describe('relativeTime', () => {
  const now = new Date('2026-03-10T12:00:00Z')

  it('依相差天數分成今天、昨天、天、週、月、年', () => {
    expect(relativeTime('2026-03-10T01:00:00Z', now)).toEqual({ unit: 'today' })
    expect(relativeTime('2026-03-09T01:00:00Z', now)).toEqual({ unit: 'yesterday' })
    expect(relativeTime('2026-03-07T12:00:00Z', now)).toEqual({ unit: 'days', count: 3 })
    expect(relativeTime('2026-02-24T12:00:00Z', now)).toEqual({ unit: 'weeks', count: 2 })
    expect(relativeTime('2026-01-01T12:00:00Z', now)).toEqual({ unit: 'months', count: 2 })
    expect(relativeTime('2024-03-01T12:00:00Z', now)).toEqual({ unit: 'years', count: 2 })
  })

  it('未來的時間算今天；不合法的時間回傳 null', () => {
    expect(relativeTime('2026-03-11T12:00:00Z', now)).toEqual({ unit: 'today' })
    expect(relativeTime('x', now)).toBeNull()
  })
})

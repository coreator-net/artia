/**
 * 頻率限制（server/utils/rateLimit.ts）
 */
import { describe, expect, it } from 'vitest'
import { createRateLimiter } from '../../server/utils/rateLimit'

describe('createRateLimiter', () => {
  it('時間窗內超過上限就擋，並告訴多久後再試；不同的鍵各算各的', () => {
    let time = 0
    const limiter = createRateLimiter({ limit: 2, windowMs: 10_000, now: () => time })
    expect(limiter.hit('a')).toEqual({ allowed: true })
    expect(limiter.hit('a')).toEqual({ allowed: true })
    time = 4_000
    expect(limiter.hit('a')).toEqual({ allowed: false, retryAfterSeconds: 6 })
    expect(limiter.hit('b')).toEqual({ allowed: true })
  })

  it('時間窗過了重新計算', () => {
    let time = 0
    const limiter = createRateLimiter({ limit: 1, windowMs: 1_000, now: () => time })
    limiter.hit('a')
    expect(limiter.hit('a').allowed).toBe(false)
    time = 1_000
    expect(limiter.hit('a').allowed).toBe(true)
  })

  it('剩不到一秒時至少回 1 秒', () => {
    let time = 0
    const limiter = createRateLimiter({ limit: 1, windowMs: 1_000, now: () => time })
    limiter.hit('a')
    time = 999
    expect(limiter.hit('a')).toEqual({ allowed: false, retryAfterSeconds: 1 })
  })
})

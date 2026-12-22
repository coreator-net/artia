/**
 * /api/health：輕量、不快取、不洩漏任何設定
 */
import { describe, expect, it } from 'vitest'
import { healthResponse } from '../../server/utils/health'

describe('/api/health', () => {
  it('回 200 與 { status: "ok" }，不可快取', async () => {
    const response = healthResponse()
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(response.headers.get('content-type')).toContain('application/json')
    expect(await response.json()).toEqual({ status: 'ok' })
  })
})

/**
 * 頻率限制：同一個鍵（例如來源 IP、IP＋內容路徑）在一段時間內最多幾次
 *
 * 記在這個伺服器程序的記憶體裡：artia 是單一程序部署，重開就歸零。
 * 要多個程序共用時，換成 Nitro storage 的共用後端即可，呼叫端不用改。
 */
export interface RateLimitOptions {
  /** 一個時間窗內允許的次數 */
  limit: number
  /** 時間窗長度（毫秒） */
  windowMs: number
  /** 取得現在時間（測試用；預設 Date.now） */
  now?: () => number
}

export type RateLimitResult =
  | { allowed: true }
  | { allowed: false; retryAfterSeconds: number }

export interface RateLimiter {
  /** 記一次；超過上限時不允許，並告訴多久後再試 */
  hit: (key: string) => RateLimitResult
}

export function createRateLimiter({ limit, windowMs, now = Date.now }: RateLimitOptions): RateLimiter {
  const windows = new Map<string, { startedAt: number; count: number }>()

  return {
    hit(key) {
      const time = now()
      // 順手清掉過期的時間窗，記憶體不會無限長大
      for (const [k, w] of windows) {
        if (time - w.startedAt >= windowMs) windows.delete(k)
      }

      const current = windows.get(key)
      if (!current) {
        windows.set(key, { startedAt: time, count: 1 })
        return { allowed: true }
      }
      if (current.count < limit) {
        current.count += 1
        return { allowed: true }
      }
      return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((current.startedAt + windowMs - time) / 1000)) }
    },
  }
}

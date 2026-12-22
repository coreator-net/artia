/**
 * 健康檢查的回應（純函式，方便單元測試；路由在 server/api/health.get.ts）
 *
 * 只表示伺服器程序活著、能處理請求；不查內容資料庫、不做 SSR，
 * 也不帶任何設定或版本資訊（repo 公開，回應也公開）。
 */
export function healthResponse(): Response {
  return new Response(JSON.stringify({ status: 'ok' }), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      // 不讓代理或 CDN 快取，否則程序掛了也會看到舊的 ok
      'cache-control': 'no-store',
    },
  })
}

/**
 * 健康檢查：容器 HEALTHCHECK 與負載平衡器用（回應內容見 server/utils/health.ts）
 * 每 30 秒打一次也不會增加負擔
 */
import { defineHandler } from 'nuxt/server'

export default defineHandler(() => healthResponse())

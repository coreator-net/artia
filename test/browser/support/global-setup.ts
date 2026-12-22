/**
 * 測試開始前：
 * 1. 把測試站的每個變體各 `nuxt build` 一次（正式 build）。設 E2E_SKIP_BUILD=1 可沿用上一次的輸出
 * 2. 起假 SMTP（test/e2e/fakeSmtp.ts，埠由作業系統指定），埠放進環境變數給 worker 的站使用；
 *    全部跑完才關（回傳的函式是 teardown）
 */
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { startFakeSmtp } from '../../e2e/fakeSmtp'
import { FIXTURE_ROOT, SMTP_PORT_ENV, VARIANTS, outputDir } from './config'

export default async function globalSetup() {
  const require = createRequire(import.meta.url)
  const nuxi = require.resolve('@nuxt/cli/cli')
  for (const variant of VARIANTS) {
    if (process.env.E2E_SKIP_BUILD === '1' && existsSync(join(outputDir(variant), 'server', 'index.mjs'))) continue
    execFileSync(process.execPath, [nuxi, 'build', FIXTURE_ROOT], {
      stdio: 'inherit',
      env: { ...process.env, ARTIA_E2E_VARIANT: variant },
    })
  }

  const smtp = await startFakeSmtp()
  process.env[SMTP_PORT_ENV] = String(smtp.port)
  return () => smtp.close()
}

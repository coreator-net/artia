/**
 * 啟動腳本的最後一步：在本機起建置好的網站（.output/），等它能回應後打開瀏覽器
 *
 * - 只聽本機（HOST 預設 127.0.0.1），別台電腦連不進來；要改可以自己設 HOST、PORT 環境變數
 * - 埠被占用時先說清楚再停，不讓伺服器丟一長串錯誤
 * - ARTIA_NO_BROWSER=1 時不開瀏覽器（沒有桌面的環境、自動化測試）
 * - 關掉這個視窗（或按 Ctrl+C）網站就停止
 */
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { createServer } from 'node:net'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const entry = fileURLToPath(new URL('../.output/server/index.mjs', import.meta.url))
const host = process.env.HOST || '127.0.0.1'
const port = Number(process.env.PORT || 3000)
const localUrl = `http://localhost:${port}`
// 0.0.0.0／:: 是「所有網卡」，自己連自己要用 127.0.0.1
const probeHost = host === '0.0.0.0' || host === '::' ? '127.0.0.1' : host
const healthUrl = `http://${probeHost.includes(':') ? `[${probeHost}]` : probeHost}:${port}/api/health`

const fail = (lines) => {
  console.error(['', ...lines, ''].join('\n'))
  process.exit(1)
}

if (!existsSync(entry)) {
  fail([
    '找不到建置好的網站（.output/server/index.mjs）。請重新執行啟動檔，它會先建置。',
    'The built site (.output/server/index.mjs) is missing. Run the launcher again; it builds the site first.',
  ])
}

const portFree = () => new Promise((resolve) => {
  const probe = createServer()
  probe.once('error', () => resolve(false))
  probe.once('listening', () => probe.close(() => resolve(true)))
  probe.listen(port, host)
})

if (!(await portFree())) {
  fail([
    `埠 ${port} 已經有別的程式在用（可能是另一個還開著的網站視窗）。請先關掉它，或設定 PORT 環境變數換一個埠。`,
    `Port ${port} is already in use (maybe another launcher window is still open). Close it, or set the PORT environment variable to use another port.`,
  ])
}

const server = spawn(process.execPath, [entry], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, NODE_ENV: 'production', HOST: host, PORT: String(port) },
})

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.kill(signal))
}
server.on('exit', code => process.exit(code ?? 0))

const openBrowser = (url) => {
  const [command, args] = process.platform === 'win32'
    ? ['cmd', ['/c', 'start', '""', url]]
    : process.platform === 'darwin'
      ? ['open', [url]]
      : ['xdg-open', [url]]
  try {
    const child = spawn(command, args, { stdio: 'ignore', detached: true, windowsVerbatimArguments: true })
    child.on('error', () => {})
    child.unref()
  }
  catch {
    // 打不開瀏覽器不影響網站本身，網址已經印出來了
  }
}

const waitUntilReady = async () => {
  const deadline = Date.now() + 60_000
  while (Date.now() < deadline) {
    try {
      const response = await fetch(healthUrl)
      if (response.ok) return true
    }
    catch {
      // 還沒起來，稍後再試
    }
    await new Promise(resolve => setTimeout(resolve, 500))
  }
  return false
}

if (await waitUntilReady()) {
  console.log([
    '',
    `網站已啟動：${localUrl}`,
    '關掉這個視窗（或按 Ctrl+C）網站就會停止。',
    '',
    `Your site is running at ${localUrl}`,
    'Close this window (or press Ctrl+C) to stop it.',
    '',
  ].join('\n'))
  if (process.env.ARTIA_NO_BROWSER !== '1') openBrowser(localUrl)
}
else {
  console.error(`網站 60 秒內沒有回應，請看上面的訊息。／The site did not respond within 60 seconds; see the messages above.`)
}

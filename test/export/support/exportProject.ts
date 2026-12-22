/**
 * 模擬 Arthub「我的 Artia」的「產專案＋內容」：照 export-ignore.json 把 artia 的檔案複製到一個暫存資料夾、
 * 換上作者的 site.config.json、把作品內容放進 content/，再用作者會用的啟動檔（Windows 是 start.bat，其他是 start.sh）跑起來。
 *
 * 對照 Arthub「產專案」的實作（組專案與 export-ignore 比對）：
 * - 檔案清單是 git 追蹤的檔案（Arthub 讀的是 GitHub 上那個 commit 的檔案樹）
 * - 符合 export-ignore.json 的不放；export-ignore.json 本身與 site.config.json 也不放（設定檔換成作者的）
 * - 作品內容（Arthub 的打包檔）原樣放進 content/
 *
 * 暫存資料夾在作業系統的暫存目錄（不在 repo 裡）：放在 repo 底下的話，Node 找不到套件時會往上層的 node_modules 找，
 * 包裡少了檔案也看不出來。
 */
import { type ChildProcess, execFileSync, spawn } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const ARTIA_ROOT = fileURLToPath(new URL('../../..', import.meta.url))

/** 作品內容（假裝是 Arthub 的打包檔解開後的樣子），放進專案的 content/ */
export const CONTENT_FIXTURE = fileURLToPath(new URL('../../fixtures/export-site/content', import.meta.url))

/** 產出的專案放這裡；可以用 ARTIA_EXPORT_E2E_DIR 換位置 */
export const PROJECT_DIR = process.env.ARTIA_EXPORT_E2E_DIR || join(tmpdir(), 'artia-export-e2e', 'artia-site')

/** 專案起站的埠（vitest 整合測試用 3101、瀏覽器 e2e 用 3102，這裡跟它們錯開） */
export const EXPORT_PORT = 3391
export const BASE_URL = `http://127.0.0.1:${EXPORT_PORT}`

/**
 * export-ignore.json 的比對規則，照 Arthub 的 compileExportIgnore（gitignore 的子集）：
 * 結尾 `/` 是資料夾；沒有 `/` 的樣式比對任何一層的名字，有 `/` 的從根目錄比；`*` 一層、`**` 跨層、`?` 一個字；`!` 開頭是「要留」，最後符合的說了算。
 */
export function compileExportIgnore(patterns: readonly string[]): (path: string) => boolean {
  const escape = (text: string) => text.replace(/[.+^${}()|[\]\\]/g, '\\$&')
  const toRegExp = (pattern: string) => {
    let body = pattern
    const directory = body.endsWith('/')
    if (directory) body = body.slice(0, -1)
    const anchored = body.startsWith('/') || body.includes('/')
    body = body.replace(/^\//, '')
    let source = ''
    for (let i = 0; i < body.length; i++) {
      const char = body[i]!
      if (char === '*' && body[i + 1] === '*') {
        i++
        if (body[i + 1] === '/') {
          i++
          source += '(?:.*/)?'
        }
        else {
          source += '.*'
        }
      }
      else if (char === '*') source += '[^/]*'
      else if (char === '?') source += '[^/]'
      else source += escape(char)
    }
    return new RegExp(`^${anchored ? '' : '(?:.*/)?'}${source}${directory ? '/' : '(?:/|$)'}`)
  }
  const rules = patterns.map(pattern => ({
    keep: pattern.startsWith('!'),
    regex: toRegExp(pattern.startsWith('!') ? pattern.slice(1) : pattern),
  }))
  return (path) => {
    let ignored = false
    for (const rule of rules) {
      if (rule.regex.test(path)) ignored = !rule.keep
    }
    return ignored
  }
}

/** 包裡會有哪些 artia 的檔案（repo 根目錄起算的路徑） */
export function exportedSourceFiles(): string[] {
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: ARTIA_ROOT, encoding: 'utf8' })
    .split('\0')
    .filter(Boolean)
  const patterns = JSON.parse(readFileSync(join(ARTIA_ROOT, 'export-ignore.json'), 'utf8')) as string[]
  const isIgnored = compileExportIgnore(patterns)
  return tracked.filter(path =>
    path !== 'export-ignore.json'
    && path !== 'site.config.json'
    && !isIgnored(path)
    // git 追蹤、但工作目錄已經刪掉的檔案（還沒 commit 的刪除）
    && existsSync(join(ARTIA_ROOT, path)))
}

/**
 * 產出專案：清空資料夾（E2E_KEEP_INSTALL=1 時留著上次裝好的 node_modules，等於作者第二次執行啟動檔），
 * 放進 artia 的檔案與作品內容。site.config.json 另外由 {@link writeSiteConfig} 寫。
 */
export function exportProject(): void {
  const keepInstall = process.env.E2E_KEEP_INSTALL === '1'
  if (existsSync(PROJECT_DIR)) {
    for (const entry of readdirSync(PROJECT_DIR)) {
      if (keepInstall && entry === 'node_modules') continue
      rmSync(join(PROJECT_DIR, entry), { recursive: true, force: true })
    }
  }
  mkdirSync(PROJECT_DIR, { recursive: true })
  for (const path of exportedSourceFiles()) {
    const target = join(PROJECT_DIR, path)
    mkdirSync(dirname(target), { recursive: true })
    cpSync(join(ARTIA_ROOT, path), target)
  }
  cpSync(CONTENT_FIXTURE, join(PROJECT_DIR, 'content'), { recursive: true })
}

/** 換上作者的設定檔（Arthub 下載的是這份文字原樣） */
export function writeSiteConfig(text: string): void {
  writeFileSync(join(PROJECT_DIR, 'site.config.json'), text)
}

export interface Launch {
  child: ChildProcess
  /** 到目前為止的輸出（stdout 與 stderr 混在一起，照出現順序） */
  output: () => string
  /** 結束時的結束碼 */
  exited: Promise<number | null>
}

/**
 * 跑作者的啟動檔：Windows 是 start.bat，其他是 start.sh（macOS 的 start.command 也是呼叫 start.sh）。
 * 用跑測試的這個 Node（放在 PATH 最前面）；不開瀏覽器（ARTIA_NO_BROWSER=1）；埠用 {@link EXPORT_PORT}。
 * 拿掉 npm 傳下來的 npm_* 環境變數，跟作者雙擊啟動檔時一樣乾淨。
 */
export function launch(): Launch {
  const env: NodeJS.ProcessEnv = {}
  for (const [key, value] of Object.entries(process.env)) {
    if (/^npm_/i.test(key) || /^NUXT_/i.test(key) || key === 'NODE_OPTIONS' || key === 'NODE_ENV') continue
    env[key] = value
  }
  // Windows 的環境變數名稱不分大小寫，但複製出來的物件分；找出實際的鍵（通常是 Path）
  const pathKey = Object.keys(env).find(key => key.toUpperCase() === 'PATH') ?? 'PATH'
  env[pathKey] = [dirname(process.execPath), env[pathKey]].filter(Boolean).join(process.platform === 'win32' ? ';' : ':')
  env.PORT = String(EXPORT_PORT)
  env.HOST = '127.0.0.1'
  env.ARTIA_NO_BROWSER = '1'

  const windows = process.platform === 'win32'
  const child = spawn(windows ? 'cmd.exe' : 'sh', windows ? ['/d', '/c', '.\\start.bat'] : ['start.sh'], {
    cwd: PROJECT_DIR,
    env,
    // stdin 接空的：start.bat 失敗時的 pause、start.command 的 read 都會直接過去
    stdio: ['ignore', 'pipe', 'pipe'],
    // 非 Windows 開新的行程群組，收的時候整組一起收（啟動檔 → start-local → 網站）
    detached: !windows,
  })
  let output = ''
  child.stdout!.setEncoding('utf8').on('data', (chunk: string) => (output += chunk))
  child.stderr!.setEncoding('utf8').on('data', (chunk: string) => (output += chunk))
  const exited = new Promise<number | null>(resolve => child.on('exit', code => resolve(code)))
  return { child, output: () => output, exited }
}

/** 等啟動檔印出「網站已啟動」；先結束或逾時就丟錯，附上輸出 */
export async function waitUntilStarted(run: Launch, timeoutMs: number): Promise<void> {
  const deadline = Date.now() + timeoutMs
  let exitCode: number | null | undefined
  void run.exited.then((code) => {
    exitCode = code
  })
  while (Date.now() < deadline) {
    if (run.output().includes(`網站已啟動：http://localhost:${EXPORT_PORT}`)) return
    if (exitCode !== undefined) break
    await new Promise(resolve => setTimeout(resolve, 500))
  }
  throw new Error(`啟動檔沒有把網站跑起來（結束碼 ${String(exitCode)}）。輸出：\n${run.output().slice(-8000)}`)
}

/** 收掉啟動檔與它起的所有行程 */
export async function stop(run: Launch): Promise<void> {
  if (run.child.exitCode !== null || run.child.pid === undefined) return
  if (process.platform === 'win32') {
    try {
      execFileSync('taskkill', ['/pid', String(run.child.pid), '/T', '/F'], { stdio: 'ignore' })
    }
    catch {
      // 已經結束
    }
  }
  else {
    try {
      process.kill(-run.child.pid, 'SIGTERM')
    }
    catch {
      // 已經結束
    }
  }
  await Promise.race([run.exited, new Promise(resolve => setTimeout(resolve, 10_000))])
}

/** 埠上有沒有東西在回應 */
export async function isServing(): Promise<boolean> {
  try {
    await fetch(`${BASE_URL}/api/health`, { signal: AbortSignal.timeout(2_000) })
    return true
  }
  catch {
    return false
  }
}

/**
 * 給作者雙擊的啟動腳本（start.bat／start.command／start.sh）與它們用的 Node 版本檢查
 *
 * - scripts/check-node-version.mjs 實際執行：版本符不符合 package.json 的 engines.node、不符時的訊息與結束碼
 * - 腳本的流程約定：先檢查 node → 版本 → 沒有 node_modules 才 npm ci → 建置 → 啟動；Windows 出錯要 pause
 * - 換行與執行權限：.bat 是 CRLF，.sh／.command 是 LF 而且可執行
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(__dirname, '..', '..')
const read = (name: string) => readFileSync(join(root, name), 'utf8')
const pkg = JSON.parse(read('package.json')) as { engines?: { node?: string }, license?: string }

const check = (version: string) => {
  const result = spawnSync(process.execPath, [join(root, 'scripts', 'check-node-version.mjs'), version], { encoding: 'utf8' })
  return { code: result.status, output: result.stdout + result.stderr }
}

describe('scripts/check-node-version.mjs', () => {
  it('package.json 有 engines.node，授權是 Elastic-2.0', () => {
    expect(pkg.engines?.node).toBeTruthy()
    expect(pkg.license).toBe('Elastic-2.0')
  })

  it.each([
    '22.22.3', '22.30.0', 'v24.15.0', '24.24.0', '26.0.0', '27.1.2',
  ])('%s 符合 engines，結束碼 0、不印任何東西', (version) => {
    expect(check(version)).toEqual({ code: 0, output: '' })
  })

  it.each([
    '20.19.0', '22.13.0', '22.22.2', '23.11.0', '24.14.9', '25.9.0',
  ])('%s 不符合 engines：結束碼 1，中英文說明要裝的版本與下載網址', (version) => {
    const { code, output } = check(version)
    expect(code).toBe(1)
    expect(output).toContain(`這台電腦上的是 ${version}`)
    expect(output).toContain(`this computer has ${version}`)
    expect(output).toContain(pkg.engines!.node!)
    expect(output).toContain('https://nodejs.org')
    expect(output).toContain('LTS')
  })

  it('沒給版本時檢查正在執行的 Node（跑測試的 Node 本身就該符合 engines）', () => {
    const result = spawnSync(process.execPath, [join(root, 'scripts', 'check-node-version.mjs')], { encoding: 'utf8' })
    expect(result.status).toBe(0)
  })

  it('看不懂的版本字串：結束碼 2（程式的問題，不讓使用者以為是版本不對）', () => {
    expect(check('not-a-version').code).toBe(2)
  })
})

describe('啟動腳本', () => {
  const bat = read('start.bat')
  const sh = read('start.sh')
  const command = read('start.command')

  /** 依序出現：每個片段都在前一個之後 */
  const inOrder = (text: string, parts: string[]) => {
    let from = 0
    for (const part of parts) {
      const at = text.indexOf(part, from)
      expect(at, `「${part}」要在前一步之後`).toBeGreaterThanOrEqual(0)
      from = at + part.length
    }
  }

  it('start.bat：切到腳本所在資料夾，依序 檢查 node → 版本 → npm ci（只在沒有 node_modules 時）→ 建置 → 啟動', () => {
    inOrder(bat, [
      'cd /d "%~dp0"',
      'where node',
      'node scripts\\check-node-version.mjs',
      'if exist node_modules\\ goto :build',
      'call npm ci --ignore-scripts',
      ':build',
      'call npm run build',
      'node scripts\\start-local.mjs',
    ])
  })

  it('start.bat：每個失敗都走到 pause，視窗不會一閃即逝', () => {
    const failLabel = bat.slice(bat.indexOf(':fail'))
    expect(failLabel).toMatch(/^:fail\r\n(?:.*\r\n)*pause\r\n/)
    for (const target of [':no_node', ':install_failed', ':build_failed']) {
      expect(bat).toContain(`goto ${target}`)
      expect(bat.slice(bat.indexOf(`${target}\r\n`))).toMatch(/goto :fail/)
    }
    expect(bat).toContain('https://nodejs.org')
  })

  it('start.bat 用 UTF-8 代碼頁，中文訊息不會變亂碼', () => {
    expect(bat.indexOf('chcp 65001')).toBeLessThan(bat.indexOf('echo 找不到'))
  })

  it('start.sh：切到腳本所在資料夾，依序 檢查 node → 版本 → npm ci（只在沒有 node_modules 時）→ 建置 → 啟動', () => {
    inOrder(sh, [
      '#!/bin/sh',
      'cd "$(dirname "$0")"',
      'command -v node',
      'https://nodejs.org',
      'node scripts/check-node-version.mjs || exit 1',
      'if [ ! -d node_modules ]; then',
      'npm ci --ignore-scripts',
      'npm run build',
      'exec node scripts/start-local.mjs',
    ])
  })

  it('start.command：切到自己的資料夾、交給 start.sh，失敗時等使用者按 Enter', () => {
    inOrder(command, ['#!/bin/sh', 'cd "$(dirname "$0")"', 'sh ./start.sh', 'read -r'])
  })

  it('換行：.bat 是 CRLF，.sh／.command 是 LF', () => {
    expect(bat.replace(/\r\n/g, '')).not.toMatch(/\n/)
    expect(sh).not.toContain('\r')
    expect(command).not.toContain('\r')
  })

  it('git 裡 start.sh、start.command 是可執行檔，.gitattributes 固定換行', () => {
    const modes = execFileSync('git', ['ls-files', '-s', 'start.sh', 'start.command', 'start.bat'], { cwd: root, encoding: 'utf8' })
    expect(modes).toMatch(/^100755 \S+ 0\tstart\.command$/m)
    expect(modes).toMatch(/^100755 \S+ 0\tstart\.sh$/m)
    expect(modes).toMatch(/^100644 \S+ 0\tstart\.bat$/m)
    const attributes = read('.gitattributes')
    expect(attributes).toMatch(/^\*\.bat\s+text eol=crlf$/m)
    expect(attributes).toMatch(/^\*\.sh\s+text eol=lf$/m)
    expect(attributes).toMatch(/^\*\.command\s+text eol=lf$/m)
  })
})

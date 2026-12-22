/**
 * 啟動腳本（start.bat／start.command／start.sh）的第一關：這台電腦的 Node.js 版本符不符合 package.json 的 engines.node
 *
 * 用法：node scripts/check-node-version.mjs [要檢查的版本]
 *   不給版本就檢查正在執行的 Node（process.versions.node）；給版本是方便測試。
 * 結束碼：0 符合；1 不符合（已印出中英文說明與下載網址）；2 engines 寫法看不懂（程式的問題，不是使用者的）
 *
 * 這支在 npm ci 之前執行，所以不能用任何套件：只支援 engines 會用到的寫法
 * （以 || 分開的多組條件；每組是空白分開的 ^x.y.z、~x.y.z、>=、>、<=、<、=、x.y.z）。
 */
import { readFileSync } from 'node:fs'

const DOWNLOAD_URL = 'https://nodejs.org'

/** "24.15.0"、"v22"、"22.22" → [主, 次, 修訂]，缺的補 0；看不懂回傳 null */
const parseVersion = (text) => {
  const match = /^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?$/.exec(text.trim())
  return match ? [Number(match[1]), Number(match[2] ?? 0), Number(match[3] ?? 0)] : null
}

const compare = (a, b) => {
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1
  }
  return 0
}

/** 單一條件 → 判斷函式；看不懂丟錯 */
const comparator = (token) => {
  const match = /^(\^|~|>=|<=|>|<|=)?(.+)$/.exec(token)
  const target = match && parseVersion(match[2])
  if (!target) throw new Error(`看不懂的版本條件：${token}`)
  const [major, minor] = target
  switch (match[1]) {
    case '^': {
      // ^0.y.z 只允許同一個次版本；其餘只允許同一個主版本
      const upper = major > 0 ? [major + 1, 0, 0] : [0, minor + 1, 0]
      return v => compare(v, target) >= 0 && compare(v, upper) < 0
    }
    case '~':
      return v => compare(v, target) >= 0 && compare(v, [major, minor + 1, 0]) < 0
    case '>=': return v => compare(v, target) >= 0
    case '>': return v => compare(v, target) > 0
    case '<=': return v => compare(v, target) <= 0
    case '<': return v => compare(v, target) < 0
    default: return v => compare(v, target) === 0
  }
}

/** version 是否符合 range（例如 "^22.22.3 || ^24.15.0 || >=26.0.0"）；range 看不懂丟錯 */
export const satisfies = (version, range) => {
  const v = parseVersion(version)
  if (!v) throw new Error(`看不懂的版本：${version}`)
  const groups = range.split('||').map(group => group.trim().split(/\s+/).filter(Boolean).map(comparator))
  if (groups.some(group => group.length === 0)) throw new Error(`看不懂的版本條件：${range}`)
  return groups.some(group => group.every(test => test(v)))
}

const main = () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  const range = pkg.engines?.node
  const version = process.argv[2] ?? process.versions.node
  if (!range) {
    console.error('package.json 沒有 engines.node，無法檢查 Node.js 版本。')
    process.exit(2)
  }
  let ok
  try {
    ok = satisfies(version, range)
  }
  catch (error) {
    console.error(error.message)
    process.exit(2)
  }
  if (ok) return
  console.error([
    '',
    `這個網站需要 Node.js ${range}，這台電腦上的是 ${version}。`,
    `請到 ${DOWNLOAD_URL} 下載標示「LTS」的版本並安裝，裝好後再執行一次這個啟動檔。`,
    '',
    `This site needs Node.js ${range}, but this computer has ${version}.`,
    `Download the version marked "LTS" from ${DOWNLOAD_URL}, install it, then run this launcher again.`,
    '',
  ].join('\n'))
  process.exit(1)
}

main()

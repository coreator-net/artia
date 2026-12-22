/**
 * 建置後檢查：環境變數裡的機密沒有出現在 client 拿得到的檔案（.output/public）
 *
 * 用法：帶著同一組機密環境變數建置後執行 `npm run check:secrets`。
 * 機密要夠長才檢查（太短的值，例如 587，會在無關的地方誤中）。
 * 有找到就列出檔案並以 1 結束。
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const SECRET_ENV = [
  'NUXT_MAIL_SMTP_USER',
  'NUXT_MAIL_SMTP_PASS',
  'NUXT_MAIL_TO',
  'NUXT_MAIL_FROM_EMAIL',
]
const MIN_LENGTH = 6
const root = process.argv[2] ?? '.output/public'

const secrets = SECRET_ENV
  .map(name => ({ name, value: process.env[name] ?? '' }))
  .filter(({ value }) => value.length >= MIN_LENGTH)

if (secrets.length === 0) {
  console.error(`沒有可檢查的機密：${SECRET_ENV.join('、')} 都沒設定或短於 ${MIN_LENGTH} 個字。請帶著建置時用的環境變數執行。`)
  process.exit(2)
}

function* files(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) yield* files(path)
    else yield path
  }
}

const leaks = []
let count = 0
for (const file of files(root)) {
  count++
  const content = readFileSync(file).toString('latin1')
  for (const { name, value } of secrets) {
    if (content.includes(Buffer.from(value, 'utf8').toString('latin1'))) leaks.push(`${file}：含有 ${name} 的值`)
  }
}

if (leaks.length > 0) {
  console.error(`機密外洩到 ${root}：\n${leaks.map(l => `  - ${l}`).join('\n')}`)
  process.exit(1)
}
console.log(`檢查了 ${count} 個檔案，沒有找到 ${secrets.map(s => s.name).join('、')} 的值`)

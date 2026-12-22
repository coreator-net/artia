/**
 * 受保護內容的密碼雜湊：加鹽的 scrypt，以 PHC 字串格式存放
 *
 *   $scrypt$ln=<log2 N>,r=<區塊大小>,p=<平行度>$<鹽，base64 無補位>$<雜湊，base64 無補位>
 *
 * 例：$scrypt$ln=15,r=8,p=1$c2FsdHNhbHRzYWx0c2FsdA$...
 * Arthub 產生 front matter 的 passwordHash 時要用同一個格式（見 README「密碼保護內容」）。
 * 舊的「沒加鹽的 SHA-256 十六進位」不再接受：那種頁面會維持上鎖，建置時會警告。
 */
import { randomBytes, scrypt as scryptCallback, timingSafeEqual, type ScryptOptions } from 'node:crypto'

const scrypt = (password: string, salt: Buffer, keyLength: number, options: ScryptOptions) =>
  new Promise<Buffer>((resolve, reject) => {
    scryptCallback(password, salt, keyLength, options, (error, key) => (error ? reject(error) : resolve(key)))
  })

export interface ScryptHash {
  /** log2(N) */
  ln: number
  r: number
  p: number
  salt: Buffer
  hash: Buffer
}

/** 參數上限：防止一份寫壞的內容讓每次驗證吃光記憶體或 CPU */
const MAX_LN = 20
const MAX_R = 16
const MAX_P = 4

const PHC_PATTERN = /^\$scrypt\$ln=(\d+),r=(\d+),p=(\d+)\$([A-Za-z0-9+/]+)\$([A-Za-z0-9+/]+)$/

/** 解析 PHC 字串；不是本格式、或參數超出範圍時回傳 null */
export function parseScryptHash(value: string): ScryptHash | null {
  const match = PHC_PATTERN.exec(value.trim())
  if (!match) return null
  const [, ln, r, p, salt, hash] = match
  const parsed = {
    ln: Number(ln),
    r: Number(r),
    p: Number(p),
    salt: Buffer.from(salt!, 'base64'),
    hash: Buffer.from(hash!, 'base64'),
  }
  if (parsed.ln < 1 || parsed.ln > MAX_LN || parsed.r < 1 || parsed.r > MAX_R || parsed.p < 1 || parsed.p > MAX_P) return null
  if (parsed.salt.length < 8 || parsed.hash.length < 16) return null
  return parsed
}

const scryptOptions = ({ ln, r, p }: Pick<ScryptHash, 'ln' | 'r' | 'p'>): ScryptOptions => ({
  N: 2 ** ln,
  r,
  p,
  // 預設 maxmem 是 32 MiB，ln=15、r=8 剛好超過；依參數給足
  maxmem: 256 * 2 ** ln * r + 1024 * 1024,
})

const toB64 = (buffer: Buffer) => buffer.toString('base64').replace(/=+$/, '')

/** 產生密碼雜湊（Arthub 端用同樣的演算法；這裡給測試與工具使用） */
export async function hashContentPassword(
  password: string,
  { ln = 15, r = 8, p = 1, salt = randomBytes(16) }: Partial<Pick<ScryptHash, 'ln' | 'r' | 'p' | 'salt'>> = {},
): Promise<string> {
  const hash = await scrypt(password.normalize('NFC'), salt, 32, scryptOptions({ ln, r, p }))
  return `$scrypt$ln=${ln},r=${r},p=${p}$${toB64(salt)}$${toB64(hash)}`
}

/** 以固定時間比較；雜湊格式不對時一律不符（受保護內容維持上鎖） */
export async function verifyContentPassword(password: string, stored: string): Promise<boolean> {
  const parsed = parseScryptHash(stored)
  if (!parsed) return false
  const actual = await scrypt(password.normalize('NFC'), parsed.salt, parsed.hash.length, scryptOptions(parsed))
  return actual.length === parsed.hash.length && timingSafeEqual(actual, parsed.hash)
}

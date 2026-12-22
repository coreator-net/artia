/**
 * 受保護內容的密碼雜湊：ASP.NET Core Identity v3 格式（加鹽的 PBKDF2）
 *
 * Arthub 在作者設定密碼時，就用 Identity 的 PasswordHasher 雜湊並存進資料庫
 * （backend Coreator.ServiceCore/Security/IdentityPasswordHasher.cs），
 * 產生 front matter 時原樣寫進 passwordHash。artia 照同一個格式驗證，兩邊不必另訂格式。
 *
 * base64 解開後的位元組（整數一律 big-endian uint32）：
 *
 *   [0]       0x01                     格式版本 v3
 *   [1..4]    PRF                      0 = HMAC-SHA1、1 = HMAC-SHA256、2 = HMAC-SHA512
 *   [5..8]    迭代次數
 *   [9..12]   鹽的長度
 *   [13..]    鹽，接著是衍生出的子金鑰（剩下的全部）
 *
 * 密碼以 UTF-8 編碼、不做 Unicode 正規化（.NET 端也不做；兩邊必須一致）。
 * v2（0x00，固定 1000 次 PBKDF2-SHA1）、HMAC-SHA1、迭代次數或長度超出範圍的一律不接受：
 * 那種頁面會維持上鎖，建置時會警告。
 */
import { pbkdf2 as pbkdf2Callback, randomBytes, timingSafeEqual } from 'node:crypto'

const pbkdf2 = (password: string, salt: Buffer, iterations: number, keyLength: number, digest: string) =>
  new Promise<Buffer>((resolve, reject) => {
    pbkdf2Callback(Buffer.from(password, 'utf8'), salt, iterations, keyLength, digest, (error, key) =>
      error ? reject(error) : resolve(key),
    )
  })

const FORMAT_V3 = 0x01
const HEADER_LENGTH = 13

/** Identity 的 KeyDerivationPrf 列舉值 → Node 的摘要名稱；SHA1 太弱，不接受 */
const PRF_DIGESTS: Readonly<Record<number, string>> = { 1: 'sha256', 2: 'sha512' }
const DIGEST_PRFS: Readonly<Record<string, number>> = { sha256: 1, sha512: 2 }

/**
 * 迭代次數的範圍：下限擋掉太弱的雜湊，上限防止一份寫壞的內容讓每次驗證吃光 CPU。
 * .NET 8 的預設是 100,000（HMAC-SHA512）。
 */
const MIN_ITERATIONS = 10_000
const MAX_ITERATIONS = 2_000_000
const MIN_SALT_BYTES = 16
const MAX_SALT_BYTES = 64
const MIN_SUBKEY_BYTES = 32
const MAX_SUBKEY_BYTES = 64

export interface IdentityV3Hash {
  digest: string
  iterations: number
  salt: Buffer
  subkey: Buffer
}

const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/

/** 解析 Identity v3 雜湊；不是本格式、或參數超出範圍時回傳 null */
export function parseContentPasswordHash(value: string): IdentityV3Hash | null {
  const text = value.trim()
  if (!BASE64_PATTERN.test(text)) return null
  const bytes = Buffer.from(text, 'base64')
  if (bytes.length < HEADER_LENGTH || bytes[0] !== FORMAT_V3) return null

  const digest = PRF_DIGESTS[bytes.readUInt32BE(1)]
  const iterations = bytes.readUInt32BE(5)
  const saltLength = bytes.readUInt32BE(9)
  if (!digest) return null
  if (iterations < MIN_ITERATIONS || iterations > MAX_ITERATIONS) return null
  if (saltLength < MIN_SALT_BYTES || saltLength > MAX_SALT_BYTES) return null

  const subkeyLength = bytes.length - HEADER_LENGTH - saltLength
  if (subkeyLength < MIN_SUBKEY_BYTES || subkeyLength > MAX_SUBKEY_BYTES) return null

  return {
    digest,
    iterations,
    salt: bytes.subarray(HEADER_LENGTH, HEADER_LENGTH + saltLength),
    subkey: bytes.subarray(HEADER_LENGTH + saltLength),
  }
}

/**
 * 產生 Identity v3 雜湊（正式的雜湊由 Arthub 產生；這裡給測試與測試站的固定資料使用）。
 * 預設值跟 .NET 8 的 PasswordHasher 相同：HMAC-SHA512、100,000 次、16 bytes 鹽、32 bytes 子金鑰。
 */
export async function hashContentPassword(
  password: string,
  { digest = 'sha512', iterations = 100_000, salt = randomBytes(16) }: Partial<Pick<IdentityV3Hash, 'digest' | 'iterations' | 'salt'>> = {},
): Promise<string> {
  const prf = DIGEST_PRFS[digest]
  if (prf === undefined) throw new Error(`不支援的摘要演算法：${digest}`)
  const subkey = await pbkdf2(password, salt, iterations, 32, digest)
  const header = Buffer.alloc(HEADER_LENGTH)
  header[0] = FORMAT_V3
  header.writeUInt32BE(prf, 1)
  header.writeUInt32BE(iterations, 5)
  header.writeUInt32BE(salt.length, 9)
  return Buffer.concat([header, salt, subkey]).toString('base64')
}

/** 以固定時間比較；雜湊格式不對時一律不符（受保護內容維持上鎖） */
export async function verifyContentPassword(password: string, stored: string): Promise<boolean> {
  const parsed = parseContentPasswordHash(stored)
  if (!parsed) return false
  const actual = await pbkdf2(password, parsed.salt, parsed.iterations, parsed.subkey.length, parsed.digest)
  return timingSafeEqual(actual, parsed.subkey)
}

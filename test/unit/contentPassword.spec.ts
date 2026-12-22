/**
 * 受保護內容的密碼雜湊：ASP.NET Core Identity v3 格式（Arthub 寫進 front matter 的就是這個）
 */
import { describe, expect, it } from 'vitest'
import { hashContentPassword, parseContentPasswordHash, verifyContentPassword } from '../../server/utils/contentPassword'

// 測試用較小的工作量（下限）；正式預設 100,000
const FAST = { iterations: 10_000 }

/** 組一份 v3 雜湊的位元組，方便造出各種壞掉的格式 */
function v3({ version = 1, prf = 2, iterations = 10_000, saltLength = 16, salt = 16, subkey = 32 } = {}): string {
  const header = Buffer.alloc(13)
  header[0] = version
  header.writeUInt32BE(prf, 1)
  header.writeUInt32BE(iterations, 5)
  header.writeUInt32BE(saltLength, 9)
  return Buffer.concat([header, Buffer.alloc(salt, 1), Buffer.alloc(subkey, 2)]).toString('base64')
}

describe('verifyContentPassword：跟 Arthub 後端的雜湊對得上', () => {
  // 黃金向量取自 backend Coreator.ServiceCore.Tests/Security/IdentityPasswordHasherTests.cs
  // 的 Verify_AcceptsAStoredClientSecretHash：.NET 的 PasswordHasher 真的產生過的雜湊
  const DOTNET_HASH = 'AQAAAAIAAYagAAAAEJejZkGc8Gt3KFcz3fgxcP1sq8kVRzKwCtUHn1bmGah9OD+hvDZ3o+i6oQ4zczz2Rw=='
  const DOTNET_SECRET = '0123456789ABCDEF0123456789ABCDEF0123456789ABCDEF0123456789ABCDEF'

  it('.NET PasswordHasher 產生的雜湊：原密碼相符', async () => {
    expect(await verifyContentPassword(DOTNET_SECRET, DOTNET_HASH)).toBe(true)
  })

  it('.NET PasswordHasher 產生的雜湊：大小寫不同就不符', async () => {
    expect(await verifyContentPassword(DOTNET_SECRET.toLowerCase(), DOTNET_HASH)).toBe(false)
  })
})

describe('hashContentPassword / verifyContentPassword', () => {
  it('產生 v3 雜湊，正確密碼相符、錯誤密碼不符', async () => {
    const hash = await hashContentPassword('秘密', FAST)
    expect(parseContentPasswordHash(hash)).toMatchObject({ digest: 'sha512', iterations: 10_000 })
    expect(await verifyContentPassword('秘密', hash)).toBe(true)
    expect(await verifyContentPassword('秘', hash)).toBe(false)
  })

  it('預設參數跟 .NET 8 的 PasswordHasher 一樣（HMAC-SHA512、100,000 次、16 bytes 鹽）', async () => {
    const parsed = parseContentPasswordHash(await hashContentPassword('pw'))
    expect(parsed).toMatchObject({ digest: 'sha512', iterations: 100_000 })
    expect(parsed?.salt.length).toBe(16)
    expect(parsed?.subkey.length).toBe(32)
  })

  it('有加鹽：同一個密碼兩次雜湊不同，但都驗得過', async () => {
    const [a, b] = await Promise.all([hashContentPassword('pw', FAST), hashContentPassword('pw', FAST)])
    expect(a).not.toBe(b)
    expect(await verifyContentPassword('pw', a)).toBe(true)
    expect(await verifyContentPassword('pw', b)).toBe(true)
  })

  it('固定鹽與參數時結果固定（測試站的固定資料用的就是這一組）', async () => {
    const hash = await hashContentPassword('fixture-password', { salt: Buffer.from('artia-fixture-salt'), ...FAST })
    expect(hash).toBe('AQAAAAIAACcQAAAAEmFydGlhLWZpeHR1cmUtc2FsdKNaSy7RBui87/hAqYKFLH/Y5XeEe1A9j5jZPxVRG03r')
  })

  it('HMAC-SHA256 的 v3 雜湊也接受', async () => {
    const hash = await hashContentPassword('pw', { digest: 'sha256', ...FAST })
    expect(await verifyContentPassword('pw', hash)).toBe(true)
  })

  it('不做 Unicode 正規化（.NET 端也不做）：組合字與預組字是不同的密碼', async () => {
    const hash = await hashContentPassword('\u00e9', FAST)
    expect(await verifyContentPassword('\u00e9', hash)).toBe(true)
    expect(await verifyContentPassword('e\u0301', hash)).toBe(false)
  })

  it('舊的沒加鹽 SHA-256、scrypt、空字串、亂寫的字串一律不符，不丟例外', async () => {
    const sha256 = '66c76b446bcb3002f4bebe35b74f7f7d4a3245190777e84273f02123a310d995'
    const scrypt = '$scrypt$ln=12,r=8,p=1$YXJ0aWEtZml4dHVyZS1zYWx0$E9ze4ipth/Uspnf8PAL3+us1zPLMG8DNfgZfsCY19UI'
    for (const stored of [sha256, scrypt, '', 'not-a-hash', 'AQ==', '!!!!']) {
      expect(await verifyContentPassword('fixture-password', stored)).toBe(false)
    }
  })
})

describe('parseContentPasswordHash', () => {
  it('格式正確時解析出 PRF、迭代次數、鹽與子金鑰', () => {
    expect(parseContentPasswordHash(v3())).toMatchObject({ digest: 'sha512', iterations: 10_000 })
    expect(parseContentPasswordHash(v3({ prf: 1 }))).toMatchObject({ digest: 'sha256' })
  })

  it('v2 格式（0x00，固定 1000 次 PBKDF2-SHA1）不接受', () => {
    expect(parseContentPasswordHash(v3({ version: 0 }))).toBeNull()
  })

  it('HMAC-SHA1 與未知的 PRF 不接受', () => {
    expect(parseContentPasswordHash(v3({ prf: 0 }))).toBeNull()
    expect(parseContentPasswordHash(v3({ prf: 3 }))).toBeNull()
  })

  it('迭代次數太少（太弱）或太多（一份內容就能讓驗證吃光 CPU）都視為格式不對', () => {
    expect(parseContentPasswordHash(v3({ iterations: 9_999 }))).toBeNull()
    expect(parseContentPasswordHash(v3({ iterations: 2_000_000 }))).not.toBeNull()
    expect(parseContentPasswordHash(v3({ iterations: 2_000_001 }))).toBeNull()
  })

  it('鹽或子金鑰長度不對、標頭宣稱的鹽長度跟實際不合時視為格式不對', () => {
    expect(parseContentPasswordHash(v3({ saltLength: 8, salt: 8 }))).toBeNull()
    expect(parseContentPasswordHash(v3({ subkey: 16 }))).toBeNull()
    expect(parseContentPasswordHash(v3({ subkey: 65 }))).toBeNull()
    // 宣稱 64 bytes 的鹽，實際只帶了 16 + 32：剩給子金鑰的長度是負的
    expect(parseContentPasswordHash(v3({ saltLength: 64 }))).toBeNull()
  })

  it('前後空白不影響；不是 base64 的字元直接不接受', () => {
    expect(parseContentPasswordHash(`  ${v3()}\n`)).not.toBeNull()
    expect(parseContentPasswordHash(`${v3()}$`)).toBeNull()
  })
})

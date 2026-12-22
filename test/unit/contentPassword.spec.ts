/**
 * 受保護內容的密碼雜湊：加鹽的 scrypt（PHC 字串）
 */
import { describe, expect, it } from 'vitest'
import { hashContentPassword, parseScryptHash, verifyContentPassword } from '../../server/utils/contentPassword'

// 測試用較小的工作量；正式預設 ln=15
const FAST = { ln: 10 }

describe('hashContentPassword / verifyContentPassword', () => {
  it('產生 PHC 字串，正確密碼相符、錯誤密碼不符', async () => {
    const hash = await hashContentPassword('秘密', FAST)
    expect(hash).toMatch(/^\$scrypt\$ln=10,r=8,p=1\$[A-Za-z0-9+/]+\$[A-Za-z0-9+/]+$/)
    expect(await verifyContentPassword('秘密', hash)).toBe(true)
    expect(await verifyContentPassword('秘', hash)).toBe(false)
  })

  it('有加鹽：同一個密碼兩次雜湊不同，但都驗得過', async () => {
    const [a, b] = await Promise.all([hashContentPassword('pw', FAST), hashContentPassword('pw', FAST)])
    expect(a).not.toBe(b)
    expect(await verifyContentPassword('pw', a)).toBe(true)
    expect(await verifyContentPassword('pw', b)).toBe(true)
  })

  it('固定鹽與參數時結果固定（Arthub 端可以用同一組向量對照）', async () => {
    const hash = await hashContentPassword('fixture-password', { ln: 12, salt: Buffer.from('artia-fixture-salt') })
    expect(hash).toBe('$scrypt$ln=12,r=8,p=1$YXJ0aWEtZml4dHVyZS1zYWx0$E9ze4ipth/Uspnf8PAL3+us1zPLMG8DNfgZfsCY19UI')
  })

  it('Unicode 正規化：組合字與預組字視為同一個密碼', async () => {
    const hash = await hashContentPassword('\u00e9', FAST)
    expect(await verifyContentPassword('e\u0301', hash)).toBe(true)
  })

  it('舊的沒加鹽 SHA-256、空字串、亂寫的字串一律不符，不丟例外', async () => {
    const sha256 = '66c76b446bcb3002f4bebe35b74f7f7d4a3245190777e84273f02123a310d995'
    for (const stored of [sha256, '', 'not-a-hash', '$scrypt$ln=10,r=8,p=1$$']) {
      expect(await verifyContentPassword('fixture-password', stored)).toBe(false)
    }
  })
})

describe('parseScryptHash', () => {
  it('參數超出上限（避免一份內容讓驗證吃光資源）時視為格式不對', () => {
    // PHC 的 base64 不補 =
    const salt = Buffer.from('0123456789abcdef').toString('base64').replace(/=+$/, '')
    const hash = Buffer.alloc(32).toString('base64').replace(/=+$/, '')
    expect(parseScryptHash(`$scrypt$ln=15,r=8,p=1$${salt}$${hash}`)).not.toBeNull()
    expect(parseScryptHash(`$scrypt$ln=21,r=8,p=1$${salt}$${hash}`)).toBeNull()
    expect(parseScryptHash(`$scrypt$ln=15,r=17,p=1$${salt}$${hash}`)).toBeNull()
    expect(parseScryptHash(`$scrypt$ln=15,r=8,p=5$${salt}$${hash}`)).toBeNull()
    expect(parseScryptHash(`$scrypt$ln=15,r=8,p=1$c2FsdA$${hash}`)).toBeNull()
  })
})

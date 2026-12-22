/**
 * 整合測試：建置 test/fixtures/site（繼承 artia，內容換成測試專用的一本書）後起站，從 HTTP 打進去。
 *
 * 站只建置一次；郵件設定是執行期設定（環境變數），各情境用 startServer 換環境變數重開同一份建置。
 * 測試內容（test/fixtures/site/content/content/測試書）：
 *   - 第一章：公開，內文有兩張圖（中文檔名、alt 與檔名相同；子資料夾裡含空白的檔名）
 *   - 密章：受保護（Identity v3 雜湊，跟 Arthub 寫出的格式相同），密碼 fixture-password；內文有只在這頁用到的圖（密圖.png）
 *   - 草稿：_draft，任何地方都不該看得到
 *   - 舊雜湊：受保護，但雜湊是舊的「沒加鹽的 SHA-256」，必須維持上鎖
 * 祕密標記（SECRET-*）只能出現在解鎖後的回應裡。
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { $fetch, clearServerLogs, fetch, getServerLogs, setTestContext, setup, startServer as startTestServer, useTestContext } from '@nuxt/test-utils/e2e'
import { startFakeSmtp, type FakeSmtp } from './fakeSmtp'

const PUBLIC_PAGE = '/content/測試書/00000000-0000-0000-0000-000000000001'
const PROTECTED_PAGE = '/content/測試書/00000000-0000-0000-0000-000000000002'
const DRAFT_PAGE = '/content/測試書/00000000-0000-0000-0000-000000000003'
const LEGACY_PAGE = '/content/測試書/00000000-0000-0000-0000-000000000004'
const PASSWORD = 'fixture-password'

/** 圖片的正確網址：以 / 分隔、每一段百分比編碼（Windows 建置也一樣） */
const IMAGE_URL = `/${['content', '測試書', '符契師.png'].map(encodeURIComponent).join('/')}`
const PRIVATE_IMAGE_URL = `/${['content', '測試書', '密圖.png'].map(encodeURIComponent).join('/')}`
const NESTED_IMAGE_URL = `/${['content', '測試書', 'images', 'a b.png'].map(encodeURIComponent).join('/')}`

/**
 * 建置時環境裡就有的假機密：機密只能在執行期讀，建置產物（整個 .output，含伺服器端）不能出現這些值。
 * 測試站的程序也會繼承到它們，所以各情境的環境變數一律明確覆蓋。
 */
const BUILD_TIME_SECRETS = {
  NUXT_MAIL_SMTP_USER: 'build-time-user@example.invalid',
  NUXT_MAIL_SMTP_PASS: 'build-time-smtp-password-7f3a9c',
  NUXT_MAIL_TO: 'build-time-owner@example.invalid',
  NUXT_MAIL_FROM_EMAIL: 'build-time-sender@example.invalid',
  NUXT_MAIL_SMTP_HOST: 'build-time-smtp.example.invalid',
}
Object.assign(process.env, BUILD_TIME_SECRETS)

/** 郵件相關環境變數全部明確給值，不受跑測試那台機器（與上面的建置期假機密）影響 */
const NO_MAIL_ENV = {
  NUXT_MAIL_TO: '',
  NUXT_MAIL_SMTP_HOST: '',
  NUXT_MAIL_SMTP_PORT: '587',
  NUXT_MAIL_SMTP_USER: '',
  NUXT_MAIL_SMTP_PASS: '',
  NUXT_MAIL_FROM_EMAIL: '',
}

const api = (path: string) => `/api/content${path.split('/').map(encodeURIComponent).join('/')}`
const page = (path: string) => path.split('/').map(encodeURIComponent).join('/')

/** 像瀏覽器一樣要 HTML（沒有 Accept: text/html 時，Nitro 的錯誤回應是 JSON） */
const fetchPage = (path: string) => fetch(page(path), { headers: { accept: 'text/html' } })

/** 聯絡頁上「目前無法寄信」的提示（i18n 字串本身也會出現在頁面資料裡，所以要看元素） */
const UNAVAILABLE_ALERT = /<div role="alert"[^>]*>\s*目前無法寄信/

/** 以密碼解鎖（密碼放在 POST body） */
async function unlock(path: string, password: string) {
  return fetch(api(path), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ password }),
  })
}

async function postContact(body: unknown) {
  return fetch('/api/contact', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

const validForm = {
  name: 'Visitor',
  email: 'visitor@example.invalid',
  subject: 'Hello',
  message: 'fixture message body',
}

await setup({
  rootDir: fileURLToPath(new URL('../fixtures/site', import.meta.url)),
  port: 3101,
  env: NO_MAIL_ENV,
  setupTimeout: 900_000,
})

// test-utils 只在每個測試前（beforeEach）設定測試環境；各情境的 beforeAll 要重開站，先把它記下來
let testContext: ReturnType<typeof useTestContext>
beforeAll(() => {
  testContext = useTestContext()
})

/** 用另一組環境變數重開同一份建置 */
async function startServer(options: { env: Record<string, string> }) {
  setTestContext(testContext)
  await startTestServer(options)
}

describe('機密只在執行期讀', () => {
  it('建置時環境裡的郵件機密不會寫進建置產物（.output 的任何檔案，含伺服器端）', () => {
    const outputDir = testContext.nuxt!.options.nitro.output!.dir!
    const leaks: string[] = []
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const file = join(dir, entry.name)
        if (entry.isDirectory()) walk(file)
        else {
          const text = readFileSync(file).toString('latin1')
          for (const [name, value] of Object.entries(BUILD_TIME_SECRETS)) {
            if (text.includes(Buffer.from(value, 'utf8').toString('latin1'))) leaks.push(`${file}: ${name}`)
          }
        }
      }
    }
    walk(outputDir)
    expect(leaks).toEqual([])
  })
})

describe('沒設郵件：站照常運作，只有聯絡表單不能用', () => {
  it('首頁、內容頁都能開', async () => {
    expect((await fetch('/')).status).toBe(200)
    expect((await fetchPage(PUBLIC_PAGE)).status).toBe(200)
  })

  it('伺服器啟動時記一筆錯誤，說明聯絡表單因郵件沒設定而停用（不印出機密）', () => {
    const logs = getServerLogs().join('\n')
    expect(logs).toMatch(/\[contact\].*郵件/)
    expect(logs).toContain('NUXT_MAIL_TO')
  })

  it('GET /api/contact 回報不可用', async () => {
    expect(await $fetch('/api/contact')).toEqual({ available: false })
  })

  it('POST /api/contact 回 503 與錯誤碼 contact-unavailable', async () => {
    const response = await postContact(validForm)
    expect(response.status).toBe(503)
    expect((await response.json()).data).toEqual({ code: 'contact-unavailable' })
  })

  it('聯絡頁告訴使用者目前無法寄信，表單停用', async () => {
    const response = await fetchPage('/contact')
    expect(response.status).toBe(200)
    const html = await response.text()
    expect(html).toMatch(UNAVAILABLE_ALERT)
    expect(html).toMatch(/<button[^>]*type="submit"[^>]*disabled/)
  })

  it('nuxt-mail 那種公開的 /mail/send 不存在（不能繞過表單驗證直接寄信）', async () => {
    const response = await fetch('/mail/send', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ subject: 'x', text: 'x' }),
    })
    expect(response.status).toBeGreaterThanOrEqual(400)
  })
})

describe('內容 API', () => {
  it('公開頁回完整內容，不帶任何密碼相關欄位', async () => {
    const content = await $fetch<Record<string, unknown>>(api(PUBLIC_PAGE))
    expect(content.title).toBe('第一章')
    expect(JSON.stringify(content.body)).toContain('公開內文的第一段')
    expect(content).not.toHaveProperty('passwordHash')
  })

  it('受保護內容沒給密碼：只回白名單欄位（沒有摘要、內文）', async () => {
    const content = await $fetch<Record<string, unknown>>(api(PROTECTED_PAGE))
    expect(content).toEqual({
      path: PROTECTED_PAGE,
      title: '密章',
      type: 'page',
      bookCode: 'fixturebook',
      dir: '/content/測試書',
      sortAnchor: '0002',
      passwordHint: 'fixture',
      body: null,
      _protected: true,
      _passwordRequired: true,
    })
  })

  it('密碼放在查詢字串不算數（GET 一律回上鎖的摘要）', async () => {
    const content = await $fetch<Record<string, unknown>>(api(PROTECTED_PAGE), { query: { password: PASSWORD } })
    expect(content).toMatchObject({ body: null, _passwordRequired: true })
  })

  it('受保護內容 POST 正確密碼：回完整內容，受保護的圖片以內嵌資料提供', async () => {
    const content = await unlock(PROTECTED_PAGE, PASSWORD)
    expect(content.status).toBe(200)
    const body = await content.json()
    expect(body).toMatchObject({
      title: '密章',
      description: '密章摘要 SECRET-DESC',
      hashTags: ['SECRET-TAG'],
      historyRecords: [expect.objectContaining({ commit: 'SECRET-HISTORY 加入伏筆' })],
      _protected: true,
      _authenticated: true,
    })
    const json = JSON.stringify(body.body)
    expect(json).toContain('SECRET-BODY')
    expect(json).toContain('data:image/png;base64,')
    // 公開頁也用到的圖片維持公開網址
    expect(json).toContain(IMAGE_URL)
    expect(body.body.toc.links).toEqual([expect.objectContaining({ text: '密章標題' })])
    expect(body).not.toHaveProperty('passwordHash')
  })

  it('受保護內容密碼錯：401，不回內文', async () => {
    const response = await unlock(PROTECTED_PAGE, 'wrong')
    expect(response.status).toBe(401)
    expect(await response.text()).not.toContain('SECRET')
  })

  it('舊格式（沒加鹽的 SHA-256）的雜湊不被接受：用原密碼也解不開', async () => {
    expect((await unlock(LEGACY_PAGE, PASSWORD)).status).toBe(401)
  })

  it('公開頁 POST 也回完整內容（不需要密碼）', async () => {
    const response = await unlock(PUBLIC_PAGE, '')
    expect(response.status).toBe(200)
    expect(JSON.stringify(await response.json())).toContain('公開內文的第一段')
  })

  it('不存在的內容、草稿都是 404', async () => {
    expect((await fetch(api('/content/does-not-exist'))).status).toBe(404)
    expect((await fetch(api(DRAFT_PAGE))).status).toBe(404)
    expect((await unlock(DRAFT_PAGE, PASSWORD)).status).toBe(404)
  })

  it('畸形的百分比編碼回 400，不是 500', async () => {
    expect((await fetch('/api/content/content/%E0%A4%A')).status).toBe(400)
  })
})

describe('受保護內容不會從任何公開的地方外流', () => {
  const SECRETS = ['SECRET-BODY', 'SECRET-DESC', 'SECRET-HISTORY', 'SECRET-TAG', 'SECRET-DRAFT', 'SECRET-LEGACY', 'AQAAAAIAACcQAAAAEmFydGlhLWZpeHR1cmUtc2FsdKNaSy7RBui87/hAqYKFLH/Y5XeEe1A9j5jZPxVRG03r', '66c76b446bcb3002f4bebe35b74f7f7d4a3245190777e84273f02123a310d995']

  const expectNoSecrets = (text: string) => {
    for (const secret of SECRETS) expect(text, secret).not.toContain(secret)
  }

  it('Nuxt Content 的 SQL dump（解壓後）', async () => {
    const response = await fetch('/__nuxt_content/content/sql_dump.txt')
    expect(response.status).toBe(200)
    const raw = await response.text()
    const dump = gunzipSync(Buffer.from(raw, 'base64')).toString('utf8')
    expect(dump).toContain('公開內文的第一段')
    expectNoSecrets(dump)
  })

  // 查詢端點對公開資料照常回應（證明查詢真的有執行），但任何欄位組合都拿不到祕密
  it.each([
    ['SELECT * FROM _content_content ORDER BY stem ASC', '第一章'],
    ['SELECT "body" FROM _content_content ORDER BY stem ASC', '公開內文的第一段'],
    ['SELECT "title", "description", "meta", "seo" FROM _content_content ORDER BY stem ASC', '第一章'],
  ])('Nuxt Content 的查詢端點：%s', async (sql, publicMarker) => {
    const response = await fetch('/__nuxt_content/content/query', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ sql }),
    })
    const text = await response.text()
    expect(response.status, text.slice(0, 300)).toBe(200)
    expect(text).toContain(publicMarker)
    expectNoSecrets(text)
  })

  it.each(['/', PROTECTED_PAGE, LEGACY_PAGE, `/en${PROTECTED_PAGE}`, PUBLIC_PAGE])('%s 的 SSR HTML（含 __NUXT__ 資料）', async (path) => {
    const response = await fetchPage(path)
    expect(response.status).toBe(200)
    expectNoSecrets(await response.text())
  })

  it('只有受保護頁用到的圖片不公開', async () => {
    expect((await fetch(PRIVATE_IMAGE_URL)).status).toBe(404)
  })
})

describe('首頁的摘要不會被當成 HTML', () => {
  it('第一章摘要裡的 <img onerror> 不會變成元素，簡單格式照常', async () => {
    const html = await (await fetchPage('/')).text()
    expect(html).toContain('<strong>粗體</strong>')
    expect(html).not.toMatch(/<img[^>]*onerror/i)
  })
})

describe('非正規網址轉到正規網址', () => {
  it.each([
    ['/somewhere/else/00000000-0000-0000-0000-000000000001', PUBLIC_PAGE],
    ['/zh-TW/content/00000000-0000-0000-0000-000000000001', PUBLIC_PAGE],
    ['/en/foo/00000000-0000-0000-0000-000000000001', `/en${PUBLIC_PAGE}`],
  ])('%s → 301 %s', async (from, to) => {
    const response = await fetch(page(from), { headers: { accept: 'text/html' }, redirect: 'manual' })
    expect(response.status).toBe(301)
    expect(decodeURI(new URL(response.headers.get('location')!, 'http://x').pathname)).toBe(to)
  })
})

describe('頁面：不存在的內容回真正的 404', () => {
  it.each([
    '/content/does-not-exist',
    '/zh-TW/content/nope',
    '/en/content/nope',
    DRAFT_PAGE,
  ])('%s → 404 與 404 頁', async (path) => {
    const response = await fetchPage(path)
    expect(response.status).toBe(404)
    const html = await response.text()
    expect(html).toContain('data-testid="error-page"')
    expect(html).not.toContain('Loading or not found')
  })

  it('非預設語系（/en）的內容頁：200、英文 lang、內文照常', async () => {
    const response = await fetchPage(`/en${PUBLIC_PAGE}`)
    expect(response.status).toBe(200)
    const html = await response.text()
    expect(html).toMatch(/<html[^>]*lang="en-US"/)
    expect(html).toContain('公開內文的第一段')
  })

  it('受保護頁沒給密碼仍是 200（顯示輸入密碼），內文不出現在 HTML', async () => {
    const response = await fetchPage(PROTECTED_PAGE)
    expect(response.status).toBe(200)
    expect(await response.text()).not.toContain('秘密內文')
  })
})

describe('內文圖片', () => {
  it.each([PUBLIC_PAGE, `/en${PUBLIC_PAGE}`])('%s：src 是正確的絕對網址（只有 /，沒有反斜線），alt 保留原文', async (path) => {
    const html = await (await fetchPage(path)).text()
    const images = [...html.matchAll(/<img\b[^>]*>/g)].map(match => match[0])
    expect(images.length).toBeGreaterThanOrEqual(2)
    for (const img of images) expect(img).not.toContain('\\')

    expect(images).toContainEqual(expect.stringContaining(`src="${IMAGE_URL}"`))
    expect(images.find(img => img.includes(`src="${IMAGE_URL}"`))).toContain('alt="符契師.png"')
    expect(images.find(img => img.includes(`src="${NESTED_IMAGE_URL}"`))).toContain('alt="封面圖"')
  })

  it.each([IMAGE_URL, NESTED_IMAGE_URL])('%s 取得到圖片', async (url) => {
    const response = await fetch(url)
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('image/png')
  })

  it('內容原始檔（Markdown）不會被當成靜態檔公開（受保護內文不能從這裡外洩）', async () => {
    const response = await fetchPage('/content/測試書/2. 密章.md')
    expect(response.status).toBe(404)
    expect(await response.text()).not.toContain('秘密內文')
  })
})

describe('聯絡表單：郵件設定好', () => {
  let smtp: FakeSmtp

  beforeAll(async () => {
    smtp = await startFakeSmtp()
    await startServer({
      env: {
        ...NO_MAIL_ENV,
        NUXT_MAIL_TO: 'owner@example.invalid',
        NUXT_MAIL_SMTP_HOST: '127.0.0.1',
        NUXT_MAIL_SMTP_PORT: String(smtp.port),
        NUXT_MAIL_SMTP_USER: 'sender@example.invalid',
        NUXT_MAIL_SMTP_PASS: 'not-a-real-password',
        NUXT_MAIL_FROM_EMAIL: 'sender@example.invalid',
      },
    })
  })

  afterAll(async () => {
    await smtp?.close()
  })

  it('啟動時不記郵件錯誤；GET /api/contact 回報可用', async () => {
    expect(getServerLogs().join('\n')).not.toMatch(/\[contact\]/)
    expect(await $fetch('/api/contact')).toEqual({ available: true })
  })

  it('聯絡頁不顯示「目前無法寄信」', async () => {
    expect(await (await fetchPage('/contact')).text()).not.toMatch(UNAVAILABLE_ALERT)
  })

  it('欄位不合法：400、錯誤碼 invalid-form，逐欄列出原因，不寄信', async () => {
    const response = await postContact({ name: ' ', email: 'not-an-email', subject: 'Hi' })
    expect(response.status).toBe(400)
    expect((await response.json()).data).toEqual({
      code: 'invalid-form',
      fields: { name: 'required', email: 'invalid', message: 'required' },
    })
    expect(smtp.received).toHaveLength(0)
  })

  it('正常寄送：寄給設定的收件人，回覆地址是訪客，主旨加前綴', async () => {
    clearServerLogs()
    const response = await postContact(validForm)
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ success: true })

    expect(smtp.received).toHaveLength(1)
    const [mail] = smtp.received
    expect(mail!.to).toEqual(['owner@example.invalid'])
    expect(mail!.from).toBe('sender@example.invalid')
    expect(mail!.data).toMatch(/^Reply-To: visitor@example\.invalid/m)
    expect(mail!.data).toMatch(/^Subject: \[Artia Test\] Hello/m)
    expect(mail!.data).toContain('fixture message body')
  })

  it('訪客不能指定收件人（to/cc/bcc 一律忽略）', async () => {
    smtp.received.length = 0
    await postContact({ ...validForm, to: 'attacker@example.invalid', cc: 'x@example.invalid', bcc: 'y@example.invalid' })
    expect(smtp.received).toHaveLength(1)
    expect(smtp.received[0]!.to).toEqual(['owner@example.invalid'])
  })

  it('誘捕欄位有值（機器人）：回已寄出，但實際不寄', async () => {
    smtp.received.length = 0
    const response = await postContact({ ...validForm, website: 'http://spam.invalid' })
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ success: true })
    expect(smtp.received).toHaveLength(0)
  })

  it('SMTP 失敗：502、錯誤碼 send-failed，伺服器記錯誤', async () => {
    await smtp.close()
    clearServerLogs()
    const response = await postContact(validForm)
    expect(response.status).toBe(502)
    expect((await response.json()).data).toEqual({ code: 'send-failed' })
    expect(getServerLogs().join('\n')).toMatch(/\[contact\]/)
  })
})

describe('聯絡表單：頻率限制', () => {
  beforeAll(async () => {
    await startServer({ env: NO_MAIL_ENV })
  })

  it('同一個來源 10 分鐘內第 6 次起回 429、錯誤碼 rate-limited，帶 Retry-After', async () => {
    for (let i = 0; i < 5; i++) {
      expect((await postContact(validForm)).status).toBe(503)
    }
    const response = await postContact(validForm)
    expect(response.status).toBe(429)
    expect((await response.json()).data).toEqual({ code: 'rate-limited' })
    expect(Number(response.headers.get('retry-after'))).toBeGreaterThan(0)
  })
})

describe('受保護內容：密碼嘗試的頻率限制', () => {
  beforeAll(async () => {
    await startServer({ env: NO_MAIL_ENV })
  })

  it('同一個來源對同一頁 10 分鐘內第 11 次起回 429；別頁不受影響', async () => {
    for (let i = 0; i < 10; i++) {
      expect((await unlock(PROTECTED_PAGE, 'wrong')).status).toBe(401)
    }
    const response = await unlock(PROTECTED_PAGE, PASSWORD)
    expect(response.status).toBe(429)
    expect(Number(response.headers.get('retry-after'))).toBeGreaterThan(0)
    expect((await unlock(LEGACY_PAGE, 'wrong')).status).toBe(401)
  })
})

/**
 * 聯絡表單的寄信：郵件設定 → 能不能寄 → 組信 → 寄出
 *
 * 聯絡表單是選用功能：郵件沒設好時站照常運作，只有表單不能用。
 * 「能不能寄」只在 resolveContactMail 判斷一次，啟動檢查（server/plugins/contactMail.ts）
 * 與表單 API（server/api/contact.*.ts）都從這裡拿結果，不各自判斷。
 * 開關、寄件者名稱、主旨前綴是公開設定（site.config.json → appConfig）；
 * 收件人、寄件地址、SMTP 是機密，每次請求當下從 runtimeConfig 讀（執行期環境變數），不在建置期寫死。
 */
import { createTransport, type SendMailOptions, type Transporter } from 'nodemailer'
import type { ContactFormData } from '#shared/types/contact'
import type { SiteConfig } from '#shared/types/siteConfig'

/** runtimeConfig 裡的寄信設定（見 nuxt.config.ts；執行期由 NUXT_MAIL_* 環境變數帶入） */
export interface ContactMailRuntimeConfig {
  mailTo: string
  mailFromEmail: string
  mailSmtpHost: string
  mailSmtpPort: number
  mailSmtpUser: string
  mailSmtpPass: string
}

export interface ContactMailConfig {
  /** 公開設定：site.config.json 的 contact（開關、寄件者名稱、主旨前綴） */
  contact: SiteConfig['contact']
  /** 機密與執行環境：環境變數 */
  runtime: ContactMailRuntimeConfig
}

/** 設好、可以寄信的郵件設定 */
export interface ContactMailSettings {
  to: string
  from: { name: string; address: string }
  subjectPrefix: string
  smtp: {
    host: string
    port: number
    /** 465 是 SMTPS（連線一開始就加密）；其他埠由伺服器決定要不要 STARTTLS */
    secure: boolean
    auth?: { user: string; pass: string }
  }
}

export type ContactMailState =
  | { available: true; settings: ContactMailSettings }
  /** 站方關閉表單：這是選擇，不是錯誤 */
  | { available: false; reason: 'disabled' }
  /** 表單開著但郵件沒設好：problems 是缺少或不正確的環境變數名稱（不含值，可以寫進紀錄） */
  | { available: false; reason: 'mail-not-configured'; problems: string[] }

/** runtimeConfig 鍵 → 覆蓋它的環境變數（Nuxt 的命名慣例：NUXT_ + 蛇形大寫） */
const envName = (key: keyof ContactMailRuntimeConfig): string =>
  `NUXT_${key.replace(/[A-Z]/g, letter => `_${letter}`).toUpperCase()}`

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '')

export function resolveContactMail({ contact, runtime: config }: ContactMailConfig): ContactMailState {
  if (contact.enabled !== true) {
    return { available: false, reason: 'disabled' }
  }

  const to = text(config.mailTo)
  const host = text(config.mailSmtpHost)
  const port = Number(config.mailSmtpPort)
  const user = text(config.mailSmtpUser)
  const pass = typeof config.mailSmtpPass === 'string' ? config.mailSmtpPass : ''
  // 寄件地址沒另外設定時用 SMTP 帳號（多數郵件服務只允許以登入帳號寄信）
  const fromAddress = text(config.mailFromEmail) || user

  const problems: string[] = []
  if (!to) problems.push(envName('mailTo'))
  if (!host) problems.push(envName('mailSmtpHost'))
  if (!Number.isInteger(port) || port < 1 || port > 65535) problems.push(envName('mailSmtpPort'))
  if (!fromAddress) problems.push(envName('mailFromEmail'))
  // 帳號與密碼要嘛都給（需要登入的 SMTP），要嘛都不給（不需登入的內部轉信）
  if (user && !pass) problems.push(envName('mailSmtpPass'))
  if (!user && pass) problems.push(envName('mailSmtpUser'))

  if (problems.length > 0) {
    return { available: false, reason: 'mail-not-configured', problems }
  }

  return {
    available: true,
    settings: {
      to,
      from: { name: text(contact.fromName) || 'Contact Form', address: fromAddress },
      subjectPrefix: text(contact.subjectPrefix) || '[Contact]',
      smtp: {
        host,
        port,
        secure: port === 465,
        ...(user ? { auth: { user, pass } } : {}),
      },
    },
  }
}

/**
 * 組出要寄的信。只有固定欄位：收件人與寄件人只來自站方設定，訪客的 Email 只當回覆地址；
 * 訪客送來的 body 絕不展開進來（否則可改 envelope、夾帶 attachments 讀伺服器檔案）。
 */
export function buildContactMail(form: ContactFormData, settings: ContactMailSettings): SendMailOptions {
  const body = `
新的聯絡表單訊息

寄件者資訊：
- 姓名：${form.name}
- 電子郵件：${form.email}

主旨：${form.subject}

訊息內容：
${form.message}

---
此郵件由 Artia 聯絡表單自動發送
  `.trim()

  return {
    from: settings.from,
    to: settings.to,
    replyTo: form.email,
    subject: `${settings.subjectPrefix} ${form.subject}`,
    text: body,
  }
}

export type ContactSendResult = { sent: true } | { sent: false; error: unknown }

/** transport 在第一次寄信時才建立；SMTP 設定變了（執行期換環境變數重開）就換一個 */
let cachedTransport: { key: string; transport: Transporter } | undefined

function transportFor(smtp: ContactMailSettings['smtp']): Transporter {
  const key = JSON.stringify(smtp)
  if (cachedTransport?.key !== key) {
    cachedTransport?.transport.close()
    cachedTransport = { key, transport: createTransport(smtp) }
  }
  return cachedTransport.transport
}

/** 透過設定的 SMTP 寄出；失敗不丟例外，回傳原因讓呼叫端決定怎麼回應 */
export async function sendContactMail(form: ContactFormData, settings: ContactMailSettings): Promise<ContactSendResult> {
  try {
    await transportFor(settings.smtp).sendMail(buildContactMail(form, settings))
    return { sent: true }
  } catch (error) {
    return { sent: false, error }
  }
}

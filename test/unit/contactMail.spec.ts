/**
 * 聯絡表單的郵件設定判斷與組信（server/utils/contactMail.ts）
 *
 * 釘住的行為：郵件沒設好時不是錯誤崩潰，而是「不可用」並說出缺哪些設定（只有名稱、沒有值）；
 * 收件人與寄件人只來自站方設定。
 */
import { describe, expect, it } from 'vitest'
import {
  buildContactMail,
  resolveContactMail,
  type ContactMailConfig,
  type ContactMailRuntimeConfig,
} from '../../server/utils/contactMail'

const contact: ContactMailConfig['contact'] = { enabled: true, fromName: 'Artia', subjectPrefix: '[Artia]' }

const runtime: ContactMailRuntimeConfig = {
  mailTo: 'owner@example.invalid',
  mailSmtpHost: 'smtp.example.invalid',
  mailSmtpPort: 587,
  mailSmtpUser: 'sender@example.invalid',
  mailSmtpPass: 'not-a-real-password',
  mailFromEmail: 'noreply@example.invalid',
}

/** 以完整設定為底，覆蓋部分執行期設定 */
const withRuntime = (overrides: Partial<ContactMailRuntimeConfig>): ContactMailConfig =>
  ({ contact, runtime: { ...runtime, ...overrides } })

const configured = withRuntime({})

const form = { name: '王小明', email: 'ming@example.invalid', subject: '合作', message: '你好' }

describe('resolveContactMail', () => {
  it('全部設好：可用，整理出寄信設定', () => {
    expect(resolveContactMail(configured)).toEqual({
      available: true,
      settings: {
        to: 'owner@example.invalid',
        from: { name: 'Artia', address: 'noreply@example.invalid' },
        subjectPrefix: '[Artia]',
        smtp: {
          host: 'smtp.example.invalid',
          port: 587,
          secure: false,
          auth: { user: 'sender@example.invalid', pass: 'not-a-real-password' },
        },
      },
    })
  })

  it('站方關閉表單（site.config.json 的 contact.enabled）：不可用，原因是 disabled（不檢查郵件設定）', () => {
    expect(resolveContactMail({ contact: { ...contact, enabled: false }, runtime: { ...runtime, mailTo: '' } }))
      .toEqual({ available: false, reason: 'disabled' })
  })

  it('開關只認布林 true；字串 "true" 不算（舊版用字串比對，被轉成布林後永遠是關的）', () => {
    expect(resolveContactMail({ contact: { ...contact, enabled: 'true' as unknown as boolean }, runtime }).available).toBe(false)
  })

  it('什麼都沒設：不可用，列出缺的環境變數名稱', () => {
    const state = resolveContactMail(withRuntime({
      mailTo: '',
      mailSmtpHost: '',
      mailSmtpUser: '',
      mailSmtpPass: '',
      mailFromEmail: '',
    }))
    expect(state).toEqual({
      available: false,
      reason: 'mail-not-configured',
      problems: ['NUXT_MAIL_TO', 'NUXT_MAIL_SMTP_HOST', 'NUXT_MAIL_FROM_EMAIL'],
    })
  })

  it('缺的設定只列名稱，不帶出任何值（密碼不會進紀錄）', () => {
    const state = resolveContactMail(withRuntime({ mailTo: '' }))
    expect(JSON.stringify(state)).not.toContain('not-a-real-password')
  })

  it('埠不是 1～65535 的整數就算設定錯誤', () => {
    for (const port of [0, 70000, 1.5, Number.NaN, '' as unknown as number]) {
      expect(resolveContactMail(withRuntime({ mailSmtpPort: port })))
        .toMatchObject({ available: false, problems: ['NUXT_MAIL_SMTP_PORT'] })
    }
  })

  it('帳號與密碼要成對；都不給是不需登入的 SMTP', () => {
    expect(resolveContactMail(withRuntime({ mailSmtpPass: '' }))).toMatchObject({ problems: ['NUXT_MAIL_SMTP_PASS'] })
    expect(resolveContactMail(withRuntime({ mailSmtpUser: '' }))).toMatchObject({ problems: ['NUXT_MAIL_SMTP_USER'] })
    const state = resolveContactMail(withRuntime({ mailSmtpUser: '', mailSmtpPass: '' }))
    expect(state.available && state.settings.smtp).toEqual({ host: 'smtp.example.invalid', port: 587, secure: false })
  })

  it('沒設寄件地址時用 SMTP 帳號；名稱與主旨前綴有預設值', () => {
    const state = resolveContactMail({ contact: { ...contact, fromName: '', subjectPrefix: '' }, runtime: { ...runtime, mailFromEmail: '' } })
    expect(state.available && state.settings).toMatchObject({
      from: { name: 'Contact Form', address: 'sender@example.invalid' },
      subjectPrefix: '[Contact]',
    })
  })

  it('465 用 SMTPS', () => {
    const state = resolveContactMail(withRuntime({ mailSmtpPort: 465 }))
    expect(state.available && state.settings.smtp.secure).toBe(true)
  })
})

describe('buildContactMail', () => {
  const state = resolveContactMail(configured)
  if (!state.available) throw new Error('測試設定應該是可用的')

  it('只有固定欄位：收件人與寄件人來自設定，訪客 Email 只當回覆地址', () => {
    const mail = buildContactMail(form, state.settings)
    expect(Object.keys(mail).sort()).toEqual(['from', 'replyTo', 'subject', 'text', 'to'])
    expect(mail).toMatchObject({
      from: { name: 'Artia', address: 'noreply@example.invalid' },
      to: 'owner@example.invalid',
      replyTo: 'ming@example.invalid',
      subject: '[Artia] 合作',
    })
    expect(mail.text).toContain('姓名：王小明')
    expect(mail.text).toContain('電子郵件：ming@example.invalid')
    expect(mail.text).toContain('你好')
  })
})

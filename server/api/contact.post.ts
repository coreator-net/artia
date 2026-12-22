/**
 * 聯絡表單 API 端點
 * 驗證後交給 nuxt-mail 提供的 /mail/send 寄出（收件者由 nuxt-mail 設定固定）
 */
import { defineHandler, readBody, useAppConfig, useRuntimeConfig } from 'nuxt/server'
import type { SiteConfig } from '#shared/types/siteConfig'

export default defineHandler(async (event) => {
  // 開關、寄件者名稱、主旨前綴是公開設定（site.config.json）；寄件信箱是機密（環境變數）
  // （明確標型別：contact.vue 的 $fetch 會讓 app 端的 tsconfig 也檢查這支，而 app 端看不到伺服器端 appConfig 的生成型別）
  const { contact } = useAppConfig(event).site as SiteConfig
  const { mailFromEmail } = useRuntimeConfig()

  if (!contact.enabled) {
    return { success: false, error: 'Contact form is not enabled' }
  }

  const body = await readBody<ContactFormData>(event)
  const validationError = validateContactForm(body)
  if (validationError) {
    return { success: false, error: validationError }
  }

  try {
    await $fetch('/mail/send', {
      method: 'POST',
      body: buildContactMail(body, {
        subjectPrefix: contact.subjectPrefix,
        fromName: contact.fromName,
        fromEmail: mailFromEmail,
      }),
    })
    return { success: true, message: 'Message sent successfully' }
  } catch (error) {
    console.error('Failed to send email:', error)
    return { success: false, error: 'Failed to send message' }
  }
})

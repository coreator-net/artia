/**
 * 聯絡表單 API 端點
 * 驗證後交給 nuxt-mail 提供的 /mail/send 寄出（收件者由 nuxt-mail 設定固定）
 */
import { defineHandler, readBody, useRuntimeConfig } from 'nuxt/server'

export default defineHandler(async (event) => {
  const config = useRuntimeConfig()

  if (config.contactEnabled !== 'true') {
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
        subjectPrefix: config.mailSubjectPrefix,
        fromName: config.mailFromName,
        fromEmail: config.mailFromEmail,
      }),
    })
    return { success: true, message: 'Message sent successfully' }
  } catch (error) {
    console.error('Failed to send email:', error)
    return { success: false, error: 'Failed to send message' }
  }
})

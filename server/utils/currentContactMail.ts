/**
 * 目前的聯絡表單狀態：讀當下的 appConfig（site.config.json）與 runtimeConfig（環境變數），交給 resolveContactMail 判斷。
 * 表單 API 與啟動檢查都從這裡拿，不各自讀設定。
 */
import { useAppConfig, useRuntimeConfig } from 'nuxt/server'
import type { SiteConfig } from '#shared/types/siteConfig'

export function currentContactMail(): ContactMailState {
  // 明確標型別：contact.vue 的 $fetch 會讓 app 端的 tsconfig 也檢查到這裡，而 app 端看不到伺服器端 appConfig 的生成型別
  const site = useAppConfig().site as SiteConfig
  const { mailTo, mailFromEmail, mailSmtpHost, mailSmtpPort, mailSmtpUser, mailSmtpPass } = useRuntimeConfig()
  return resolveContactMail({
    contact: site.contact,
    runtime: { mailTo, mailFromEmail, mailSmtpHost, mailSmtpPort, mailSmtpUser, mailSmtpPass },
  })
}

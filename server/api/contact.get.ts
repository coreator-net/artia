/**
 * 聯絡表單現在能不能寄信（聯絡頁據此停用表單、告訴使用者「目前無法寄信」）
 * 不透露原因（關閉或設定缺漏）：那是站方的事，原因寫在伺服器紀錄。
 */
import { defineHandler } from 'nuxt/server'
import type { ContactStatusResponse } from '#shared/types/contact'

export default defineHandler((): ContactStatusResponse => {
  return { available: currentContactMail().available }
})

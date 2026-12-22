/**
 * 啟動時檢查聯絡表單的郵件設定：表單開著但郵件沒設好時記一筆錯誤（只列環境變數名稱，不印值）。
 * 不會讓伺服器起不來：站照常運作，只有聯絡表單不能用。
 */
export default defineNitroPlugin(() => {
  const mail = currentContactMail()
  if (!mail.available && mail.reason === 'mail-not-configured') {
    console.error(`[contact] 郵件沒有設定好，聯絡表單暫停使用。缺少或不正確的設定：${mail.problems.join('、')}`)
  }
})

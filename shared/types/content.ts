/**
 * 內容頁 API（/api/content/**）的回應型別，前後端共用
 */
import type { ContentCollectionItem } from '@nuxt/content'

/** 對外回應時拿掉的欄位：密碼雜湊不應離開伺服器 */
export type PublicContentItem = Omit<ContentCollectionItem, 'passwordHash'>

export type ContentPageResponse = Omit<PublicContentItem, 'body'> & {
  /** 受保護且尚未解鎖時為 null */
  body: ContentCollectionItem['body'] | null
  /** 此頁設有密碼 */
  _protected?: boolean
  /** 尚未提供密碼：body 為 null，只回傳標題等摘要 */
  _passwordRequired?: boolean
  /** 已用正確密碼解鎖 */
  _authenticated?: boolean
}

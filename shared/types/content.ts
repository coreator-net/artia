/**
 * 內容頁 API（/api/content/**）的回應型別，前後端共用
 *
 * - GET  → 公開頁的完整內容；受保護頁只回上鎖的摘要（LockedContentSummary）
 * - POST { password } → 受保護頁密碼正確時回完整內容（_authenticated）；公開頁照常回完整內容
 */
import type { ContentCollectionItem } from '@nuxt/content'

/** 公開或已解鎖的內容 */
export type OpenContentPage = ContentCollectionItem & {
  /** 此頁設有密碼（已解鎖時為 true） */
  _protected?: boolean
  /** 已用正確密碼解鎖 */
  _authenticated?: boolean
  _passwordRequired?: undefined
}

/** 上鎖頁對外的欄位白名單：沒有摘要、內文、目錄、歷史紀錄 */
export type LockedContentSummary = Pick<
  ContentCollectionItem,
  'path' | 'title' | 'type' | 'bookCode' | 'dir' | 'sortAnchor' | 'passwordHint'
> & {
  body: null
  _protected: true
  /** 需要密碼：以 POST 送出密碼換取完整內容 */
  _passwordRequired: true
}

export type ContentPageResponse = OpenContentPage | LockedContentSummary

/** 解鎖請求的 body */
export interface UnlockContentRequest {
  password: string
}

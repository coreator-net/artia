/**
 * 受保護內容在伺服器上的存放位置（Nitro server asset，只打包進伺服器、不會公開）
 *
 * 由 modules/artia-content 在建置期寫入，內容 API（server/api/content）驗過密碼後讀取。
 * 內容：Nuxt Content 的 stem → { passwordHash, body }（見 modules/artia-content/library.ts）。
 */
export const PROTECTED_CONTENT_STORE = {
  /** nitro serverAssets 的 baseName；以 useStorage(`assets:${baseName}`) 讀取 */
  baseName: 'artia-content',
  key: 'protected.json',
} as const

export interface ProtectedContentRecord {
  passwordHash: string
  /** 完整內文（hast，含 toc） */
  body: unknown
  /** 內容資料庫裡封存掉、解鎖後才給的欄位（取自 front matter） */
  details: {
    description?: string
    historyRecords?: { name: string; recordTime: string; commit: string }[]
    hashTags?: string[]
  }
}

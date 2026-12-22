/**
 * Nuxt Content v3 集合定義
 *
 * 內容由 Arthub 產生，放在 content/ 底下（例如 content/content/<書名>/<章節>.md），
 * 同資料夾內的圖片由 nuxt-content-assets 收集並以相同路徑對外提供。
 *
 * Arthub 寫出的 front matter 仍是 Content v2 的 `_path`、`_dir`、`_draft`… 欄位，
 * 由 modules/artia-content 在解析後轉成下面 schema 裡的正式欄位（path、dir、draft…）。
 */
import { defineCollection, defineContentConfig, z } from '@nuxt/content'

/** 歷史紀錄（HistoryTimeline 使用）：書與頁一樣，code 是修改者的代碼（不是名字） */
const historyRecord = z.object({
  code: z.string(),
  recordTime: z.string(),
  commit: z.string(),
})

export default defineContentConfig({
  collections: {
    content: defineCollection({
      type: 'page',
      source: '**/*.md',
      schema: z.object({
        // ---- 由 Arthub 的 `_` 系統欄位轉來 ----
        /** 所屬目錄（原 `_dir`），同目錄的頁面互為前後頁 */
        dir: z.string().optional(),
        /** 草稿（原 `_draft`），草稿不出現在任何清單或頁面 */
        draft: z.boolean().default(false),
        /** 片段（原 `_partial`），片段不出現在清單 */
        partial: z.boolean().default(false),
        /** Arthub 的唯一識別碼（原 `_id`），頁面 URL 的最後一段 */
        arthubId: z.string().optional(),

        // ---- Arthub 自訂欄位 ----
        /** 內容類型：folder（資料夾介紹）、book（書籍介紹）、page（內文頁） */
        type: z.string().optional(),
        genre: z.string().optional(),
        bookCode: z.string().optional(),
        /** 排序錨點：定寬十進位字串，以字串 ordinal 比較（見 app/utils/contentSort.ts 的 compareAnchors） */
        sortAnchor: z.string().optional(),
        /**
         * 受保護：front matter 的 passwordHash 有值。內文與雜湊不進資料庫（資料庫整份公開），
         * 由 modules/artia-content 另外打包進伺服器，內容 API 驗過密碼才回傳。
         */
        protected: z.boolean().default(false),
        passwordHint: z.string().nullable().optional(),
        modifyTime: z.string().optional(),
        /** 內文的修訂次數 */
        lastRevision: z.number().optional(),
        hashTags: z.array(z.string()).optional(),
        historyRecords: z.array(historyRecord).optional(),
        /** 最後的修改者：只有代碼（不是名字） */
        modifier: z.object({ code: z.string() }).optional(),
      }),
    }),
  },
})

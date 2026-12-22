/**
 * fixture 內容（test/fixtures/browser-site/content）的網址與標記，測試都從這裡取，
 * 改 fixture 時只要改這一處
 */
export const BOOK = {
  title: 'E2E 測試書',
  intro: '/content/e2e-book/_intro.e2e-book',
  /** 第一章：有 TOC、歷史紀錄、中文檔名與英文檔名的圖片 */
  page1: '/content/e2e-book/0000-0001',
  /** 第一章續頁：沒有標題，目錄顯示「第一章 (2)」 */
  page2: '/content/e2e-book/0000-0002',
  /** 第二章 */
  page3: '/content/e2e-book/0000-0003',
  /** 草稿：任何地方都不能出現 */
  draft: '/content/e2e-book/0000-0009',
}

export const LOCKED = {
  title: '上鎖的書',
  intro: '/content/e2e-locked/_intro.e2e-locked',
  page: '/content/e2e-locked/0000-0101',
  // 雜湊是 ASP.NET Identity v3（Arthub 寫出的格式），跟 test/fixtures/site 用同一組
  password: 'fixture-password',
}

/** 受保護頁內文裡的祕密標記 */
export const BODY_MARKERS = ['LOCKED-SENTINEL', 'LOCKED-HEADING-SENTINEL']
/** 受保護頁 description 裡的祕密標記：Arthub 用內文開頭產生 description，所以也算祕密 */
export const DESCRIPTION_MARKER = 'LOCKED-DESC-SENTINEL'
/** 解鎖前任何回應都不能出現的標記 */
export const SECRET_MARKERS = [...BODY_MARKERS, DESCRIPTION_MARKER]
export const DRAFT_MARKER = 'DRAFT-SENTINEL'

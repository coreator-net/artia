/**
 * 內容查詢的共用起點
 *
 * Content v3 沒有 v2 那種「預設排除草稿與片段」的行為，
 * 所有清單、導覽都從這裡開始查，草稿（draft）與片段（partial）一律不出現。
 */
export function queryPublishedContent() {
  return queryCollection('content')
    .where('draft', '=', false)
    .where('partial', '=', false)
}

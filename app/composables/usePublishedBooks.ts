/**
 * 所有已發布的書（type: book 的介紹檔），最近更新的在前，並算好每本書的第一頁
 *
 * 精選作品（FeaturedBooks）與作品清單頁（/works）共用同一份查詢（同一個 key，只查一次）。
 */
import type { ContentCollectionItem } from '@nuxt/content'
import { findFirstPagePath } from '~/utils/contentTree'

export type PublishedBook = Pick<ContentCollectionItem, 'path' | 'title' | 'description' | 'modifyTime' | 'bookCode'> & {
  /** 書的第一頁（沒有內文頁時是介紹檔本身） */
  firstPagePath: string
}

export async function usePublishedBooks(): Promise<ComputedRef<PublishedBook[]>> {
  // 兩個查詢都在第一個 await 之前開始：await 之後 Nuxt 的執行脈絡就不在了（SSR 會 NUXT_E1001）
  const [{ data: books }, { data: navigation }] = await Promise.all([
    useAsyncData(
      'published-books',
      () => queryPublishedContent()
        .where('type', '=', 'book')
        .select('path', 'title', 'description', 'modifyTime', 'bookCode')
        .order('modifyTime', 'DESC')
        .order('path', 'ASC') // modifyTime 相同或缺少時依路徑排，結果才固定
        .all(),
      { default: () => [] },
    ),
    // 導覽樹用來找出每本書的第一頁，與其他元件共用
    useContentNavigation(),
  ])

  return computed(() => books.value.map(book => ({
    ...book,
    firstPagePath: findFirstPagePath(navigation.value, book.path),
  })))
}

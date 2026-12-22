/**
 * 共用的內容導覽樹
 *
 * SidebarNav、SidebarBookMenu、FeaturedBooks 都用同一個 key，
 * Nuxt 4 會讓同 key 的 useAsyncData 共用同一份資料，只查一次。
 */
import type { ArtiaNavItem } from '~/utils/contentTree'

export function useContentNavigation() {
  return useAsyncData(
    'content-navigation',
    async () => {
      const tree = await queryCollectionNavigation('content', ['type', 'sortAnchor'])
        .where('draft', '=', false)
        .where('partial', '=', false)
      return tree as ArtiaNavItem[]
    },
    { default: (): ArtiaNavItem[] => [] },
  )
}

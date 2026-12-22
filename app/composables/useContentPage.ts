/**
 * 目前頁面的內容（經過密碼保護 API）
 *
 * 頁面主體、目錄（TOC）、歷史紀錄共用同一個 key，
 * 受保護的頁面在解鎖前，目錄也拿不到內文。
 */
import type { ContentPageResponse } from '#shared/types/content'
import { contentApiUrl, contentPathFromSlug } from '~/utils/contentPath'

/** 目前路由對應的內容路徑（不含語系前綴、已解碼） */
export function useContentPath() {
  const route = useRoute()
  return computed(() => contentPathFromSlug(route.params.slug as string | string[] | undefined))
}

export function useContentPage() {
  const path = useContentPath()

  return useAsyncData(
    () => `content-page:${path.value}`,
    () => $fetch<ContentPageResponse>(contentApiUrl(path.value)),
  )
}

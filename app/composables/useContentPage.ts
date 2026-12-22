/**
 * 目前頁面的內容（經過密碼保護 API）
 *
 * 頁面主體、目錄（TOC）、歷史紀錄共用同一個 key，
 * 受保護的頁面在解鎖前，目錄也拿不到內文。
 */
import type { ContentPageResponse } from '#shared/types/content'

/** 路由路徑 → 內容路徑：去掉結尾斜線（根目錄維持 /） */
export function toContentPath(routePath: string): string {
  return routePath === '/' ? '/' : routePath.replace(/\/+$/, '')
}

export function useContentPage() {
  const route = useRoute()
  const path = computed(() => toContentPath(route.path))

  return useAsyncData(
    () => `content-page:${path.value}`,
    () => $fetch<ContentPageResponse>(`/api/content${path.value}`),
  )
}

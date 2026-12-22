/**
 * 共用的頁面定位：上一頁／下一頁與頁碼
 *
 * 箭頭是 aria-hidden，連結的可存取名稱只有頁名，所以用 class 找上一頁／下一頁；
 * 頁碼連結的 aria-label 是「第 n 頁 頁名」，用顯示的數字找
 */
import type { Page } from '@playwright/test'

export const nextLink = (page: Page) => page.locator('main a[class*="page-pagination-next"]')
export const prevLink = (page: Page) => page.locator('main a[class*="page-pagination-prev"]')
export const pageNumberLink = (page: Page, n: number) =>
  page.locator('main a[class*="page-number"]').filter({ hasText: new RegExp(`^\\s*${n}\\s*$`) })

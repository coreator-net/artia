<script setup lang="ts">
/**
 * 閱讀頁 - 動態內容頁面
 * 使用 read layout，內容由 .env 中的 LAYOUT_READ_* 設定決定，主體由 LayoutPageContent 呈現。
 *
 * 這一頁對應的資源就是內容 API 的那筆內容：
 * - 拿不到（不存在、草稿、壞掉的網址）就整頁是錯誤，交給 Nuxt 的錯誤頁（app/error.vue），
 *   HTTP 狀態跟內容 API 一致（404、400），不在頁面裡印錯誤再回 200。
 * - 內容 API 以 Arthub ID 備援找到的（網址不是這筆內容的正規路徑）：301 轉到正規網址（保留語系前綴），
 *   同一份內容只有一個網址。
 */
definePageMeta({
  layout: 'read'
})

const contentPath = useContentPath()
const localePath = useLocalePath()
const { data: page, error } = await useContentPage()

if (error.value) {
  throw createError({
    statusCode: error.value.statusCode ?? 500,
    statusMessage: error.value.statusMessage,
    fatal: true,
  })
}

if (page.value && page.value.path !== contentPath.value) {
  await navigateTo(localePath(page.value.path), { redirectCode: 301, replace: true })
}
</script>

<template>
  <LayoutPageContent />
</template>

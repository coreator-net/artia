<script setup lang="ts">
/**
 * 全站的 <head> 裡會跟著語系或頁面變的部分（不分語系的部分在 site-config/head.ts，建置時就定了）
 *
 * - <html lang>：跟著目前語系（/en/… 是 en-US）
 * - description、分享卡片的標題與描述：site.config.json 的可分語系文字，換成目前語系的字
 * - canonical／og:url／hreflang：只有設定了 site.url 才輸出（相對網址的 canonical 沒有意義）
 *   - 內容頁（[...slug]）：內容只有一份語言，canonical 一律指向預設語系的網址，不輸出 hreflang
 *   - 介面頁（首頁、/contact…）：每個語系都是自己的一頁，canonical 指向自己，並列出各語系的 hreflang
 */
const site = useSiteConfig()
const text = useSiteText()
const route = useRoute()
const getRouteBaseName = useRouteBaseName()
const switchLocalePath = useSwitchLocalePath()

const siteUrl = site.site.url.replace(/\/+$/, '')
const localeHead = useLocaleHead({ seo: Boolean(siteUrl) })
const isContentPage = computed(() => getRouteBaseName(route) === 'slug')

useHead(() => {
  const head = localeHead.value
  if (!siteUrl) return { htmlAttrs: head.htmlAttrs }
  if (isContentPage.value) {
    const url = siteUrl + switchLocalePath(site.site.locale)
    return {
      htmlAttrs: head.htmlAttrs,
      link: [{ rel: 'canonical', href: url }],
      meta: [{ property: 'og:url', content: url }],
    }
  }
  return { htmlAttrs: head.htmlAttrs, link: head.link, meta: head.meta }
})

const shareTitle = () => text(site.seo.title) || site.site.name
const description = () => text(site.site.description) || undefined
useSeoMeta({
  description,
  ogTitle: shareTitle,
  ogDescription: description,
  twitterTitle: shareTitle,
  twitterDescription: description,
})
</script>

<template>
  <NuxtRouteAnnouncer />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>

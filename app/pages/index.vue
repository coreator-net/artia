<script setup lang="ts">
/**
 * 首頁
 * 使用 home layout：各位置的區塊全部由 layouts/home.vue 照 site.config.json 的 layout.home 擺，這一頁本身不放任何區塊。
 * 中間沒有可見的區塊時首頁中間就是空的（"home": [] 是空的首頁，見 docs/LAYOUT.md），不補預設區塊。
 */
definePageMeta({
  layout: 'home'
})

const { t: themeT } = useTheme()
</script>

<template>
  <article :class="themeT('page')" />
</template>

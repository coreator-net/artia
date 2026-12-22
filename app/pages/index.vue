<script setup lang="ts">
/**
 * 首頁
 * 使用 home layout，各位置的區塊由 site.config.json 的 layout.home 決定
 */
definePageMeta({
  layout: 'home'
})

const { t: themeT } = useTheme()
const { isSlotEnabled } = useArtiaLayout()

// 檢查中央區域是否有配置元件
// 如果沒有，則使用預設的 hero + featured + recent
const hasCenterConfig = computed(() => isSlotEnabled('home', 'center'))
</script>

<template>
  <article :class="themeT('page')">
    <!-- 如果中央區域沒有配置，使用預設內容 -->
    <template v-if="!hasCenterConfig">
      <LayoutHeroSection />
      <LayoutFeaturedBooks />
      <LayoutRecentContent />
    </template>
    <!-- 如果有配置，LayoutSlot 會在 layout 中渲染 -->
  </article>
</template>

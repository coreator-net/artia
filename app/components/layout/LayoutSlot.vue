<script setup lang="ts">
import type { SectionKind } from '#shared/types/siteConfig'
/**
 * LayoutSlot - 動態佈局插槽元件
 *
 * 依 site.config.json 的 layout.home／layout.read 渲染指定位置的區塊（照設定的順序）
 */

const props = defineProps<{
  /** 頁面類型 */
  page: 'home' | 'read'
  /** 位置 */
  position: 'top' | 'left' | 'center' | 'right' | 'bottom'
  /** 只畫這幾種區塊（窄螢幕的側欄面板只放收起來的那幾種）；沒給就全部 */
  kinds?: readonly SectionKind[]
}>()

const { getSlotSections } = useArtiaLayout()

// 此位置要顯示的區塊（包含 props）
const slotConfigs = computed(() => getSlotSections(props.page, props.position)
  .filter(section => !props.kinds || props.kinds.includes(section.type)))

const wrapperClass = computed(() => {
  const base = 'flex flex-col gap-6'

  // 在 Holy Grail（lg:flex-row）中，left/right slot 是「欄位」。
  // 需要固定寬度，避免內容撐開整個 sidebar
  if (props.position === 'left' || props.position === 'right') {
    return `${base} w-56 shrink-0`
  }

  // top/center/bottom 需要撐滿容器寬度
  return `${base} w-full`
})
</script>

<template>
  <!--
    注意：LayoutSlot 必須只有一個根節點。
    否則當 slotConfigs 有多個元件時，會變成多個同層節點插入 Holy Grail 的 flex-row，
    視覺上就會「左右排」而不是同一欄位的「上下排」。
  -->
  <div :class="wrapperClass">
    <!-- 根據設定渲染對應元件（支援多個，並傳遞 props） -->
    <template v-for="(config, index) in slotConfigs" :key="index">
      <LayoutSidebarAuthor v-if="config.type === 'author'" />
      <LayoutSidebarNav 
        v-else-if="config.type === 'navigation'" 
        :root-path="config.props.root"
        :title="config.props.title"
      />
      <LayoutSidebarBookMenu v-else-if="config.type === 'bookmenu'" />
      <LayoutTableOfContents v-else-if="config.type === 'toc'" />
      <LayoutHistoryTimeline v-else-if="config.type === 'history'" />
      <LayoutHeroSection v-else-if="config.type === 'hero'" />
      <LayoutFeaturedBooks v-else-if="config.type === 'featured'" />
      <LayoutRecentContent v-else-if="config.type === 'recent'" />
    </template>
  </div>
</template>

<script setup lang="ts">
/**
 * LayoutBookCard - 一本書的卡片：連到書的第一頁
 * 精選作品與作品清單頁共用
 */
import type { PublishedBook } from '~/composables/usePublishedBooks'

const props = withDefaults(defineProps<{
  book: PublishedBook
  /** 書名的標題層級：接在 h2 區塊底下是 3（精選作品），直接接在頁面 h1 底下是 2（作品清單頁） */
  headingLevel?: 2 | 3
}>(), {
  headingLevel: 3,
})

const { t: themeT } = useTheme()
const { t } = useI18n()
const headingTag = computed(() => `h${props.headingLevel}`)
</script>

<template>
  <!-- 連結的可存取名稱來自內容（書名、日期、摘要）：頭像字是裝飾，不用 figure／figcaption，免得名稱只剩頭像字 -->
  <NuxtLinkLocale :to="book.firstPagePath" :class="themeT('featured-card')">
    <div :class="themeT('card-header')">
      <span :class="themeT('card-avatar')" aria-hidden="true">
        {{ book.title?.charAt(0) || '📖' }}
      </span>
      <div>
        <component :is="headingTag" :class="themeT('card-title')">{{ book.title }}</component>
        <LocalTime v-if="book.modifyTime" :class="themeT('card-meta')" :datetime="book.modifyTime" />
      </div>
    </div>
    <p :class="themeT('card-desc')">
      <SimpleMarkdown v-if="book.description" :text="book.description" />
      <template v-else>{{ t('content.clickForDetails') }}</template>
    </p>
  </NuxtLinkLocale>
</template>

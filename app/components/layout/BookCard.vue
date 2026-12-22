<script setup lang="ts">
/**
 * LayoutBookCard - 一本書的卡片：連到書的第一頁
 * 精選作品與作品清單頁共用
 */
import type { PublishedBook } from '~/composables/usePublishedBooks'

defineProps<{ book: PublishedBook }>()

const { t: themeT } = useTheme()
const { t } = useI18n()
</script>

<template>
  <NuxtLinkLocale :to="book.firstPagePath" :class="themeT('featured-card')">
    <figure :class="themeT('card-header')">
      <figcaption :class="themeT('card-avatar')" aria-hidden="true">
        {{ book.title?.charAt(0) || '📖' }}
      </figcaption>
      <hgroup>
        <h3 :class="themeT('card-title')">{{ book.title }}</h3>
        <LocalTime v-if="book.modifyTime" :class="themeT('card-meta')" :datetime="book.modifyTime" />
      </hgroup>
    </figure>
    <p :class="themeT('card-desc')">
      <SimpleMarkdown v-if="book.description" :text="book.description" />
      <template v-else>{{ t('content.clickForDetails') }}</template>
    </p>
  </NuxtLinkLocale>
</template>

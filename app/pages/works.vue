<script setup lang="ts">
/**
 * 作品清單：所有已發布的書，最近更新的在前，點了到書的第一頁
 * 首頁主視覺的「探索作品」按鈕連到這裡
 */
const { t: themeT } = useTheme()
const { t } = useI18n()

const books = await usePublishedBooks()

useSeoMeta({
  title: () => t('works.title'),
})
</script>

<template>
  <section :class="themeT('featured-section')">
    <h1 :class="themeT('contact-title')">{{ t('works.title') }}</h1>
    <ul v-if="books.length > 0" :class="themeT('featured-list')">
      <li v-for="book in books" :key="book.path">
        <LayoutBookCard :book="book" :heading-level="2" />
      </li>
    </ul>
    <p v-else :class="themeT('text-body')">{{ t('works.empty') }}</p>
  </section>
</template>

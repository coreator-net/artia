<script setup lang="ts">
/**
 * LayoutFeaturedBooks - 精選書籍區塊
 * 顯示 type: book 的作品，點擊跳轉到書籍第一頁
 */
const { home } = useSiteConfig()
const text = useSiteText()
const { t: themeT } = useTheme()
const { t } = useI18n()
// 區塊是有名稱的地標（region），名稱就是它的標題
const headingId = useId()

// 所有書（最近更新的在前，含第一頁路徑），與作品清單頁共用
const allBooks = await usePublishedBooks()

// 根據 bookCode 過濾（site.config.json 的 home.featuredBookCodes：有設定則按順序顯示，無設定則顯示最近 3 本）
const featuredBooks = computed(() => {
  const codes = home.featuredBookCodes
  if (codes.length > 0) {
    return codes
      .map(code => allBooks.value.find(book => book.bookCode === code))
      .filter((book): book is NonNullable<typeof book> => book != null)
  }
  return allBooks.value.slice(0, 3)
})
</script>

<template>
  <section v-if="featuredBooks.length > 0" :class="themeT('featured-section')" :aria-labelledby="headingId">
    <h2 :id="headingId" :class="themeT('section-title')">{{ text(home.featuredTitle) || t('section.featured') }}</h2>

    <ul :class="themeT('featured-list')">
      <li v-for="book in featuredBooks" :key="book.path">
        <LayoutBookCard :book="book" />
      </li>
    </ul>
  </section>
</template>

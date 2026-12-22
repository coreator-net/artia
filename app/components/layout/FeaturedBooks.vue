<script setup lang="ts">
/**
 * LayoutFeaturedBooks - 精選書籍區塊
 * 顯示 type: book 的作品，點擊跳轉到書籍第一頁
 */
import { findFirstPagePath } from '~/utils/contentTree'

const config = useRuntimeConfig()
const { t: themeT } = useTheme()
const { t, locale } = useI18n()

// 從 .env 取得精選書籍代碼
const featuredBookCodes = computed(() => {
  const codes = config.public.featuredBookCodes as string
  if (!codes) return []
  return codes.split(',').map(c => c.trim()).filter(Boolean)
})

// 查詢所有 type: book 的介紹檔（最近更新的在前）
const { data: allBooks } = await useAsyncData(
  'featured-books',
  () => queryPublishedContent()
    .where('type', '=', 'book')
    .select('path', 'title', 'description', 'modifyTime', 'bookCode')
    .order('modifyTime', 'DESC')
    .order('path', 'ASC') // modifyTime 相同或缺少時依路徑排，結果才固定
    .all(),
  { default: () => [] },
)

// 根據 bookCode 過濾（有設定則按順序顯示，無設定則顯示最近 3 本）
const featuredBooks = computed(() => {
  if (featuredBookCodes.value.length > 0) {
    return featuredBookCodes.value
      .map(code => allBooks.value.find(book => book.bookCode === code))
      .filter((book): book is NonNullable<typeof book> => book != null)
  }
  return allBooks.value.slice(0, 3)
})

// 導覽樹用來找出每本書的第一頁，與其他元件共用
const { data: navigation } = await useContentNavigation()

// 為每本書計算第一頁路徑
const booksWithFirstPage = computed(() =>
  featuredBooks.value.map(book => ({
    ...book,
    firstPagePath: findFirstPagePath(navigation.value, book.path)
  }))
)

/**
 * 簡單解析 Markdown 為 HTML（僅處理基本格式）
 */
const parseSimpleMarkdown = (text: string): string => {
  if (!text) return ''
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/\n/g, '<br>')
}
</script>

<template>
  <section v-if="booksWithFirstPage && booksWithFirstPage.length > 0" :class="themeT('featured-section')">
    <h2 :class="themeT('section-title')">{{ config.public.sectionFeatured }}</h2>

    <ul :class="themeT('featured-list')">
      <li v-for="book in booksWithFirstPage" :key="book.path">
        <NuxtLinkLocale :to="book.firstPagePath" :class="themeT('featured-card')">
          <figure :class="themeT('card-header')">
            <figcaption :class="themeT('card-avatar')">
              {{ book.title?.charAt(0) || '📖' }}
            </figcaption>
            <hgroup>
              <h3 :class="themeT('card-title')">{{ book.title }}</h3>
              <time :class="themeT('card-meta')">{{
                book.modifyTime
                  ? new Date(book.modifyTime).toLocaleDateString(locale === 'zh-TW' ? 'zh-TW' : 'en-US')
                  : ''
              }}</time>
            </hgroup>
          </figure>
          <p 
            :class="themeT('card-desc')" 
            v-html="parseSimpleMarkdown(book.description) || t('content.clickForDetails')"
          ></p>
        </NuxtLinkLocale>
      </li>
    </ul>
  </section>
</template>

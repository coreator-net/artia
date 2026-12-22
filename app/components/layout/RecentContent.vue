<script setup lang="ts">
import type { ContentCollectionItem } from '@nuxt/content'
import { chapterDisplayTitles } from '~/utils/contentTree'

/**
 * LayoutRecentContent - 最新內容區塊
 * 用於 layout 系統的可配置元件，清單式顯示，支援無限載入與搜尋
 */
const { home } = useSiteConfig()
const { t: themeT } = useTheme()
const { t, locale } = useI18n()
const searchInputId = useId()

// ========== 搜尋相關 ==========
const searchQuery = ref('')
const isSearching = ref(false)
type RecentItem = Pick<ContentCollectionItem, 'path' | 'title' | 'description' | 'modifyTime' | 'type'>
type RecentPage = RecentItem & Pick<ContentCollectionItem, 'bookCode' | 'dir' | 'sortAnchor'>
const searchResults = ref<RecentItem[]>([])

// ========== 排序相關 ==========
type SortOrder = 'desc' | 'asc'
const sortOrder = ref<SortOrder>('desc')

const toggleSortOrder = () => {
  sortOrder.value = sortOrder.value === 'desc' ? 'asc' : 'desc'
  // 重置到第一頁
  currentPage.value = 1
  if (listRef.value) {
    listRef.value.scrollTop = 0
  }
}

// 搜尋內容
const search = async () => {
  if (!searchQuery.value.trim()) {
    searchResults.value = []
    return
  }
  
  isSearching.value = true
  
  try {
    const keyword = `%${searchQuery.value.trim()}%`
    const results = await queryPublishedContent()
      .orWhere(group => group
        .where('title', 'LIKE', keyword)
        .where('description', 'LIKE', keyword))
      .select('path', 'title', 'description', 'modifyTime', 'type')
      .limit(50)
      .all()

    searchResults.value = results
  } catch (error) {
    console.error('Search error:', error)
    searchResults.value = []
  } finally {
    isSearching.value = false
  }
}

// 防抖搜尋
let debounceTimer: ReturnType<typeof setTimeout>
const debouncedSearch = () => {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(search, 300)
}

// 清除搜尋
const clearSearch = () => {
  searchQuery.value = ''
  searchResults.value = []
}

// 是否處於搜尋模式
const isSearchMode = computed(() => searchQuery.value.trim().length > 0)

// ========== 最新內容相關 ==========
// 每頁顯示筆數（site.config.json 的 home.recentLimit，schema 保證是 1～50 的整數）
const pageSize = computed(() => home.recentLimit)

// 當前頁數
const currentPage = ref(1)

// 列表容器 ref
const listRef = ref<HTMLUListElement | null>(null)

// 取得所有內容（一次性載入，由前端分頁）
const { data: allPages } = await useAsyncData(
  'recent-pages',
  () => queryPublishedContent()
    .where('type', '=', 'page')
    .select('path', 'title', 'description', 'modifyTime', 'type', 'bookCode', 'dir', 'sortAnchor')
    .all(),
  { default: (): RecentPage[] => [] },
)

// 顯示標題：續頁（Arthub 的空標題）顯示成「上一章 (2)」，與書籍目錄一致
const displayTitles = computed(() => chapterDisplayTitles(allPages.value))
const displayTitle = (item: RecentItem) => displayTitles.value.get(item.path) ?? item.title

// 排序後的所有內容
const sortedAllPages = computed(() => {
  const sorted = [...allPages.value].sort((a, b) => {
    const timeA = new Date(a.modifyTime || 0).getTime()
    const timeB = new Date(b.modifyTime || 0).getTime()
    return sortOrder.value === 'desc' ? timeB - timeA : timeA - timeB
  })
  return sorted
})

// 根據當前頁數顯示內容
const recentPages = computed(() => {
  return sortedAllPages.value.slice(0, currentPage.value * pageSize.value)
})

// 排序後的搜尋結果
const sortedSearchResults = computed(() => {
  if (!searchResults.value.length) return []
  return [...searchResults.value].sort((a, b) => {
    const timeA = new Date(a.modifyTime || 0).getTime()
    const timeB = new Date(b.modifyTime || 0).getTime()
    return sortOrder.value === 'desc' ? timeB - timeA : timeA - timeB
  })
})

// 最終顯示的內容（搜尋結果或最新內容）
const displayPages = computed(() => {
  if (isSearchMode.value) {
    return sortedSearchResults.value
  }
  return recentPages.value
})

// 是否還有更多內容（僅在非搜尋模式下有效）
const hasMore = computed(() => {
  if (isSearchMode.value) return false
  return recentPages.value.length < sortedAllPages.value.length
})

// 載入更多並滾動到新內容
const loadMore = () => {
  const previousCount = recentPages.value.length
  currentPage.value++
  
  // 等待 DOM 更新後滾動到新載入的第一項
  nextTick(() => {
    if (listRef.value) {
      const items = listRef.value.querySelectorAll(':scope > li')
      const newFirstItem = items[previousCount] as HTMLElement
      if (newFirstItem) {
        // 計算相對於列表容器的位置
        const containerTop = listRef.value.getBoundingClientRect().top
        const itemTop = newFirstItem.getBoundingClientRect().top
        const scrollOffset = listRef.value.scrollTop + (itemTop - containerTop)
        
        listRef.value.scrollTo({
          top: scrollOffset,
          behavior: 'smooth'
        })
      }
    }
  })
}


// 當搜尋條件變化時，重置列表滾動位置
watch(searchQuery, () => {
  if (listRef.value) {
    listRef.value.scrollTop = 0
  }
})
</script>

<template>
  <section :class="themeT('recent-section')">
    <!-- 標題列：標題 + 排序按鈕 + 搜尋框 -->
    <div :class="themeT('recent-header')">
      <div :class="themeT('recent-header-left')">
        <h2 :class="themeT('recent-header-title')">
          {{ isSearchMode ? t('search.results') : t('section.recent') }}
          <span v-if="isSearchMode" :class="themeT('recent-search-count')">
            ({{ searchResults.length }})
          </span>
        </h2>
        <button
          type="button"
          @click="toggleSortOrder"
          :class="themeT('recent-sort-btn')"
          :title="sortOrder === 'desc' ? t('sort.newest') : t('sort.oldest')"
          :aria-label="t('sort.label', { order: sortOrder === 'desc' ? t('sort.newest') : t('sort.oldest') })"
        >
          <span aria-hidden="true">{{ sortOrder === 'desc' ? '↓' : '↑' }}</span>
        </button>
      </div>
      <div :class="themeT('recent-search')">
        <label :for="searchInputId" class="sr-only">{{ t('search.label') }}</label>
        <input
          :id="searchInputId"
          v-model="searchQuery"
          type="search"
          :placeholder="t('search.placeholder')"
          :class="themeT('recent-search-input')"
          @input="debouncedSearch"
        />
        <button
          v-if="searchQuery"
          type="button"
          @click="clearSearch"
          :class="themeT('recent-search-clear')"
          :aria-label="t('search.clear')"
          :title="t('search.clear')"
        ><span aria-hidden="true">✕</span></button>
        <span v-if="isSearching" :class="themeT('recent-search-icon')" aria-hidden="true">⏳</span>
        <span v-else :class="themeT('recent-search-icon')" aria-hidden="true">🔍</span>
        <!-- 搜尋中的狀態給螢幕閱讀器 -->
        <span role="status" class="sr-only">{{ isSearching ? t('search.searching') : '' }}</span>
      </div>
    </div>
    
    <!-- 無結果提示 -->
    <div v-if="isSearchMode && searchResults.length === 0 && !isSearching" :class="themeT('recent-no-results')">
      {{ t('search.noResults') }}
    </div>

    <!-- 內容列表 -->
    <ul v-if="displayPages.length > 0" ref="listRef" :class="themeT('recent-list')">
      <li v-for="(page, index) in displayPages" :key="page.path" :data-index="index">
        <NuxtLinkLocale :to="page.path" :class="themeT('recent-item')">
          <div :class="themeT('recent-item-header')">
            <h3 :class="themeT('recent-item-title')">{{ displayTitle(page) }}</h3>
            <time :class="themeT('recent-item-time')">{{ 
              page.modifyTime 
                ? new Date(page.modifyTime).toLocaleDateString(locale === 'zh-TW' ? 'zh-TW' : 'en-US')
                : ''
            }}</time>
          </div>
          <p :class="themeT('recent-item-desc')">
            <SimpleMarkdown v-if="page.description" :text="page.description" />
            <template v-else>{{ t('content.clickForMore') }}</template>
          </p>
        </NuxtLinkLocale>
      </li>
    </ul>
    
    <!-- 載入更多按鈕（僅在非搜尋模式下顯示） -->
    <button 
      v-if="hasMore" 
      @click="loadMore" 
      :class="themeT('recent-load-more')"
    >
      {{ t('content.loadMore') }}
    </button>
  </section>
</template>

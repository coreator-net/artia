<script setup lang="ts">
/**
 * PageNavigation - 頁面導覽元件
 * 顯示上一頁、下一頁以及頁碼選擇器
 * 傳入 swipeArea（內文區）時，在內文區左右滑動可以換頁
 */
import { startsInHorizontalScroller, swipeDirection, type SwipePoint } from '~/utils/swipe'

interface ContentPage {
  path: string
  /** 顯示標題（續頁是「上一章 (2)」），見 buildChapterDisplayList */
  displayTitle: string
}

interface Props {
  siblings: ContentPage[]
  currentPath: string
  /** 接受滑動換頁的區域（內文）；沒有就不啟用滑動 */
  swipeArea?: HTMLElement | null
}

const props = defineProps<Props>()
const { t: themeT } = useTheme()
const { t } = useI18n()
const router = useRouter()
// 滑動換頁時要補語系前綴（連結本身用 NuxtLinkLocale）
const localePath = useLocalePath()

// 滑動手勢：只聽內文區，起點不算數的情況（多指縮放、表格與程式碼裡）直接放棄這次手勢
let touchStart: SwipePoint | null = null

const handleTouchStart = (e: TouchEvent) => {
  const touch = e.touches[0]
  if (!touch || e.touches.length > 1 || startsInHorizontalScroller(e.target, props.swipeArea)) {
    touchStart = null
    return
  }
  touchStart = { x: touch.clientX, y: touch.clientY }
}

const handleTouchEnd = (e: TouchEvent) => {
  const touch = e.changedTouches[0]
  const start = touchStart
  touchStart = null
  if (!start || !touch) return

  const direction = swipeDirection(start, { x: touch.clientX, y: touch.clientY })
  const target = direction === 'next' ? nextPage.value : direction === 'prev' ? prevPage.value : null
  if (target?.path) {
    router.push(localePath(target.path))
  }
}

watch(
  () => props.swipeArea,
  (area, previous) => {
    previous?.removeEventListener('touchstart', handleTouchStart)
    previous?.removeEventListener('touchend', handleTouchEnd)
    area?.addEventListener('touchstart', handleTouchStart, { passive: true })
    area?.addEventListener('touchend', handleTouchEnd, { passive: true })
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  props.swipeArea?.removeEventListener('touchstart', handleTouchStart)
  props.swipeArea?.removeEventListener('touchend', handleTouchEnd)
})

// 計算當前頁索引
const currentIndex = computed(() => {
  return props.siblings.findIndex((item) => item.path === props.currentPath)
})

// 計算上一頁
const prevPage = computed(() => {
  const idx = currentIndex.value
  if (idx > 0) return props.siblings[idx - 1]
  return null
})

// 計算下一頁
const nextPage = computed(() => {
  const idx = currentIndex.value
  if (idx >= 0 && idx < props.siblings.length - 1) return props.siblings[idx + 1]
  return null
})

// 計算要顯示的頁碼（智能省略）
const displayPageNumbers = computed(() => {
  const total = props.siblings.length
  const current = currentIndex.value
  
  if (total <= 4) {
    // 4 頁或以下，顯示所有
    return props.siblings.map((_, i) => ({ index: i, isEllipsis: false }))
  }
  
  const result: Array<{ index: number; isEllipsis: boolean }> = []
  
  if (current <= 1) {
    // 當前頁在最前面：1 2 3 ... N
    for (let i = 0; i < 3; i++) {
      result.push({ index: i, isEllipsis: false })
    }
    result.push({ index: -1, isEllipsis: true })
    result.push({ index: total - 1, isEllipsis: false })
  } else if (current >= total - 2) {
    // 當前頁在最後面：1 ... N-2 N-1 N
    result.push({ index: 0, isEllipsis: false })
    result.push({ index: -1, isEllipsis: true })
    for (let i = total - 3; i < total; i++) {
      result.push({ index: i, isEllipsis: false })
    }
  } else {
    // 當前頁在中間：1 ... current current+1 ... N
    result.push({ index: 0, isEllipsis: false })
    result.push({ index: -1, isEllipsis: true })
    result.push({ index: current, isEllipsis: false })
    result.push({ index: current + 1, isEllipsis: false })
    result.push({ index: -2, isEllipsis: true })
    result.push({ index: total - 1, isEllipsis: false })
  }
  
  return result
})
</script>

<template>
  <nav v-if="siblings.length > 0" :class="themeT('page-pagination')" :aria-label="t('page.pagination')">
    <NuxtLinkLocale
      v-if="prevPage"
      :to="prevPage.path"
      :class="themeT('page-pagination-prev')"
    >
      <span aria-hidden="true">←</span> {{ prevPage.displayTitle || t('page.prev') }}
    </NuxtLinkLocale>
    <span v-else></span>
    
    <!-- 頁碼選擇器 -->
    <div :class="themeT('page-numbers')">
      <template v-for="(pageItem, idx) in displayPageNumbers" :key="idx">
        <span v-if="pageItem.isEllipsis" :class="themeT('page-ellipsis')" aria-hidden="true">
          ...
        </span>
        <NuxtLinkLocale
          v-else
          :to="siblings[pageItem.index]?.path"
          :class="[
            themeT('page-number'),
            currentIndex === pageItem.index ? themeT('page-number-active') : ''
          ]"
          :aria-current="currentIndex === pageItem.index ? 'page' : undefined"
          :aria-label="t('page.goTo', { page: pageItem.index + 1, title: siblings[pageItem.index]?.displayTitle || '' })"
        >
          {{ pageItem.index + 1 }}
        </NuxtLinkLocale>
      </template>
    </div>
    
    <NuxtLinkLocale
      v-if="nextPage"
      :to="nextPage.path"
      :class="themeT('page-pagination-next')"
    >
      {{ nextPage.displayTitle || t('page.next') }} <span aria-hidden="true">→</span>
    </NuxtLinkLocale>
    <span v-else></span>
  </nav>
</template>

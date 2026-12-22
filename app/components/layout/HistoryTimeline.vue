<script setup lang="ts">
/**
 * LayoutHistoryTimeline - 歷史記錄時間線
 * 顯示頁面的歷史修改記錄
 */
import { relativeTime } from '~/utils/dateTime'

const { t: themeT } = useTheme()
const { t } = useI18n()

// 側欄是一個有名稱的地標（complementary），名稱就是它的標題
const headingId = useId()
// 取得當前頁面的歷史記錄（與頁面主體共用同一份內容）
const { data: page } = await useContentPage()
// 上鎖頁的摘要沒有歷史紀錄（commit 訊息可能透露內文），解鎖後才有
const historyRecords = computed(() => (page.value && !page.value._passwordRequired ? page.value.historyRecords ?? [] : []))

// 相對時間（今天、3 天前…）取決於「現在」，SSR 與 client 的「現在」不同，所以只在掛載後顯示
const now = ref<Date | null>(null)
onMounted(() => {
  now.value = new Date()
})

const RELATIVE_KEYS = {
  today: 'history.today',
  yesterday: 'history.yesterday',
  days: 'history.daysAgo',
  weeks: 'history.weeksAgo',
  months: 'history.monthsAgo',
  years: 'history.yearsAgo',
} as const

const formatRelativeTime = (isoTime: string): string => {
  if (!now.value) return ''
  const relative = relativeTime(isoTime, now.value)
  if (!relative) return ''
  return 'count' in relative
    ? t(RELATIVE_KEYS[relative.unit], { count: relative.count })
    : t(RELATIVE_KEYS[relative.unit])
}
</script>

<template>
  <aside :class="themeT('sidebar-history')" :aria-labelledby="headingId">
    <h2 :id="headingId" :class="themeT('sidebar-history-title')">{{ t('history.title') }}</h2>
    <div v-if="historyRecords && historyRecords.length > 0" :class="themeT('sidebar-history-timeline')">
      <div 
        v-for="(record, index) in historyRecords" 
        :key="index"
        :class="themeT('sidebar-history-item')"
      >
        <!-- 時間線節點 -->
        <div :class="themeT('sidebar-history-node')">
          <div :class="themeT('sidebar-history-dot')"></div>
          <div v-if="index < historyRecords.length - 1" :class="themeT('sidebar-history-line')"></div>
        </div>
        
        <!-- 記錄內容 -->
        <div :class="themeT('sidebar-history-content')">
          <div :class="themeT('sidebar-history-header')">
            <span :class="themeT('sidebar-history-author')">{{ record.name }}</span>
            <span :class="themeT('sidebar-history-time')">{{ formatRelativeTime(record.recordTime) }}</span>
          </div>
          <p :class="themeT('sidebar-history-commit')">{{ record.commit }}</p>
          <LocalTime :class="themeT('sidebar-history-datetime')" :datetime="record.recordTime" with-time />
        </div>
      </div>
    </div>
    <p v-else :class="themeT('sidebar-history-empty')">
      {{ t('history.empty') }}
    </p>
  </aside>
</template>

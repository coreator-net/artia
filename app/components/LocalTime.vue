<script setup lang="ts">
/**
 * LocalTime - 以訪客的時區顯示時間
 *
 * 伺服器不知道訪客的時區：SSR 與 hydration 一律輸出 UTC（標出 UTC），
 * 掛載後才換成訪客的時區與語系格式。SSR 與 hydration 的字不經過 Intl（formatUtcStable），
 * 伺服器與瀏覽器的 ICU 版本不同也完全相同，不會 hydration mismatch；
 * 沒有 JavaScript 的讀者看到的是標明 UTC 的正確時間。
 * datetime 屬性是原始的 ISO 字串，機器可讀。
 */
import { formatDateTime, formatUtcStable } from '~/utils/dateTime'

const props = withDefaults(defineProps<{
  /** ISO 8601 時間字串 */
  datetime: string
  /** 是否顯示時、分 */
  withTime?: boolean
}>(), {
  withTime: false,
})

const { localeProperties } = useI18n()
const mounted = ref(false)
onMounted(() => {
  mounted.value = true
})

const text = computed(() => (mounted.value
  ? formatDateTime(props.datetime, {
      locale: localeProperties.value.language ?? localeProperties.value.code,
      // undefined：執行環境（訪客）的時區
      timeZone: undefined,
      withTime: props.withTime,
    })
  : formatUtcStable(props.datetime, props.withTime)) ?? props.datetime)
</script>

<template>
  <time :datetime="datetime">{{ text }}</time>
</template>

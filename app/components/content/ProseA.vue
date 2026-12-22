<script setup lang="ts">
/**
 * Markdown 內文的連結（覆寫 @nuxtjs/mdc 的 ProseA）
 * 站內絕對路徑補上目前語系的前綴，外部連結維持原樣（規則見 utils/contentLink）
 */
import { localizeContentHref } from '~/utils/contentLink'

const props = defineProps({
  href: {
    type: String,
    default: '',
  },
  target: {
    type: String,
    default: undefined,
    required: false,
  },
})

const localePath = useLocalePath()
const { locales } = useI18n()

const localizedHref = computed(() =>
  localizeContentHref(props.href, {
    localePath: path => localePath(path),
    localeCodes: locales.value.map(l => l.code),
  }),
)
</script>

<template>
  <NuxtLink :href="localizedHref" :target="props.target">
    <slot />
  </NuxtLink>
</template>

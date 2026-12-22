<script setup lang="ts">
/**
 * 錯誤頁（404 與其他錯誤）：套用預設版面，文字走 i18n
 */
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()

const { t } = useI18n()
const { t: themeT } = useTheme()
const localePath = useLocalePath()

const notFound = computed(() => props.error.statusCode === 404)
const title = computed(() => (notFound.value ? t('page.notFound') : t('page.error')))

useSeoMeta({ title, robots: 'noindex' })

const backHome = () => clearError({ redirect: localePath('/') })
</script>

<template>
  <NuxtLayout>
    <section data-testid="error-page" :class="themeT('page-article')">
      <h1>{{ error.statusCode }}</h1>
      <p>{{ title }}</p>
      <button type="button" :class="themeT('btn-primary')" @click="backHome">{{ t('page.backHome') }}</button>
    </section>
  </NuxtLayout>
</template>

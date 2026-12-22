<script setup lang="ts">
/**
 * 關於頁：內文來自 site.config.json 的 about.body（可分語系、純文字、空一行分段）
 * 內文是空的就沒有關於頁：頁首、頁尾不列連結，這裡只說明目前沒有介紹（比照聯絡表單關閉時）
 */

const { t: themeT } = useTheme()
const { t } = useI18n()
const site = useSiteConfig()
const text = useSiteText()

const available = computed(() => isSitePageAvailable('about', site))
const body = computed(() => paragraphs(text(site.about.body)))

useSeoMeta({
  title: () => t('about.title'),
})
</script>

<template>
  <div :class="themeT('contact-page')">
    <div :class="themeT('contact-container')">
      <div :class="themeT('contact-header')">
        <h1 :class="themeT('contact-title')">{{ t('about.title') }}</h1>
      </div>
      <section v-if="available" data-testid="about-body">
        <p v-for="(paragraph, index) in body" :key="index" :class="themeT('text-body')">{{ paragraph }}</p>
      </section>
      <p v-else role="status" :class="themeT('contact-subtitle')" data-testid="about-unavailable">
        {{ t('about.unavailable') }}
      </p>
    </div>
  </div>
</template>

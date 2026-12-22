<script setup lang="ts">
/**
 * 使用條款：站主（作者）對讀者的條款，不是 Coreator 的
 *
 * 通用條文依語系放在 i18n（terms.*），站主要填的事實（名稱、生效日期、補充條款）集中在
 * site.config.json 的 terms。沒開（terms.enabled: false）就沒有這一頁：頁尾不列連結，
 * 這裡只說明本站沒有提供（比照聯絡表單關閉時）。
 */

const { t: themeT } = useTheme()
const { t } = useI18n()
const site = useSiteConfig()
const text = useSiteText()

const available = computed(() => isSitePageAvailable('terms', site))
const owner = computed(() => termsOwner(site))

/** 通用條文：標題與內文的 i18n 鍵 */
const sections = computed(() => [
  { key: 'scope', body: t('terms.scope', { owner: owner.value, site: site.site.name }) },
  { key: 'copyright', body: t('terms.copyright') },
  { key: 'protected', body: t('terms.protected') },
  { key: 'disclaimer', body: t('terms.disclaimer') },
  { key: 'changes', body: t('terms.changes') },
])

const additional = computed(() => paragraphs(text(site.terms.additional)))
// 聯絡表單開放才請讀者用它聯絡
const canContact = computed(() => isSitePageAvailable('contact', site))

useSeoMeta({
  title: () => t('terms.title'),
})
</script>

<template>
  <div :class="themeT('contact-page')">
    <div :class="themeT('contact-container')">
      <div :class="themeT('contact-header')">
        <h1 :class="themeT('contact-title')">{{ t('terms.title') }}</h1>
        <p v-if="available" :class="themeT('contact-subtitle')">
          {{ t('terms.effectiveDate', { date: site.terms.effectiveDate }) }}
        </p>
      </div>
      <template v-if="available">
        <section v-for="section in sections" :key="section.key" :data-testid="`terms-${section.key}`">
          <h2 :class="themeT('section-title')">{{ t(`terms.${section.key}Title`) }}</h2>
          <p :class="themeT('text-body')">{{ section.body }}</p>
        </section>
        <section v-if="additional.length > 0" data-testid="terms-additional">
          <h2 :class="themeT('section-title')">{{ t('terms.additionalTitle') }}</h2>
          <p v-for="(paragraph, index) in additional" :key="index" :class="themeT('text-body')">{{ paragraph }}</p>
        </section>
        <section v-if="canContact" data-testid="terms-contact">
          <h2 :class="themeT('section-title')">{{ t('terms.contactTitle') }}</h2>
          <p :class="themeT('text-body')">
            <NuxtLinkLocale to="/contact">{{ t('terms.contact') }}</NuxtLinkLocale>
          </p>
        </section>
      </template>
      <p v-else role="status" :class="themeT('contact-subtitle')" data-testid="terms-unavailable">
        {{ t('terms.unavailable') }}
      </p>
    </div>
  </div>
</template>

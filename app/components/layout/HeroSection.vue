<script setup lang="ts">
/**
 * LayoutHeroSection - Hero 區塊
 * 文字與按鈕來自 site.config.json 的 hero；按鈕要文字和連結都有才顯示，
 * 連到沒有內容的站內頁面（例如聯絡表單關閉時的 /contact）也不顯示
 */
const site = useSiteConfig()
const { hero } = site
const text = useSiteText()
const { t: themeT } = useTheme()

/** 完整網址直接連；站內路徑交給 NuxtLinkLocale 加上目前語系的前綴 */
const isExternal = (to: string) => /^https?:\/\//.test(to)

const actions = computed(() =>
  [
    { kind: 'primary', link: hero.primary },
    { kind: 'secondary', link: hero.secondary },
  ]
    .map(({ kind, link }) => ({ kind, label: text(link.label), to: link.to }))
    .filter(action => action.label && action.to && isLinkAvailable(action.to, site)),
)
</script>

<template>
  <header :class="themeT('hero')">
    <h1 :class="themeT('hero-title')">{{ text(hero.title) }}</h1>
    <p :class="themeT('hero-desc')">
      {{ text(hero.description) }}
    </p>
    <!-- 行動按鈕不是站內導覽，不做成 nav 地標（頁首已經有主選單） -->
    <div v-if="actions.length > 0" :class="themeT('hero-actions')">
      <template v-for="action in actions" :key="action.kind">
        <NuxtLink v-if="isExternal(action.to)" :to="action.to" external :class="themeT(`btn-${action.kind}`)">
          {{ action.label }}
        </NuxtLink>
        <NuxtLinkLocale v-else :to="action.to" :class="themeT(`btn-${action.kind}`)">
          {{ action.label }}
        </NuxtLinkLocale>
      </template>
    </div>
  </header>
</template>

<script setup lang="ts">
const config = useSiteConfig()
const { site } = config
const text = useSiteText()
const { t: themeT } = useTheme()
const { t } = useI18n()

// 與頁首導覽同一組真實頁面；目的地沒有內容（例如聯絡表單關閉）的不列出
const links = computed(() => [
  { to: '/about', label: 'nav.about' },
  { to: '/contact', label: 'nav.contact' },
  { to: '/terms', label: 'nav.terms' },
].filter(link => isLinkAvailable(link.to, config)))
</script>

<template>
  <footer :class="themeT('footer')">
    <section :class="[themeT('container'), themeT('footer-content')]">
      <nav :class="themeT('footer-grid')" :aria-label="t('footer.about')">
        <!-- Brand -->
        <address :class="themeT('footer-brand')">
          <strong :class="themeT('footer-brand-name')">{{ site.name }}</strong>
          <p :class="themeT('text-body')">{{ text(site.slogan) }}</p>
        </address>

        <!-- Links：與頁首導覽同一組真實頁面，不放沒有目的地的連結；一個都沒有就整段不顯示 -->
        <section v-if="links.length > 0">
          <h4 :class="themeT('footer-section-title')">{{ t('footer.about') }}</h4>
          <ul :class="themeT('footer-links')">
            <li v-for="link in links" :key="link.to">
              <NuxtLinkLocale :to="link.to" :class="themeT('header-link')">{{ t(link.label) }}</NuxtLinkLocale>
            </li>
          </ul>
        </section>
      </nav>

      <p :class="themeT('footer-copyright')">
        {{ text(site.copyright) }}
      </p>
    </section>
  </footer>
</template>

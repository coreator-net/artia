<script setup lang="ts">
const { site, contact } = useSiteConfig()
const text = useSiteText()
const { t: themeT } = useTheme()
const { t } = useI18n()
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

        <!-- Links：與頁首導覽同一組真實頁面，不放沒有目的地的連結 -->
        <section>
          <h4 :class="themeT('footer-section-title')">{{ t('footer.about') }}</h4>
          <ul :class="themeT('footer-links')">
            <li><NuxtLinkLocale to="/about" :class="themeT('header-link')">{{ t('nav.about') }}</NuxtLinkLocale></li>
            <li v-if="contact.enabled"><NuxtLinkLocale to="/contact" :class="themeT('header-link')">{{ t('nav.contact') }}</NuxtLinkLocale></li>
          </ul>
        </section>
      </nav>

      <p :class="themeT('footer-copyright')">
        {{ text(site.copyright) }}
      </p>
    </section>
  </footer>
</template>

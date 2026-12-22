<script setup lang="ts">
const { site } = useSiteConfig()
const text = useSiteText()
const { t: themeT } = useTheme()
</script>

<template>
  <footer :class="themeT('footer')">
    <section :class="[themeT('container'), themeT('footer-content')]">
      <nav :class="themeT('footer-grid')">
        <!-- Brand -->
        <address :class="themeT('footer-brand')">
          <strong :class="themeT('footer-brand-name')">{{ site.name }}</strong>
          <p :class="themeT('text-body')">{{ text(site.slogan) }}</p>
        </address>

        <!-- Links -->
        <section>
          <h4 :class="themeT('footer-section-title')">關於</h4>
          <ul :class="themeT('footer-links')">
            <li><a href="#" :class="themeT('header-link')">關於我們</a></li>
            <li><a href="#" :class="themeT('header-link')">聯絡方式</a></li>
            <li><a href="#" :class="themeT('header-link')">使用條款</a></li>
          </ul>
        </section>
      </nav>

      <p :class="themeT('footer-copyright')">
        {{ text(site.copyright) }}
      </p>
    </section>
  </footer>
</template>

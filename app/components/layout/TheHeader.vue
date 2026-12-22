<script setup lang="ts">
const config = useRuntimeConfig()
const { t: themeT } = useTheme()
const { t, locale, locales } = useI18n()

// 切換到其他語系的連結（目前語系不列出）
const otherLocales = computed(() => locales.value.filter(l => l.code !== locale.value))
</script>

<template>
  <header :class="themeT('header')">
    <nav :class="themeT('container')">
      <ul :class="themeT('header-nav')">
        <!-- Logo -->
        <li>
          <NuxtLinkLocale to="/" :class="themeT('header-logo')">
            {{ config.public.siteName }}
          </NuxtLinkLocale>
        </li>

        <!-- Navigation -->
        <li :class="themeT('header-menu')">
          <NuxtLinkLocale to="/" :class="themeT('header-link')">{{ t('nav.home') }}</NuxtLinkLocale>
          <NuxtLinkLocale to="/about" :class="themeT('header-link')">{{ t('nav.about') }}</NuxtLinkLocale>
          <NuxtLinkLocale to="/contact" :class="themeT('header-link')">{{ t('nav.contact') }}</NuxtLinkLocale>
          <SwitchLocalePathLink
            v-for="l in otherLocales"
            :key="l.code"
            :locale="l.code"
            :class="themeT('header-link')"
          >{{ l.name }}</SwitchLocalePathLink>
        </li>

        <!-- Mobile Menu Button -->
        <li :class="themeT('header-mobile-btn')">
          <button>
            <svg :class="themeT('icon')" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </li>
      </ul>
    </nav>
  </header>
</template>

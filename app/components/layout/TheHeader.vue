<script setup lang="ts">
const config = useSiteConfig()
const { site } = config
const { t: themeT } = useTheme()
const { t, locale, locales } = useI18n()
const route = useRoute()

// 切換到其他語系的連結（目前語系不列出）
const otherLocales = computed(() => locales.value.filter(l => l.code !== locale.value))

// 頁首導覽：桌面版與手機選單共用同一組連結；目的地沒有內容（例如聯絡表單關閉）的不列出
const navLinks = computed(() => [
  { to: '/', label: 'nav.home' },
  { to: '/about', label: 'nav.about' },
  { to: '/contact', label: 'nav.contact' },
].filter(link => isLinkAvailable(link.to, config)))

// ---- 手機選單（md 以下）：揭露式選單，按鈕控制開合 ----
const menuId = useId()
const menuOpen = ref(false)
const menuButton = ref<HTMLButtonElement | null>(null)
const menuPanel = ref<HTMLElement | null>(null)

async function openMenu() {
  menuOpen.value = true
  // 打開後把焦點移到選單的第一個連結，鍵盤使用者可以直接往下 Tab
  await nextTick()
  menuPanel.value?.querySelector<HTMLElement>('a, button')?.focus()
}

function closeMenu({ restoreFocus = false } = {}) {
  if (!menuOpen.value) return
  menuOpen.value = false
  // 用 Esc 關掉時焦點回到漢堡按鈕，不會掉到頁面最上方
  if (restoreFocus) menuButton.value?.focus()
}

function toggleMenu() {
  if (menuOpen.value) closeMenu()
  else openMenu()
}

// 換頁（含切換語系）後收起選單
watch(() => route.fullPath, () => closeMenu())
</script>

<template>
  <header :class="themeT('header')" @keydown.esc="closeMenu({ restoreFocus: true })">
    <nav :class="themeT('container')" :aria-label="t('nav.main')">
      <ul :class="themeT('header-nav')">
        <!-- Logo -->
        <li>
          <NuxtLinkLocale to="/" :class="themeT('header-logo')">
            {{ site.name }}
          </NuxtLinkLocale>
        </li>

        <!-- Navigation（md 以上） -->
        <li :class="themeT('header-menu')">
          <NuxtLinkLocale
            v-for="link in navLinks"
            :key="link.to"
            :to="link.to"
            :class="themeT('header-link')"
          >{{ t(link.label) }}</NuxtLinkLocale>
          <SwitchLocalePathLink
            v-for="l in otherLocales"
            :key="l.code"
            :locale="l.code"
            :lang="l.language"
            :hreflang="l.language"
            :class="themeT('header-link')"
          >{{ l.name }}</SwitchLocalePathLink>
        </li>

        <!-- Mobile Menu Button（md 以下） -->
        <li :class="themeT('header-mobile-btn')">
          <button
            ref="menuButton"
            type="button"
            :aria-expanded="menuOpen ? 'true' : 'false'"
            :aria-controls="menuId"
            :aria-label="menuOpen ? t('nav.closeMenu') : t('nav.openMenu')"
            @click="toggleMenu"
          >
            <svg :class="themeT('icon')" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path v-if="menuOpen" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 6l12 12M18 6L6 18" />
              <path v-else stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </li>
      </ul>

      <!-- 手機選單：與桌面版相同的連結，再加上語系切換 -->
      <div
        v-if="menuOpen"
        :id="menuId"
        ref="menuPanel"
        :class="themeT('header-mobile-menu')"
      >
        <ul>
          <li v-for="link in navLinks" :key="link.to">
            <NuxtLinkLocale
              :to="link.to"
              :class="themeT('header-mobile-link')"
              @click="closeMenu()"
            >{{ t(link.label) }}</NuxtLinkLocale>
          </li>
        </ul>
        <ul :aria-label="t('nav.language')">
          <li v-for="l in otherLocales" :key="l.code">
            <SwitchLocalePathLink
              :locale="l.code"
              :lang="l.language"
              :hreflang="l.language"
              :class="themeT('header-mobile-link')"
            >{{ l.name }}</SwitchLocalePathLink>
          </li>
        </ul>
      </div>
    </nav>
  </header>
</template>

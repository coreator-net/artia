<script setup lang="ts">
/**
 * LayoutSidebarDrawer - 窄螢幕（xl 以下）的側欄開關
 *
 * 側欄類的區塊（作品導覽、書籍目錄、目錄、歷史、作者）在 xl 以下收起來——不管作者把它們放在哪個位置
 * （主題 CSS 是跟著區塊走，不是跟著位置）；這裡提供一顆按鈕，把各位置上收起來的區塊在內容上方展開成一塊面板。做法與頁首的手機選單一致（揭露式）：
 * 按鈕帶 aria-expanded／aria-controls、打開後焦點移到面板裡第一個可操作的元素
 * （區塊還在載入、還沒有可操作的元素時移到面板本身，下一個 Tab 就進到面板裡）、
 * Esc 收起並把焦點還給按鈕、換頁後收起。xl 以上側欄本來就在，按鈕與面板都不顯示。
 */
import type { SectionKind } from '#shared/types/siteConfig'

const props = defineProps<{
  page: 'home' | 'read'
}>()

/**
 * 窄螢幕會收起來的區塊（主題 CSS 裡 hidden xl:block／hidden lg:block 的那幾種）。
 * 精選作品、最新內容等窄螢幕照常顯示的區塊不放進面板，免得同一塊出現兩次。
 */
const COLLAPSED_KINDS: readonly SectionKind[] = ['navigation', 'bookmenu', 'toc', 'history', 'author']

const { t: themeT } = useTheme()
const { t } = useI18n()
const route = useRoute()
const { getSlotSections } = useArtiaLayout()

/** 面板裡照畫面上的位置排：上、左、中、右、下（閱讀頁沒有中） */
const POSITIONS = ['top', 'left', 'center', 'right', 'bottom'] as const

const collapsedIn = (position: typeof POSITIONS[number]) =>
  getSlotSections(props.page, position).some(section => COLLAPSED_KINDS.includes(section.type))
const positions = computed(() => POSITIONS.filter(collapsedIn))
const enabled = computed(() => positions.value.length > 0)

const panelId = useId()
const open = ref(false)
const button = ref<HTMLButtonElement | null>(null)
const panel = ref<HTMLElement | null>(null)

async function openPanel() {
  open.value = true
  await nextTick()
  const first = panel.value?.querySelector<HTMLElement>('a, button, [tabindex]:not([tabindex="-1"])')
  ;(first ?? panel.value)?.focus()
}

function closePanel({ restoreFocus = false } = {}) {
  if (!open.value) return
  open.value = false
  if (restoreFocus) button.value?.focus()
}

function toggle() {
  if (open.value) closePanel()
  else openPanel()
}

watch(() => route.fullPath, () => closePanel())
</script>

<template>
  <div v-if="enabled" :class="themeT('sidebar-drawer')" @keydown.esc="closePanel({ restoreFocus: true })">
    <button
      ref="button"
      type="button"
      :class="themeT('sidebar-drawer-btn')"
      :aria-expanded="open ? 'true' : 'false'"
      :aria-controls="panelId"
      @click="toggle"
    >
      <span aria-hidden="true">{{ open ? '−' : '☰' }}</span>
      {{ t(`sidebar.drawer.${page}`) }}
    </button>
    <div v-if="open" :id="panelId" ref="panel" tabindex="-1" :class="themeT('sidebar-drawer-panel')">
      <LayoutSlot v-for="position in positions" :key="position" :page="page" :position="position" :kinds="COLLAPSED_KINDS" />
    </div>
  </div>
</template>

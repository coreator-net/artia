<template>
  <li>
    <!-- 有子項目的資料夾（章節群組） -->
    <template v-if="hasChildren">
      <div :class="themeT('sidebar-content-folder-row')">
        <button
          type="button"
          @click="toggle"
          :class="themeT('sidebar-content-folder-btn')"
          :style="{ paddingLeft: `${depth * 0.75}rem` }"
          :title="displayTitle"
          :aria-expanded="expanded ? 'true' : 'false'"
        >
          <span><span aria-hidden="true">📁</span> {{ displayTitle }}</span>
          <span aria-hidden="true">{{ expanded ? '−' : '+' }}</span>
        </button>
      </div>
      <ul v-if="expanded && hasChildren" :class="themeT('sidebar-content-children')">
        <SidebarBookMenuItem 
          v-for="child in filteredChildren" 
          :key="child.path"
          :item="child"
          :depth="depth + 1"
          :current-path="currentPath"
          :expanded-folders="expandedFolders"
          @toggle="(path) => $emit('toggle', path)"
        />
      </ul>
    </template>
    <!-- 沒有子項目的單一頁面（章節） -->
    <template v-else>
      <NuxtLinkLocale 
        :to="item.path"
        :class="[themeT('sidebar-content-link'), { 'font-bold': isCurrent }]"
        :aria-current="isCurrent ? 'page' : undefined"
        :style="{ paddingLeft: `${effectiveDepth * 0.75}rem` }"
        :title="displayTitle || item.path"
      >
        <span aria-hidden="true">{{ icon }}</span> {{ displayTitle }}
      </NuxtLinkLocale>
    </template>
  </li>
</template>

<script setup lang="ts">
import type { ArtiaNavItem } from '~/utils/contentTree'

const props = defineProps<{
  item: ArtiaNavItem
  displayTitle?: string
  isSubPage?: boolean
  depth?: number
  currentPath: string
  expandedFolders: Set<string>
}>()

const emit = defineEmits<{
  toggle: [path: string]
}>()

const { t: themeT } = useTheme()

const depth = computed(() => props.depth ?? 0)

const expanded = computed(() => props.expandedFolders.has(props.item.path))

const isCurrent = computed(() => props.currentPath === props.item.path)

// 顯示標題：優先使用傳入的 displayTitle，否則使用 item.title
const displayTitle = computed(() => props.displayTitle ?? props.item.title ?? '')

// 是否為子頁面
const isSubPage = computed(() => props.isSubPage ?? !props.item.title)

// icon：子頁面用圓點，其他用文件圖示
const icon = computed(() => isSubPage.value ? '•' : '📄')

// 有效縮排深度：子頁面多一層縮排
const effectiveDepth = computed(() => isSubPage.value ? depth.value + 1 : depth.value)

const toggle = () => {
  emit('toggle', props.item.path)
}

// 過濾子項目：過濾掉 type:book 和 type:folder 的項目
const filteredChildren = computed(() => {
  if (!props.item.children) return []
  return props.item.children.filter(child => {
    const childType = child.type
    return childType !== 'book' && childType !== 'folder'
  })
})

const hasChildren = computed(() => filteredChildren.value.length > 0)
</script>

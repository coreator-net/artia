<template>
  <aside :class="themeT(classPrefix)" :aria-labelledby="headingId">
    <h2 :id="headingId" :class="themeT(`${classPrefix}-title`)">{{ displayTitle }}</h2>
    <nav :aria-labelledby="headingId">
      <ul :class="themeT(`${classPrefix}-list`)">
        <!-- 使用遞迴元件渲染多層結構 -->
        <LayoutSidebarNavItem 
          v-for="item in sortedNavigation" 
          :key="item.path"
          :item="item"
          :depth="0"
          :expanded-folders="expandedFolders"
          @toggle="toggleFolder"
        />
      </ul>
      <!-- 沒有任何內容時的空狀態 -->
      <p v-if="sortedNavigation.length === 0" :class="themeT('sidebar-toc-empty')">
        {{ t('sidebar.empty') }}
      </p>
    </nav>
  </aside>
</template>

<script setup lang="ts">
import { sortContentItems } from '~/utils/contentSort'
import { filterByRootPath } from '~/utils/contentTree'

interface Props {
  title?: string
  classPrefix?: string
  rootPath?: string
}

const props = withDefaults(defineProps<Props>(), {
  title: '',
  classPrefix: 'sidebar-content',
  rootPath: ''
})

const { t: themeT } = useTheme()
const { t } = useI18n()

// 側欄是一個有名稱的地標（complementary），名稱就是它的標題
const headingId = useId()

const displayTitle = computed(() => props.title || t('sidebar.title'))

// 導覽樹（含 type、sortAnchor），與其他元件共用
const { data: navigation } = await useContentNavigation()

const sortedNavigation = computed(() =>
  sortContentItems(filterByRootPath(navigation.value, props.rootPath), {
    prioritizeFolders: true,
    recursive: true
  })
)

// 追蹤展開狀態
const expandedFolders = ref<Set<string>>(new Set())

const toggleFolder = (path: string) => {
  if (expandedFolders.value.has(path)) {
    expandedFolders.value.delete(path)
  } else {
    expandedFolders.value.add(path)
  }
}
</script>

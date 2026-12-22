<template>
  <aside :class="themeT(classPrefix)">
    <h3 :class="themeT(`${classPrefix}-title`)">{{ displayTitle }}</h3>
    <nav>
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
      <!-- 調試信息 -->
      <div v-if="sortedNavigation.length === 0" style="padding: 1rem; color: #999;">
        {{ t('sidebar.loading') }} (navigation: {{ navigation ? 'exists' : 'null' }}, length: {{ navigation?.length || 0 }})
      </div>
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

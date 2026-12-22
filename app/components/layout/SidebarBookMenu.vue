<template>
  <aside v-if="bookNode" :class="themeT(classPrefix)">
    <h3 :class="themeT(`${classPrefix}-title`)">{{ displayTitle }}</h3>
    <nav>
      <ul :class="themeT(`${classPrefix}-list`)">
        <!-- 書籍介紹連結（如果有的話） -->
        <li v-if="bookIntroPath">
          <NuxtLinkLocale 
            :to="bookIntroPath"
            :class="[themeT('sidebar-content-link'), { 'font-bold': isCurrentPath(bookIntroPath) }]"
            :aria-current="isCurrentPath(bookIntroPath) ? 'page' : undefined"
          >
            <span aria-hidden="true">📖</span> {{ bookNode.title }}
          </NuxtLinkLocale>
        </li>
        <!-- 章節列表 -->
        <LayoutSidebarBookMenuItem 
          v-for="item in chaptersWithDisplayInfo" 
          :key="item.path"
          :item="item"
          :display-title="item.displayTitle"
          :is-sub-page="item.isSubPage"
          :depth="0"
          :current-path="currentPath"
          :expanded-folders="expandedFolders"
          @toggle="toggleFolder"
        />
      </ul>
    </nav>
  </aside>
</template>

<script setup lang="ts">
import { sortContentItems } from '~/utils/contentSort'
import { buildChapterDisplayList, findBookNode, isIntroItem } from '~/utils/contentTree'

interface Props {
  title?: string
  classPrefix?: string
}

const props = withDefaults(defineProps<Props>(), {
  title: '',
  classPrefix: 'sidebar-content'
})

const { t: themeT } = useTheme()
const { t } = useI18n()
// 目前的內容路徑（不含語系前綴、已解碼），直接與導覽樹的 path 比對
const currentPath = useContentPath()

const displayTitle = computed(() => props.title || t('sidebar.bookMenu'))

// 導覽樹（含 type、sortAnchor），與其他元件共用
const { data: navigation } = await useContentNavigation()

// 當前頁面所屬的 book 節點
const bookNode = computed(() => findBookNode(navigation.value, currentPath.value))

// book 的介紹頁面路徑
const bookIntroPath = computed(() =>
  bookNode.value?.children?.find(child => child.type === 'book')?.path ?? null
)

// 過濾並排序章節（排除 book/folder 類型的介紹檔案）
const sortedChapters = computed(() => {
  const chapters = (bookNode.value?.children ?? []).filter(child => !isIntroItem(child))
  return sortContentItems(chapters, {
    prioritizeFolders: true,
    recursive: true
  })
})

// 為章節計算顯示資訊（處理沒有 title 的項目）
const chaptersWithDisplayInfo = computed(() => buildChapterDisplayList(sortedChapters.value))

// 檢查是否為當前路徑
const isCurrentPath = (path: string) => {
  return currentPath.value === path
}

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

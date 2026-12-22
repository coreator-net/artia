<script setup lang="ts">
/**
 * LayoutTableOfContents - 目錄側邊欄
 * 顯示當前頁面的目錄結構
 */
const { t: themeT } = useTheme()
const { t } = useI18n()

// 側欄是一個有名稱的地標（complementary），名稱就是它的標題
const headingId = useId()
// 與頁面主體共用同一份內容；受保護的頁面解鎖前 body 為 null，目錄就是空的
const { data: page } = await useContentPage()
const toc = computed(() => page.value?.body?.toc?.links ?? [])

// 目前滾動位置追蹤（可選功能）
const activeId = ref('')

// 滾動到指定標題
const scrollToHeading = (id: string) => {
  const element = document.getElementById(id)
  if (element) {
    element.scrollIntoView({ behavior: 'smooth' })
    activeId.value = id
  }
}
</script>

<template>
  <aside :class="themeT('sidebar-toc')" :aria-labelledby="headingId">
    <h2 :id="headingId" :class="themeT('sidebar-toc-title')">{{ t('toc.title') }}</h2>
    <nav v-if="toc && toc.length > 0" :aria-labelledby="headingId">
      <ul :class="themeT('sidebar-toc-list')">
        <li 
          v-for="item in toc" 
          :key="item.id"
          :class="[themeT('sidebar-toc-item'), { 'active': activeId === item.id }]"
        >
          <a 
            :href="`#${item.id}`"
            :class="themeT('sidebar-toc-link')"
            @click.prevent="scrollToHeading(item.id)"
          >
            {{ item.text }}
          </a>
          <!-- 巢狀標題 -->
          <ul v-if="item.children?.length" :class="themeT('sidebar-toc-nested')">
            <li 
              v-for="child in item.children" 
              :key="child.id"
              :class="themeT('sidebar-toc-item')"
            >
              <a 
                :href="`#${child.id}`"
                :class="themeT('sidebar-toc-link')"
                @click.prevent="scrollToHeading(child.id)"
              >
                {{ child.text }}
              </a>
            </li>
          </ul>
        </li>
      </ul>
    </nav>
    <p v-else :class="themeT('sidebar-toc-empty')">
      {{ t('toc.empty') }}
    </p>
  </aside>
</template>

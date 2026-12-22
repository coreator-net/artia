<script setup lang="ts">
/**
 * Home Layout - 首頁專用佈局
 * 支援動態配置各區域顯示的元件
 * TOP/BOTTOM 全寬，LEFT/RIGHT 三欄佈局
 */
const { t: themeT } = useTheme()
const { isSlotEnabled, hasLeftSidebar, hasRightSidebar } = useArtiaLayout()

// 計算佈局 class
const layoutClass = computed(() => {
  const classes = [themeT('layout-holygrail')]
  
  if (!hasLeftSidebar('home')) {
    classes.push('no-left-sidebar')
  }
  if (!hasRightSidebar('home')) {
    classes.push('no-right-sidebar')
  }
  
  return classes.join(' ')
})
</script>

<template>
  <div :class="themeT('app')">
    <LayoutTheHeader />

    <!-- Main Content Area - Holy Grail -->
    <section :class="themeT('app-main')">
      <article :class="themeT('container-content')">

        <!-- Top Slot (全寬，在三欄之上) -->
        <LayoutSlot 
          v-if="isSlotEnabled('home', 'top')" 
          page="home" 
          position="top" 
        />

        <!-- 窄螢幕（xl 以下）收起來的側欄：用按鈕展開 -->
        <LayoutSidebarDrawer page="home" />

        <!-- 三欄佈局 -->
        <section :class="layoutClass">
          
          <!-- Left Sidebar -->
          <LayoutSlot 
            v-if="isSlotEnabled('home', 'left')" 
            page="home" 
            position="left" 
          />

          <!-- Main Content -->
          <main :class="themeT('layout-main')">
            <LayoutSlot page="home" position="center" />
            <slot />
          </main>

          <!-- Right Sidebar -->
          <LayoutSlot 
            v-if="isSlotEnabled('home', 'right')" 
            page="home" 
            position="right" 
          />
          
        </section>

        <!-- Bottom Slot (全寬，在三欄之下) -->
        <LayoutSlot 
          v-if="isSlotEnabled('home', 'bottom')" 
          page="home" 
          position="bottom" 
        />

      </article>
    </section>

    <LayoutTheFooter />
  </div>
</template>

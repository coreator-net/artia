<script setup lang="ts">
// 預設 Layout - 聖杯架構（聯絡頁等沒有指定 layout 的頁面）：左側作者介紹＋主內容
const { t: themeT } = useTheme()
</script>

<template>
  <div :class="themeT('app')">
    <LayoutTheHeader />

    <!-- Main Content Area - Holy Grail -->
    <section :class="themeT('app-main')">
      <article :class="themeT('container-content')">
        <section :class="themeT('layout-holygrail')">
          <LayoutSidebarAuthor />

          <!-- Main Content -->
          <main :class="themeT('layout-main')">
            <slot />
          </main>
        </section>
      </article>
    </section>

    <LayoutTheFooter />
  </div>
</template>

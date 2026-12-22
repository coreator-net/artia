<script setup lang="ts">
const { author } = useSiteConfig()
const text = useSiteText()
const { t: themeT } = useTheme()
const { t } = useI18n()
// 側欄是一個有名稱的地標（complementary）：名稱是作者名，沒設定名字時用「作者」
const label = computed(() => author.name || t('sidebar.author'))
</script>

<template>
  <aside :class="themeT('sidebar-author')" :aria-label="label">
    <figure class="text-center mb-4">
      <img 
        v-if="author.avatar" 
        :src="author.avatar" 
        :alt="author.name"
        :class="themeT('sidebar-author-avatar')"
      />
      <figcaption :class="themeT('sidebar-author-placeholder')" v-else>
        {{ author.name.charAt(0) || 'A' }}
      </figcaption>
    </figure>
    <h2 v-if="author.name" :class="themeT('sidebar-author-name')">{{ author.name }}</h2>
    <p :class="themeT('sidebar-author-bio')">{{ text(author.bio) }}</p>
  </aside>
</template>

<script setup lang="ts">
const { author } = useSiteConfig()
const text = useSiteText()
const { t: themeT } = useTheme()
</script>

<template>
  <aside :class="themeT('sidebar-author')">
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
    <h3 :class="themeT('sidebar-author-name')">{{ author.name }}</h3>
    <p :class="themeT('sidebar-author-bio')">{{ text(author.bio) }}</p>
  </aside>
</template>

<script setup lang="ts">
/**
 * 以 Vue 範本渲染簡單格式的摘要（見 utils/simpleMarkdown.ts）；沒有 v-html，文字一律跳脫
 */
import { parseSimpleMarkdown } from '~/utils/simpleMarkdown'

const props = defineProps<{ text?: string | null }>()
const nodes = computed(() => parseSimpleMarkdown(props.text))
</script>

<template>
  <template v-for="(node, index) in nodes" :key="index">
    <br v-if="node.kind === 'br'">
    <strong v-else-if="node.kind === 'strong'">{{ node.text }}</strong>
    <em v-else-if="node.kind === 'em'">{{ node.text }}</em>
    <code v-else-if="node.kind === 'code'">{{ node.text }}</code>
    <template v-else>{{ node.text }}</template>
  </template>
</template>

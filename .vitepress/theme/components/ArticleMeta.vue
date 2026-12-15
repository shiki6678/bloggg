<script setup lang="ts">
import { useData } from 'vitepress'
const { frontmatter } = useData()
</script>

<template>
  <div v-if="frontmatter.date || frontmatter.tags?.length" class="article-meta">
    <time v-if="frontmatter.date" :datetime="frontmatter.date">{{ frontmatter.date }}</time>
    <span v-for="tag in frontmatter.tags" :key="tag">{{ tag }}</span>
  </div>
</template>

<style scoped>
.article-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  margin: 12px 0 32px;
  font-size: 14px;
  color: var(--muted);
}
span::before { content: '# '; }
</style>

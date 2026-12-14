<script setup lang="ts">
import { withBase } from 'vitepress'
import { sectionName } from '../../config/site'
import type { PostSummary } from '../../shared/posts'

defineProps<{ posts: readonly PostSummary[], recent?: boolean, archive?: boolean }>()
</script>

<template>
  <ul v-if="posts.length" class="posts vp-raw" :class="{ compact: archive }">
    <li v-for="post in posts" :key="post.url">
      <time :datetime="post.date">{{ archive ? post.date.slice(5) : post.date }}</time>
      <div class="summary">
        <a :href="withBase(post.url)">{{ post.title }}</a>
        <p v-if="!archive">{{ post.description }}</p>
      </div>
      <span v-if="recent || archive">{{ sectionName(post.section) }}</span>
    </li>
  </ul>
  <div v-else class="empty">
    <svg aria-hidden="true" width="36" height="36" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">
      <path d="M16 9Q10 5 3 7v18q7-2 13 2 6-4 13-2V7q-7-2-13 2v18" />
      <path d="M7 12l5 1m-5 4 5 1m8-5 5-1" stroke-linecap="round"/>
    </svg>
    {{ recent || archive ? '还没有公开文章' : '这个栏目还没有文章' }}
    <a v-if="!recent" :href="withBase('/')">返回首页</a>
  </div>
</template>

<style scoped>
.posts, .empty { border-top: 1px solid var(--line); }
.posts { list-style: none; padding: 0; margin: 0; }
.posts li {
  display: grid;
  grid-template-columns: 96px minmax(0, 1fr) auto;
  align-items: baseline;
  gap: 4px 16px;
  padding: 24px 0;
  border-bottom: 1px solid var(--line);
  margin: 0;
}
.compact li { padding: 16px 0; grid-template-columns: 64px minmax(0, 1fr) auto; }
.posts time, .posts span, .summary p, .empty { color: var(--muted); font-size: 14px; }
time { font-variant-numeric: tabular-nums; }
.summary { overflow-wrap: anywhere; }
.summary a { font-size: 17px; line-height: 1.6; font-weight: 600; color: var(--ink); text-decoration: none; }
.summary a:hover, .summary a:focus-visible { color: var(--accent); text-decoration: underline; }
.summary p { margin: 4px 0 0; line-height: 1.8; }
.empty { display: flex; align-items: center; flex-direction: column; gap: 12px; padding: 48px 0; }
.empty svg { color: var(--accent); }
.empty a { padding: 12px; }
@media (max-width: 639px) {
  .posts li { grid-template-columns: 1fr auto; padding: 16px 0; }
  .summary { grid-area: 2 / 1 / auto / -1; }
  .summary a { display: flex; align-items: center; min-height: 44px; }
}
</style>

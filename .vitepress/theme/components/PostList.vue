<script setup lang="ts">
import { withBase } from 'vitepress'
import type { PostSummary } from '../../shared/posts'

defineProps<{ posts: readonly PostSummary[], recent?: boolean, archive?: boolean }>()
</script>

<template>
  <ul v-if="posts.length" class="posts vp-raw" :class="{ compact: archive }">
    <li v-for="post in posts" :key="post.url">
      <a :href="withBase(post.url)" :aria-label="post.title">
        <time v-if="post.date" :datetime="post.date">{{ archive ? post.date.slice(5) : post.date }}</time>
        <span v-else>未标日期</span>
        <div class="summary">
          <strong>{{ post.title }}</strong>
          <p v-if="!archive && post.description">{{ post.description }}</p>
        </div>
        <span v-if="recent || archive">{{ post.section }}</span>
      </a>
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
.posts li { border-bottom: 1px solid var(--line); margin: 0; }
.posts li > a {
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-columns: 96px minmax(0, 1fr) auto;
  align-items: baseline;
  gap: 4px 16px;
  padding: 24px 0;
  color: var(--ink);
  text-decoration: none;
}
.posts li > a::before {
  content: "";
  position: absolute;
  z-index: -1;
  inset: 4px -12px;
  border-left: 3px solid var(--accent);
  border-radius: 6px;
  background: linear-gradient(100deg, var(--wash), transparent);
  opacity: 0;
  transform: translateX(-6px);
  transition: transform .2s, opacity .2s;
}
.posts li > a:is(:hover, :focus-visible, :active)::before { opacity: 1; transform: none; }
.posts li > a:is(:hover, :focus-visible, :active) strong { color: var(--accent); }
.compact li > a { padding: 16px 0; grid-template-columns: 64px minmax(0, 1fr) auto; }
.posts time, .posts span, .summary p, .empty { color: var(--muted); font-size: 14px; }
.posts span:last-child { max-width: 9em; overflow-wrap: anywhere; }
time { font-variant-numeric: tabular-nums; }
.summary { overflow-wrap: anywhere; }
.summary strong { font-size: 17px; line-height: 1.6; font-weight: 600; transition: color .18s; }
.summary p { margin: 4px 0 0; line-height: 1.8; }
.empty { display: flex; align-items: center; flex-direction: column; gap: 12px; padding: 48px 0; }
.empty svg { color: var(--accent); }
.empty a { padding: 12px; }
@media (max-width: 639px) {
  .posts li > a { grid-template-columns: 1fr auto; padding: 16px 0; }
  .summary { grid-area: 2 / 1 / auto / -1; }
}
</style>

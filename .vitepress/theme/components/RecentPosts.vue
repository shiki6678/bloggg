<script setup lang="ts">
import { withBase } from 'vitepress'
import { data as posts } from '../loaders/posts.data'
import PostList from './PostList.vue'
</script>

<template>
  <section class="recent" aria-labelledby="recent-heading">
    <header>
      <h2 id="recent-heading">最新文章</h2>
      <a v-if="posts.length" :href="withBase('/archive/')">全部归档 →</a>
    </header>
    <PostList :posts="posts.slice(0, 5)" recent />
  </section>
</template>

<style scoped>
.recent { max-width: var(--home-width); margin: 48px auto 0; width: calc(100% - 2 * var(--gutter)); }
header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
h2 { font-size: 22px; font-weight: 650; line-height: 32px; }
a { padding: 12px 0; font-size: 14px; }
</style>

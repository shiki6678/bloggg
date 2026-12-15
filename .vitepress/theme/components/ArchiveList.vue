<script setup lang="ts">
import { data as posts } from '../loaders/posts.data'
import { byYear } from '../../shared/posts'
import PostList from './PostList.vue'

const groups = byYear(posts)
</script>

<template>
  <main class="archive">
    <h1>归档</h1>
    <section v-for="[year, entries] in groups" :key="year">
      <h2>{{ year || '未标日期' }}</h2>
      <PostList :posts="entries" archive />
    </section>
    <PostList v-if="!groups.length" :posts="posts" archive />
  </main>
</template>

<style scoped>
.archive { width: calc(100% - 2 * var(--gutter)); max-width: 760px; margin: 48px auto 64px; }
h1 { font-size: 32px; line-height: 1.4; font-weight: 700; margin-bottom: 32px; }
h2 { color: var(--accent); font-size: 22px; font-weight: 600; margin: 32px 0 16px; }
</style>

<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'
import { data as posts } from '../loaders/posts.data'
import { inSection } from '../../shared/posts'
import PostList from './PostList.vue'

const { page } = useData()
const entries = computed(() => inSection(posts, page.value.relativePath.split('/')[0]))
</script>

<template>
  <section class="section-page">
    <h1>{{ page.title }}</h1>
    <p v-if="page.description">{{ page.description }}</p>
    <PostList :posts="entries" />
  </section>
</template>

<style scoped>
.section-page > p { color: var(--muted); margin-bottom: 32px; }
</style>

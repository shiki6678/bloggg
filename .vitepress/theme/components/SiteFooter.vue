<script setup lang="ts">
import { withBase } from 'vitepress'
import { site } from '../../config/site'
declare const __BUILD_YEAR__: number
const year = __BUILD_YEAR__
</script>

<template>
  <footer class="site-footer">
    <span>© {{ year }} {{ site.name }}</span>
    <a v-for="item in site.links" :key="item.link" :href="withBase(item.link)">{{ item.text }}</a>
  </footer>
</template>

<style scoped>
.site-footer {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 16px;
  border-top: 1px solid var(--line);
  padding: 24px;
  color: var(--muted);
  font-size: 14px;
}
@media (min-width: 960px) {
  .has-sidebar ~ .site-footer { margin-left: max(var(--vp-sidebar-width), calc((100vw - var(--vp-layout-max-width)) / 2 + var(--vp-sidebar-width))); }
}
</style>

<script setup lang="ts">
import { withBase } from 'vitepress'
</script>

<template>
  <main class="missing">
    <p>404</p>
    <h1>页面不存在</h1>
    <a :href="withBase('/')">返回首页</a>
    <a :href="withBase('/archive/')">查看归档</a>
  </main>
</template>

<style scoped>
.missing { text-align: center; padding: 96px 16px; }
p { color: var(--accent); font-size: 64px; font-weight: 700; line-height: 1.2; }
h1 { margin: 16px 0; font-size: 24px; font-weight: 600; }
a { display: inline-block; padding: 12px; }
</style>

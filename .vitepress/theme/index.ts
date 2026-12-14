import { defineComponent, h, onMounted, onUnmounted } from 'vue'
import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme-without-fonts'
import RecentPosts from './components/RecentPosts.vue'
import ArticleMeta from './components/ArticleMeta.vue'
import SiteFooter from './components/SiteFooter.vue'
import NotFound from './components/NotFound.vue'
import OpeningBook from './components/OpeningBook.vue'
import { useSectionEntrance } from './useSectionEntrance'
import './style.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('ArticleMeta', ArticleMeta)
  },
  Layout: defineComponent({
    setup() {
      useSectionEntrance()
      // The async search dialog can unmount before its focus trap restores focus.
      let frame = 0
      function restoreSearchFocus(event: KeyboardEvent) {
        if (event.key !== 'Escape' || !document.querySelector('.VPLocalSearchBox')) return
        frame = requestAnimationFrame(() => {
          if (document.activeElement === document.body && !document.querySelector('.VPLocalSearchBox')) {
            document.querySelector<HTMLButtonElement>('#local-search button')?.focus({ preventScroll: true })
          }
        })
      }
      onMounted(() => document.addEventListener('keydown', restoreSearchFocus, true))
      onUnmounted(() => {
        document.removeEventListener('keydown', restoreSearchFocus, true)
        cancelAnimationFrame(frame)
      })
      return () => h(DefaultTheme.Layout, null, {
        'home-hero-info-before': () => h(OpeningBook),
        'home-features-before': () => h('h2', { class: 'section-heading' }, '文章分区'),
        'home-features-after': () => h(RecentPosts),
        'layout-bottom': () => h(SiteFooter),
        'not-found': () => h(NotFound)
      })
    }
  })
} satisfies Theme

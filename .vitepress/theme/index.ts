import { defineComponent, h, onMounted, onUnmounted, ref } from 'vue'
import { useData, type Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme-without-fonts'
import RecentPosts from './components/RecentPosts.vue'
import ArticleMeta from './components/ArticleMeta.vue'
import SiteFooter from './components/SiteFooter.vue'
import NotFound from './components/NotFound.vue'
import HomeIntro from './components/HomeIntro.vue'
import { useSectionEntrance } from './useSectionEntrance'
import './style.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('ArticleMeta', ArticleMeta)
  },
  Layout: defineComponent({
    setup() {
      const { frontmatter } = useData()
      const showIntro = ref(frontmatter.value.layout === 'home')
      useSectionEntrance(showIntro)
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
        'layout-top': () => showIntro.value && frontmatter.value.layout === 'home'
          ? h(HomeIntro, { onFinish: () => { showIntro.value = false } })
          : null,
        'home-features-before': () => frontmatter.value.features?.length
          ? h('h2', { class: 'section-heading' }, '文章分区') : null,
        'home-features-after': () => h(RecentPosts),
        'layout-bottom': () => h(SiteFooter),
        'not-found': () => h(NotFound)
      })
    }
  })
} satisfies Theme

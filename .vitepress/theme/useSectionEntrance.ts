import { onMounted, watch } from 'vue'
import { useData } from 'vitepress'

export function useSectionEntrance() {
  const { page } = useData()
  onMounted(() => {
    if (!('IntersectionObserver' in window)) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    watch(() => page.value.relativePath, (_, __, cleanup) => {
      if (reduced.matches) return
      // Keep static content visible until a section actually enters the viewport.
      const observer = new IntersectionObserver(entries => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue
          observer.unobserve(target)
          if (!reduced.matches) target.classList.add('slide-in')
        }
      })
      document.querySelectorAll('.VPFeatures .item, .posts > li, .section-page > h1, .recent header, .section-heading')
        .forEach(item => observer.observe(item))
      cleanup(() => observer.disconnect())
    }, { immediate: true, flush: 'post' })
  })
}

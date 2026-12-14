<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { site } from '../../config/site'

const emit = defineEmits<{ finish: [] }>()
const layer = ref<HTMLElement>()
let events: AbortController | undefined

function finish() {
  emit('finish')
}

onMounted(() => {
  // CSS starts on first paint and may have finished before hydration.
  if (!layer.value?.getAnimations().length) return finish()
  events = new AbortController()
  for (const event of ['keydown', 'pointerdown', 'wheel']) {
    window.addEventListener(event, finish, { passive: true, capture: true, signal: events.signal })
  }
})
onUnmounted(() => events?.abort())
</script>

<template>
  <div ref="layer" class="home-intro" aria-hidden="true"
    @animationend.self="finish" @animationcancel.self="finish">
    <div class="shimmer"></div>
    <div class="intro-copy">
      <div class="intro-name">{{ site.name }}</div>
      <p class="intro-description">{{ site.description }}</p>
    </div>
  </div>
</template>

<style scoped>
.home-intro {
  display: none;
  position: fixed;
  inset: 0;
  z-index: calc(var(--vp-z-index-nav) + 1);
  place-items: center;
  padding: 1rem;
  overflow: hidden;
  pointer-events: none;
  user-select: none;
  background: var(--intro-bg);
  opacity: 0;
}
.shimmer {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse 46% 43% at center, var(--accent), transparent);
}
.intro-copy {
  position: relative;
  min-width: 0;
  text-align: center;
  overflow-wrap: anywhere;
}
.intro-name {
  font-size: clamp(2.75rem, 6.4vw, 5.25rem);
  line-height: 1.12;
  letter-spacing: -.045em;
  font-weight: 550;
  color: var(--accent);
}
.intro-description {
  margin: clamp(14px, 2vw, 22px) 0 0;
  font-size: clamp(.875rem, 1.3vw, 1.125rem);
  line-height: 1.7;
  letter-spacing: .035em;
  text-wrap: balance;
  color: var(--muted);
}
@media (scripting: enabled) and (prefers-reduced-motion: no-preference) {
  .home-intro {
    display: grid;
    /* 350ms delay + 450ms fade-in + 300ms hold, then 500ms out. */
    animation: intro-out 500ms ease-in-out 1100ms backwards;
  }
  .shimmer { animation: shimmer 1600ms ease-in-out both; }
  .intro-name { animation: name-in 600ms cubic-bezier(.16, 1, .3, 1) backwards; }
  .intro-description { animation: description-in 450ms ease-out 350ms backwards; }
}
@keyframes shimmer {
  0% { opacity: .02; transform: translateX(-7%); }
  52% { opacity: .085; }
  100% { opacity: .025; transform: translateX(7%); }
}
@keyframes name-in {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes description-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes intro-out { from { opacity: 1; } to { opacity: 0; } }
</style>

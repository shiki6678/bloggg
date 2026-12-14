<template>
  <div class="opening-book" aria-hidden="true">
    <svg viewBox="0 0 72 56" width="64" height="50" fill="none" stroke="currentColor"
      stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">
      <path class="cover" pathLength="1" d="M36 49Q23 42 4 44V13M36 49Q49 42 68 44V13" />
      <path class="leaf left" d="M36 45Q25 37 9 39V7Q25 5 36 13Z" />
      <path class="leaf right" d="M36 45Q47 37 63 39V7Q47 5 36 13Z" />
      <g class="writing" stroke-width="1.8">
        <path pathLength="1" d="M16 17Q23 17 29 20M16 24Q20 24 25 26" />
        <path pathLength="1" d="M43 20Q49 17 56 17M43 27Q48 25 52 24" />
      </g>
    </svg>
  </div>
</template>

<style scoped>
.opening-book {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  margin-bottom: 12px;
  color: var(--accent);
}
.opening-book::before, .opening-book::after {
  content: "";
  width: min(16vw, 112px);
  height: 1px;
  background: linear-gradient(90deg, transparent, currentColor);
  opacity: .5;
  transform-origin: right;
}
.opening-book::after { background: linear-gradient(90deg, currentColor, transparent); transform-origin: left; }
.left { fill: var(--wash); color: var(--sky); }
.right { fill: var(--violet-wash); color: var(--indigo); }
.leaf { transform-origin: center; }
@media (prefers-reduced-motion: no-preference) {
  .opening-book::before, .opening-book::after { animation: rule-in .65s .24s ease-out backwards; }
  .left { animation: open-left .64s cubic-bezier(.2,.8,.25,1) backwards; }
  .right { animation: open-right .64s cubic-bezier(.2,.8,.25,1) backwards; }
  .cover, .writing { stroke-dasharray: 1; animation: draw .54s .12s ease-out backwards; }
  .writing { animation-delay: .48s; }
}
@keyframes open-left { from { transform: perspective(110px) rotateY(88deg); } }
@keyframes open-right { from { transform: perspective(110px) rotateY(-88deg); } }
@keyframes draw { from { stroke-dashoffset: 1; } }
@keyframes rule-in { from { scale: 0 1; opacity: 0; } }
</style>

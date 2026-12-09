<script setup>
import { computed } from 'vue'

/**
 * 纯 CSS 绘制的简易笔墨示意图：线条疏密、点簇分布、留白比例。
 * 不依赖外部图片；所有位置由编号确定，切换时不闪烁。
 */
const props = defineProps({
  seed: { type: [String, Number], default: 1 },
  density: { type: [String, Number], default: 50 },
  dots: { type: [String, Number], default: 30 },
  whitespace: { type: [String, Number], default: 40 }
})

function clamp(v, min, max) {
  const n = Number(v)
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min
}

function pseudo(seed, i, salt) {
  const s = String(seed) + '|' + i + '|' + salt
  let h = 2166136261
  for (let k = 0; k < s.length; k++) {
    h ^= s.charCodeAt(k)
    h = Math.imul(h, 16777619)
  }
  return ((h >>> 0) % 10000) / 10000
}

const lineCount = computed(() => Math.round(clamp(props.density, 0, 100) / 100 * 22) + 2)
const dotCount = computed(() => Math.round(clamp(props.dots, 0, 100) / 100 * 60) + 4)

const lines = computed(() =>
  Array.from({ length: lineCount.value }, (_, i) => {
    const t = pseudo(props.seed, i, 'line')
    const lean = (t - 0.5) * 26
    const opacity = 0.25 + pseudo(props.seed, i, 'op') * 0.55
    const thickness = 1 + pseudo(props.seed, i, 'wt') * 2.5
    const top = 6 + pseudo(props.seed, i, 'top') * 8
    const height = 70 + pseudo(props.seed, i, 'h') * 24
    const left = 12 + (i / Math.max(lineCount.value - 1, 1)) * 76
    return {
      left: left + '%',
      top: top + '%',
      height: height + '%',
      transform: `rotate(${lean}deg)`,
      opacity,
      heightPx: thickness
    }
  })
)

const dotClusters = computed(() =>
  Array.from({ length: dotCount.value }, (_, i) => {
    const x = pseudo(props.seed, i, 'x')
    const y = pseudo(props.seed, i, 'y')
    const size = 1.5 + pseudo(props.seed, i, 's') * 4
    const opacity = 0.3 + pseudo(props.seed, i, 'o') * 0.5
    return {
      left: (8 + x * 84) + '%',
      top: (10 + y * 80) + '%',
      width: size + 'px',
      height: size + 'px',
      opacity
    }
  })
)

/** 留白比例：用一个不绘制内容的区域表达，比例越高空白越大 */
const blankStyle = computed(() => {
  const ratio = clamp(props.whitespace, 0, 100) / 100
  const w = 20 + ratio * 55
  const h = 18 + ratio * 50
  return {
    left: (10 + (1 - ratio) * 18) + '%',
    top: (10 + (1 - ratio) * 22) + '%',
    width: w + '%',
    height: h + '%'
  }
})
</script>

<template>
  <div class="sketch" role="img" aria-label="笔墨示意图形：线条疏密、点簇分布与留白比例">
    <div class="paper-grain"></div>
    <div class="blank-area" :style="blankStyle"></div>
    <span
      v-for="(l, i) in lines"
      :key="'l' + i"
      class="ink-line"
      :style="{ left: l.left, top: l.top, height: l.height, transform: l.transform, opacity: l.opacity, width: l.heightPx + 'px' }"
    ></span>
    <span
      v-for="(d, i) in dots"
      :key="'d' + i"
      class="ink-dot"
      :style="{ left: d.left, top: d.top, width: d.width, height: d.height, opacity: d.opacity }"
    ></span>
    <div class="seal">墨</div>
  </div>
</template>

<style scoped>
.sketch {
  position: relative;
  width: 100%;
  aspect-ratio: 3 / 4;
  max-height: 520px;
  overflow: hidden;
  background: #f5f0e6;
  border: 10px solid #efe7d8;
  box-shadow: var(--shadow-card);
}

.paper-grain {
  position: absolute;
  inset: 0;
  background-image: repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(140, 120, 90, 0.03) 3px, rgba(140, 120, 90, 0.03) 4px);
  pointer-events: none;
}

.blank-area {
  position: absolute;
  background: rgba(245, 240, 230, 0.92);
  border-radius: 40%;
  pointer-events: none;
}

.ink-line {
  position: absolute;
  display: block;
  background: linear-gradient(to bottom, rgba(31, 35, 40, 0.85), rgba(31, 35, 40, 0.15));
  border-radius: 40%;
  transform-origin: top center;
}

.ink-dot {
  position: absolute;
  display: block;
  border-radius: 50%;
  background: #2a2e33;
}

.seal {
  position: absolute;
  right: 6%;
  bottom: 5%;
  width: 26px;
  height: 26px;
  display: grid;
  place-items: center;
  font-family: var(--font-serif);
  font-size: 13px;
  color: #fff;
  background: var(--color-accent);
  border-radius: 3px;
  opacity: 0.85;
}
</style>

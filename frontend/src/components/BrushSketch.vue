<script setup>
import { computed } from 'vue'

/**
 * 笔墨示意图：纯 CSS 绘制，不依赖外部图片。
 * 按图式类型（皴法 / 点苔 / 留白 / 综合）匹配不同笔触形态，
 * 表现线条疏密、点簇分布、留白比例与墨色浓淡、飞白。
 * 所有位置由编号确定，切换图式时不闪烁。
 */
const props = defineProps({
  seed: { type: [String, Number], default: 1 },
  density: { type: [String, Number], default: 50 },
  dots: { type: [String, Number], default: 30 },
  whitespace: { type: [String, Number], default: 40 },
  kind: { type: String, default: 'auto' }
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

/** 图式类型：由外部按名称推断后传入；auto 时按参数大致判断 */
const styleKind = computed(() => {
  if (props.kind && props.kind !== 'auto') return props.kind
  const d = clamp(props.density, 0, 100)
  const t = clamp(props.dots, 0, 100)
  const w = clamp(props.whitespace, 0, 100)
  if (w > 65) return 'blank'
  if (t > d) return 'dot'
  return 'cun'
})

// 不同图式下线条与点簇的数量权重
const lineWeight = computed(() => {
  if (styleKind.value === 'dot') return 0.25
  if (styleKind.value === 'blank') return 0.4
  return 1
})
const dotWeight = computed(() => {
  if (styleKind.value === 'dot') return 1.6
  if (styleKind.value === 'cun') return 0.5
  return 1
})

const lineCount = computed(() => Math.round(clamp(props.density, 0, 100) / 100 * 24 * lineWeight.value) + 2)
const dotCount = computed(() => Math.round(clamp(props.dots, 0, 100) / 100 * 70 * dotWeight.value) + 4)

/** 皴法线条：分组批扫，同组倾斜一致，墨色由浓到淡，部分带飞白 */
const lines = computed(() => {
  const groups = Math.max(2, Math.round(lineCount.value / 5))
  return Array.from({ length: lineCount.value }, (_, i) => {
    const g = i % groups
    const baseLean = (pseudo(props.seed, g, 'group') - 0.5) * 30
    const lean = baseLean + (pseudo(props.seed, i, 'line') - 0.5) * 8
    const tone = pseudo(props.seed, i, 'tone') // 墨色浓淡
    const opacity = 0.2 + tone * 0.6
    const thickness = 1 + tone * 3
    const top = 5 + pseudo(props.seed, i, 'top') * 10
    const height = 64 + pseudo(props.seed, i, 'h') * 28
    const left = 10 + (i / Math.max(lineCount.value - 1, 1)) * 80
    const flyWhite = pseudo(props.seed, i, 'fly') > 0.62 // 飞白笔
    return {
      left: left + '%',
      top: top + '%',
      height: height + '%',
      transform: `rotate(${lean}deg)`,
      opacity,
      width: thickness + 'px',
      flyWhite
    }
  })
})

/** 点簇（苔点）：大小、浓淡、聚散均不同 */
const dotClusters = computed(() => {
  const cx = 0.35 + pseudo(props.seed, 0, 'cx') * 0.3
  const cy = 0.4 + pseudo(props.seed, 0, 'cy') * 0.3
  return Array.from({ length: dotCount.value }, (_, i) => {
    const clustered = pseudo(props.seed, i, 'cluster') > 0.45
    const rx = clustered ? cx + (pseudo(props.seed, i, 'x') - 0.5) * 0.34 : pseudo(props.seed, i, 'x')
    const ry = clustered ? cy + (pseudo(props.seed, i, 'y') - 0.5) * 0.34 : pseudo(props.seed, i, 'y')
    const size = 1.5 + pseudo(props.seed, i, 's') * 5
    const opacity = 0.28 + pseudo(props.seed, i, 'o') * 0.6
    return {
      left: clamp(rx * 100, 6, 94) + '%',
      top: clamp(ry * 100, 6, 94) + '%',
      width: size + 'px',
      height: size + 'px',
      opacity
    }
  })
})

/** 留白区域：比例越高，空白越大、墨色越淡 */
const blankStyle = computed(() => {
  const ratio = clamp(props.whitespace, 0, 100) / 100
  const w = 22 + ratio * 58
  const h = 18 + ratio * 52
  return {
    left: (8 + (1 - ratio) * 20) + '%',
    top: (10 + (1 - ratio) * 24) + '%',
    width: w + '%',
    height: h + '%'
  }
})

const sealText = computed(() => (styleKind.value === 'dot' ? '苔' : styleKind.value === 'blank' ? '白' : '墨'))
</script>

<template>
  <div class="sketch" :class="'kind-' + styleKind" role="img" aria-label="笔墨示意图形：线条疏密、点簇分布、留白比例与墨色浓淡">
    <div class="paper-grain"></div>
    <div class="wash wash-a"></div>
    <div class="wash wash-b"></div>

    <span
      v-for="(l, i) in lines"
      :key="'l' + i"
      class="ink-line"
      :class="{ 'fly-white': l.flyWhite }"
      :style="{ left: l.left, top: l.top, height: l.height, transform: l.transform, opacity: l.opacity, width: l.width }"
    ></span>

    <span
      v-for="(d, i) in dotClusters"
      :key="'d' + i"
      class="ink-dot"
      :style="{ left: d.left, top: d.top, width: d.width, height: d.height, opacity: d.opacity }"
    ></span>

    <div class="blank-area" :style="blankStyle"></div>
    <div class="seal">{{ sealText }}</div>
    <div class="inscription" aria-hidden="true">笔墨</div>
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

/* 淡墨晕染，营造墨色层次 */
.wash {
  position: absolute;
  border-radius: 50%;
  filter: blur(18px);
  pointer-events: none;
}
.wash-a {
  width: 60%;
  height: 45%;
  left: 8%;
  top: 14%;
  background: rgba(60, 66, 72, 0.06);
}
.wash-b {
  width: 50%;
  height: 40%;
  right: 6%;
  bottom: 12%;
  background: rgba(90, 74, 55, 0.05);
}

.ink-line {
  position: absolute;
  display: block;
  background: linear-gradient(to bottom, rgba(28, 32, 37, 0.9), rgba(28, 32, 37, 0.08));
  border-radius: 46%;
  transform-origin: top center;
}

/* 飞白：笔锋断续，中段留丝 */
.ink-line.fly-white {
  background: repeating-linear-gradient(
    to bottom,
    rgba(28, 32, 37, 0.85) 0,
    rgba(28, 32, 37, 0.85) 3px,
    rgba(28, 32, 37, 0.06) 3px,
    rgba(28, 32, 37, 0.06) 6px
  );
}

.ink-dot {
  position: absolute;
  display: block;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #4a4f55, #20242a 70%);
}

.blank-area {
  position: absolute;
  background: rgba(245, 240, 230, 0.94);
  border-radius: 42%;
  pointer-events: none;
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
  opacity: 0.88;
}

.inscription {
  position: absolute;
  left: 5%;
  top: 6%;
  writing-mode: vertical-rl;
  font-family: var(--font-serif);
  font-size: 12px;
  letter-spacing: 3px;
  color: rgba(31, 35, 40, 0.45);
}

/* 点苔型：弱化长线，突出苔点聚簇 */
.kind-dot .ink-line { opacity: 0.5; }

/* 留白型：整体墨色更淡，强化留白意境 */
.kind-blank .ink-line { opacity: 0.55; }
.kind-blank .ink-dot { opacity: 0.5; }
</style>

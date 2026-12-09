<script setup>
import { computed } from 'vue'

/**
 * 笔墨示意图：纯 SVG 绘制的一幅水墨山水小品，不依赖外部图片。
 * 由「远山 / 中山 / 皴纹 / 苔点 / 流云 / 近坡 / 树木 / 飞鸟 / 题款印章」分层构成，
 * 参数（疏密、点簇、留白）与图式类型驱动画面，位置按 seed 确定性生成，切换不闪烁。
 */
const props = defineProps({
  seed: { type: [String, Number], default: 1 },
  density: { type: [String, Number], default: 50 },
  dots: { type: [String, Number], default: 30 },
  whitespace: { type: [String, Number], default: 40 },
  kind: { type: String, default: 'auto' }
})

// 组件实例唯一 id，避免全屏时两个实例的 SVG defs 冲突
let _seq = 0
const uid = `bs${Date.now().toString(36)}${++_seq}`

function clamp(v, lo, hi) {
  const n = Number(v)
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo
}

/** 确定性伪随机：同一 seed 每次渲染位置一致 */
function pseudo(i, salt) {
  const s = String(props.seed) + '|' + i + '|' + salt
  let h = 2166136261
  for (let k = 0; k < s.length; k++) {
    h ^= s.charCodeAt(k)
    h = Math.imul(h, 16777619)
  }
  return ((h >>> 0) % 10000) / 10000
}

const styleKind = computed(() => {
  if (props.kind && props.kind !== 'auto') return props.kind
  const w = clamp(props.whitespace, 0, 100)
  const d = clamp(props.dots, 0, 100)
  if (w > 68) return 'blank'
  if (d > 52) return 'dot'
  return 'cun'
})

/** 皴纹：疏密由 density 决定；米点型为横向点笔，留白型更疏淡 */
const strokes = computed(() => {
  const k = styleKind.value
  const n = k === 'blank'
    ? Math.round(clamp(props.density, 0, 100) / 100 * 18) + 6
    : Math.round(clamp(props.density, 0, 100) / 100 * 42) + 12
  return Array.from({ length: n }, (_, i) => {
    const x = 20 + pseudo(i, 'x') * 280
    const y = 205 + pseudo(i, 'y') * 110
    const len = (k === 'dot' ? 5 : 18) + pseudo(i, 'len') * (k === 'dot' ? 9 : 46)
    const lean = k === 'dot' ? 0 : (k === 'blank' ? -8 : -20) + pseudo(i, 'lean') * (k === 'blank' ? 16 : 40)
    return {
      x1: x, y1: y,
      x2: x + lean,
      y2: Math.min(y + len, 356),
      w: 0.5 + pseudo(i, 'w') * 1.7,
      o: 0.14 + pseudo(i, 'o') * 0.48
    }
  })
})

/** 苔点：聚散、大小、浓淡各异 */
const dots = computed(() => {
  const k = styleKind.value
  const base = k === 'dot' ? 90 : k === 'blank' ? 20 : 45
  const n = Math.round(clamp(props.dots, 0, 100) / 100 * base) + 6
  const cx = 0.35 + pseudo(0, 'cx') * 0.3
  return Array.from({ length: n }, (_, i) => {
    const clustered = pseudo(i, 'cluster') > 0.45
    const rx = clustered ? cx + (pseudo(i, 'dx') - 0.5) * 0.5 : 0.08 + pseudo(i, 'dx') * 0.84
    return {
      cx: clamp(rx * 320, 16, 304),
      cy: 244 + clamp(pseudo(i, 'dy'), 0, 1) * 104,
      r: 0.9 + pseudo(i, 'dr') * 2.3,
      o: 0.22 + pseudo(i, 'do') * 0.5
    }
  })
})

/** 树木：近坡上的几株小写意树 */
const trees = computed(() => Array.from({ length: 3 }, (_, i) => ({
  x: 58 + pseudo(i, 'tx') * 204,
  y: 352 + pseudo(i, 'ty') * 14,
  h: 26 + pseudo(i, 'th') * 26
})))

/** 飞鸟：远景一二点，增加生机 */
const birds = computed(() => Array.from({ length: 3 }, (_, i) => ({
  x: 176 + pseudo(i, 'bx') * 92,
  y: 92 + pseudo(i, 'by') * 46,
  s: 0.65 + pseudo(i, 'bs') * 0.6
})))

const sealText = computed(() => (styleKind.value === 'blank' ? '禅' : styleKind.value === 'dot' ? '点' : '墨'))
const inscript = computed(() => (styleKind.value === 'blank' ? '留白' : styleKind.value === 'dot' ? '点苔' : '山水'))

const skyFill = computed(() => `url(#${uid}-sky)`)
const mtnFill = computed(() => `url(#${uid}-mtn)`)
const clipUrl = computed(() => `url(#${uid}-clip)`)

const farOpacity = computed(() => (styleKind.value === 'blank' ? 0.07 : 0.16))
const midOpacity = computed(() => (styleKind.value === 'blank' ? 0.2 : 0.42))
const mistWidth = computed(() => 28 + (clamp(props.whitespace, 0, 100) / 100) * 118)
</script>

<template>
  <div class="sketch" :class="'kind-' + styleKind" role="img" :aria-label="`水墨山水示意图：${inscript}`">
    <svg class="scene" viewBox="0 0 320 420" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient :id="uid + '-sky'" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#f8f3e9" />
          <stop offset="100%" stop-color="#eee5d5" />
        </linearGradient>
        <linearGradient :id="uid + '-mtn'" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#545a5e" stop-opacity="0.8" />
          <stop offset="100%" stop-color="#9c968b" stop-opacity="0.12" />
        </linearGradient>
        <clipPath :id="uid + '-clip'">
          <path d="M0,300 C40,250 70,235 105,255 C135,210 165,200 195,245 C225,225 255,240 285,270 C300,285 310,295 320,300 L320,420 L0,420 Z" />
        </clipPath>
      </defs>

      <!-- 宣纸底色 -->
      <rect x="0" y="0" width="320" height="420" :fill="skyFill" />

      <!-- 远山：淡墨 -->
      <path
        d="M0,190 C30,160 55,150 80,165 C110,130 140,120 170,155 C200,135 235,145 260,170 C285,155 305,165 320,175 L320,300 L0,300 Z"
        :fill="mtnFill" :opacity="farOpacity"
      />

      <!-- 中山：主体，带皴纹 -->
      <path
        d="M0,300 C40,250 70,235 105,255 C135,210 165,200 195,245 C225,225 255,240 285,270 C300,285 310,295 320,300 L320,420 L0,420 Z"
        fill="#6b6f72" :opacity="midOpacity"
      />
      <g :clip-path="clipUrl">
        <line
          v-for="(s, i) in strokes" :key="'s' + i"
          :x1="s.x1" :y1="s.y1" :x2="s.x2" :y2="s.y2"
          stroke="#26292c" :stroke-width="s.w" :opacity="s.o" stroke-linecap="round"
        />
      </g>

      <!-- 苔点 -->
      <circle
        v-for="(d, i) in dots" :key="'d' + i"
        :cx="d.cx" :cy="d.cy" :r="d.r" fill="#26292c" :opacity="d.o"
      />

      <!-- 流云留白 -->
      <ellipse cx="160" cy="300" :rx="mistWidth" ry="15" fill="#f8f3e9" opacity="0.72" />
      <ellipse cx="240" cy="208" :rx="mistWidth * 0.55" ry="9" fill="#f8f3e9" opacity="0.5" />

      <!-- 近坡 -->
      <path
        d="M0,356 C60,326 110,331 160,351 C210,331 260,341 320,366 L320,420 L0,420 Z"
        fill="#474b4e" opacity="0.52"
      />

      <!-- 树木 -->
      <g v-for="(t, i) in trees" :key="'t' + i">
        <line :x1="t.x" :y1="t.y" :x2="t.x" :y2="t.y - t.h" stroke="#2a2c2e" stroke-width="1.7" />
        <line :x1="t.x" :y1="t.y - t.h * 0.55" :x2="t.x - 9" :y2="t.y - t.h * 0.8" stroke="#2a2c2e" stroke-width="1" />
        <line :x1="t.x" :y1="t.y - t.h * 0.6" :x2="t.x + 9" :y2="t.y - t.h * 0.86" stroke="#2a2c2e" stroke-width="1" />
        <circle :cx="t.x - 9" :cy="t.y - t.h * 0.84" r="4" fill="#3a3d40" opacity="0.72" />
        <circle :cx="t.x + 9" :cy="t.y - t.h * 0.9" r="4.6" fill="#3a3d40" opacity="0.72" />
        <circle :cx="t.x" :cy="t.y - t.h" r="5.2" fill="#33373a" opacity="0.78" />
      </g>

      <!-- 飞鸟 -->
      <g
        v-for="(b, i) in birds" :key="'b' + i"
        :transform="`translate(${b.x},${b.y}) scale(${b.s})`"
        fill="none" stroke="#4a4d50" stroke-width="1" opacity="0.48"
      >
        <path d="M0,0 q4,-3 8,0 q4,-3 8,0" />
      </g>
    </svg>

    <div class="inscription" aria-hidden="true">{{ inscript }}</div>
    <div class="seal" aria-hidden="true">{{ sealText }}</div>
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

.scene {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}

.inscription {
  position: absolute;
  left: 5%;
  top: 6%;
  writing-mode: vertical-rl;
  font-family: var(--font-serif);
  font-size: 14px;
  letter-spacing: 4px;
  color: rgba(31, 35, 40, 0.5);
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

/* 留白型：整体更淡，更显空灵 */
.kind-blank .scene { filter: saturate(0.75); }
</style>

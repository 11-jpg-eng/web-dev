<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'

/**
 * 笔法跟练 · 迷你运笔板
 * ------------------------------------------------------------------
 * 替代原来的“点三下打勾”假练习：给一条当前笔法的引导线，亲手描一笔，
 * 系统把这一笔分成“起 / 行 / 收”三段，分别诊断哪段贴合了引导线，
 * 贴合的段落亮起对应要点。必须真画才算练到，做到几段就点亮几个要点。
 * 与描红跟画的区别：这里练的是单个笔法的起行收动作，描红是对著名作描整笔。
 *
 * 引导线可点击：点一下笔迹自动沿引导线运笔一遍（示范），起/行/收依次
 * 点亮，帮学员建立“线的哪一段 = 哪个要点”的对应。示范只是看，不计入完成。
 */
const props = defineProps({
  brushInfo: { type: Object, default: null }, // { name, steps, note }
  seed: { type: [String, Number], default: 15 }
})
const emit = defineEmits(['result'])

const W = 320, H = 140
const canvasRef = ref(null)
const drawing = ref(false)
const points = ref([])
const downPoint = ref(null)
const covered = ref([false, false, false])
const hasTried = ref(false)

// 示范状态
const demoing = ref(false)
const demoSeg = ref(-1) // 示范走到第几段：0/1/2
let demoTimer = null
let demoHoldTimer = null

const PATHS = {
  '中锋': 'M160,126 C156,92 158,56 164,18',
  '侧锋': 'M36,74 C104,54 214,54 284,74',
  '皴法': 'M52,118 C100,84 140,92 186,54 C214,32 250,36 276,24',
  '点苔': 'M80,72 L92,72 M132,60 L146,60 M184,74 L198,74 M236,58 L250,58 M156,96 L168,96',
  '渲染': 'M68,72 C108,40 212,40 252,72 C212,104 108,104 68,72 Z',
  '浓墨': 'M76,92 C116,42 204,42 244,92 C204,122 116,122 76,92 Z',
  '勾勒': 'M48,112 C88,28 232,28 272,112',
  '留白': 'M62,38 L258,38 L258,102 L62,102 Z'
}
const guidePath = computed(() => PATHS[props.brushInfo?.name] || PATHS['中锋'])
// 缓存引导线采样点：路径只在换笔法时才变，不必在每次落笔/收笔时重复建 DOM 采样
const cachedGuidePts = ref([])
watch(guidePath, (d) => { cachedGuidePts.value = samplePath(d) }, { immediate: true })
const steps = computed(() => props.brushInfo?.steps || ['藏锋起笔', '笔锋居中行', '回锋收笔'])
const doneCount = computed(() => covered.value.filter(Boolean).length)
const showGuide = ref(true) // 引导线开关：可隐藏，凭记忆自己描

const feedback = computed(() => {
  if (demoing.value) return '看这笔怎么走：起笔 → 行笔 → 收笔，三段依次点亮'
  if (!hasTried.value) return showGuide.value
    ? '点一下引导线看运笔示范，再从起点自己描一笔'
    : '引导线已隐藏，凭记忆从起点描一笔，描完照样能看做到几段'
  if (doneCount.value === 3) return '起、行、收都到位，这一笔练扎实了'
  if (doneCount.value === 2) return '两点做到，再看哪一段没跟上，重描一次'
  return '先看清引导线，从起点顺着慢慢描一遍'
})

function clearCanvas() {
  const c = canvasRef.value
  if (!c) return
  const ctx = c.getContext('2d')
  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = '#faf6ee'
  ctx.fillRect(0, 0, W, H)
}

/** 把引导线采样成点，供分段诊断与示范 */
function samplePath(d, n = 60) {
  try {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0')
    svg.style.position = 'absolute'; svg.style.opacity = '0'
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    path.setAttribute('d', d)
    svg.appendChild(path); document.body.appendChild(svg)
    const len = path.getTotalLength()
    const pts = []
    for (let i = 0; i <= n; i++) {
      const p = path.getPointAtLength((len * i) / n)
      pts.push([p.x, p.y])
    }
    document.body.removeChild(svg)
    return pts
  } catch (e) { return [] }
}

function pointOf(e) {
  const r = canvasRef.value.getBoundingClientRect()
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }
}

/** 点引导线：笔迹自动沿引导线运笔一遍，起/行/收依次点亮 */
function playDemo() {
  if (demoing.value) return
  const guide = cachedGuidePts.value
  if (!guide.length) return
  stopDemo()
  demoing.value = true
  demoSeg.value = -1
  clearCanvas()
  emit('draw')
  const seg = Math.floor(guide.length / 3)
  let i = 0
  demoTimer = setInterval(() => {
    i += 1
    if (i >= guide.length) {
      clearInterval(demoTimer); demoTimer = null
      demoSeg.value = 2
      demoHoldTimer = setTimeout(() => {
        demoing.value = false
        demoSeg.value = -1
        clearCanvas()
      }, 550)
      return
    }
    const ctx = canvasRef.value?.getContext('2d')
    if (ctx) {
      const prev = guide[i - 1], cur = guide[i]
      ctx.strokeStyle = '#2b2b2b'
      ctx.lineWidth = 6
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.beginPath()
      ctx.moveTo(prev[0], prev[1])
      ctx.lineTo(cur[0], cur[1])
      ctx.stroke()
    }
    demoSeg.value = Math.min(2, Math.floor(i / seg))
  }, 26)
}

function stopDemo() {
  if (demoTimer) { clearInterval(demoTimer); demoTimer = null }
  if (demoHoldTimer) { clearTimeout(demoHoldTimer); demoHoldTimer = null }
  demoing.value = false
  demoSeg.value = -1
}
onUnmounted(stopDemo)

// 切换步骤/笔法：彻底重置，避免旧示范定时器、旧笔迹、旧要点残留导致卡顿与错乱
watch(() => props.brushInfo?.name, () => {
  stopDemo()
  drawing.value = false
  covered.value = [false, false, false]
  hasTried.value = false
  points.value = []
  downPoint.value = null
  clearCanvas()
  emit('result', { count: 0, covered: [false, false, false] })
})

// 引导线开关：隐藏时不影响判分（判分仍按真实引导线采样），只改变是否显示参考线
function toggleGuide() { showGuide.value = !showGuide.value }

function onDown(e) {
  if (demoing.value) stopDemo()
  drawing.value = true
  downPoint.value = pointOf(e)
  points.value = [downPoint.value]
  clearCanvas()
  emit('draw')
}
function onMove(e) {
  if (!drawing.value) return
  const p = pointOf(e)
  const prev = points.value[points.value.length - 1]
  points.value.push(p)
  const ctx = canvasRef.value.getContext('2d')
  ctx.strokeStyle = '#2b2b2b'
  ctx.lineWidth = 6
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(prev.x, prev.y)
  ctx.lineTo(p.x, p.y)
  ctx.stroke()
}
function onUp() {
  if (!drawing.value) return
  drawing.value = false
  const start = downPoint.value
  const end = points.value[points.value.length - 1]
  const moved = start && end ? Math.hypot(end.x - start.x, end.y - start.y) : 0
  // 轻点引导线（几乎没拖动）= 看运笔示范，不计入练习
  if (!hasTried.value && moved < 8 && start) {
    const near = cachedGuidePts.value.some(([gx, gy]) => Math.hypot(start.x - gx, start.y - gy) < 24)
    if (near) { playDemo(); return }
  }
  if (points.value.length < 2) return
  hasTried.value = true
  // 把引导线均分三段，各看落笔点是否覆盖到
  const g = cachedGuidePts.value
  const seg = Math.floor(g.length / 3)
  const next = [0, 1, 2].map((i) => {
    const part = g.slice(i * seg, (i + 1) * seg)
    if (!part.length) return false
    const hit = part.filter(([gx, gy]) => points.value.some((p) => Math.hypot(p.x - gx, p.y - gy) < 20)).length
    return hit / part.length >= 0.32
  })
  covered.value = next
  emit('result', { count: next.filter(Boolean).length, covered: next })
}
function redo() {
  stopDemo()
  covered.value = [false, false, false]
  hasTried.value = false
  points.value = []
  clearCanvas()
  emit('result', { count: 0, covered: [false, false, false] })
}
</script>

<template>
  <div class="brush-follow">
    <div class="bf-head">
      <span class="bf-badge">笔法跟练</span>
      <b>{{ brushInfo?.name || '中锋' }}</b>
      <span class="bf-count">{{ doneCount }}/3 做到</span>
    </div>
    <p class="bf-note">{{ brushInfo?.note || '正锋直下，线圆劲而有骨。' }}</p>

    <div class="bf-stage">
      <canvas
        ref="canvasRef" :width="W" :height="H"
        class="bf-canvas"
        @pointerdown="onDown" @pointermove="onMove"
        @pointerup="onUp" @pointerleave="onUp"
      ></canvas>
      <svg class="bf-guide" viewBox="0 0 320 140" preserveAspectRatio="none">
        <path v-if="showGuide && !hasTried && !demoing" :d="guidePath" class="bf-guide-line" />
      </svg>
      <span v-if="!hasTried && !demoing" class="bf-tip">
        {{ showGuide ? '点引导线看运笔 · 再从起点自己描' : '引导线已隐藏 · 凭记忆从起点描一笔' }}
      </span>
    </div>

    <div class="bf-steps">
      <span
        v-for="(s, i) in steps" :key="i" class="bf-step"
        :class="{ on: covered[i], preview: demoing && demoSeg >= i }"
      ><i>{{ covered[i] ? '✓' : (demoing && demoSeg >= i ? '▶' : i + 1) }}</i>{{ s }}</span>
    </div>
    <p class="bf-feedback" :class="{ all: doneCount === 3 }">{{ feedback }}</p>
    <div class="bf-actions">
      <button type="button" class="bf-toggle" :class="{ on: showGuide }" @click="toggleGuide">
        {{ showGuide ? '◉ 引导线：显示' : '○ 引导线：隐藏' }}
      </button>
      <button type="button" class="bf-redo" @click="redo">重画一笔</button>
    </div>
  </div>
</template>

<style scoped>
.brush-follow { background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: 14px 16px; margin-bottom: 16px; }
.bf-head { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
.bf-badge { font-size: 11px; color: #fff; background: #4a7a4a; border-radius: 999px; padding: 2px 9px; }
.bf-head b { font-family: var(--font-serif); font-size: 15px; color: var(--color-ink); }
.bf-count { margin-left: auto; font-size: 11px; color: var(--color-muted); }
.bf-note { font-size: 12px; color: var(--color-ink-light); margin: 0 0 10px; }
.bf-stage { position: relative; aspect-ratio: 320 / 140; border: 1px solid #d9cbb0; border-radius: var(--radius-sm); overflow: hidden; background: #faf6ee; }
.bf-guide { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 2; }
.bf-guide-line { fill: none; stroke: #c9bb9f; stroke-width: 3; stroke-dasharray: 6 6; stroke-linecap: round; }
.bf-canvas { position: absolute; inset: 0; width: 100%; height: 100%; touch-action: none; cursor: pointer; z-index: 1; }
.bf-tip { position: absolute; left: 50%; bottom: 6px; transform: translateX(-50%); font-size: 11px; color: #b9ae9a; pointer-events: none; z-index: 3; }
.bf-steps { display: flex; gap: 8px; flex-wrap: wrap; margin: 12px 0 8px; }
.bf-step { display: inline-flex; align-items: center; gap: 5px; border: 1px solid var(--color-line); color: var(--color-muted); border-radius: 999px; padding: 4px 11px 4px 4px; font-size: 12px; transition: all .2s; }
.bf-step i { display: inline-grid; place-items: center; width: 18px; height: 18px; border-radius: 50%; background: var(--color-card); border: 1px solid var(--color-line); font-size: 10px; font-style: normal; }
.bf-step.on { border-color: #4a7a4a; color: #3d6b3d; background: #eef5ee; }
.bf-step.on i { background: #4a7a4a; color: #fff; border-color: #4a7a4a; }
.bf-step.preview { border-color: #b07d2b; color: #a8791f; background: #faf3e2; }
.bf-step.preview i { background: #b07d2b; color: #fff; border-color: #b07d2b; }
.bf-feedback { font-size: 12px; color: var(--color-ink-light); margin: 0 0 10px; line-height: 1.6; }
.bf-feedback.all { color: #a83b2f; font-weight: 600; font-family: var(--font-serif); }
.bf-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.bf-redo, .bf-toggle { border: 1px solid var(--color-line); background: var(--color-card); color: var(--color-ink-light); border-radius: var(--radius-sm); padding: 6px 14px; font-size: 12px; cursor: pointer; }
.bf-redo:hover { border-color: #4a7a4a; color: #4a7a4a; }
.bf-toggle.on { border-color: #4a7a4a; color: #3d6b3d; background: #eef5ee; }
.bf-toggle:hover { border-color: #4a7a4a; }
</style>

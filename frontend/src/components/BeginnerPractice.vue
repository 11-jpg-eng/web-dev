<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'

/**
 * 新手入门练习 · 毛笔勾画 + 点染上色
 * ------------------------------------------------------------------
 * 面向第一次拿笔的人，不考笔法术语，只做两件最基础的事：
 *   1. 毛笔勾画：按住沿虚线慢慢走，笔迹随速度有粗细（慢粗快细），
 *      系统按三段给宽松的贴合反馈，支持看示范、隐藏引导线、重画。
 *   2. 点染上色：在形状里点一下或轻轻扫，半透明墨色层层叠深，
 *      可选淡墨/浓墨/花青/胭脂，达到 6 次点染即完成。
 * 事件：
 *   outline-result { count, covered } -> 计入原有「跟练」判分
 *   wash-result    { count }          -> 计入原有「拼画」判分
 *   draw                              -> 标记已落笔
 */
const props = defineProps({
  kind: { type: String, default: 'bamboo' },
  seed: { type: [String, Number], default: 15 }
})
const emit = defineEmits(['outline-result', 'wash-result', 'draw'])

const W = 320, H = 180
const mode = ref('outline') // outline | wash
const outlineCanvas = ref(null)
const washCanvas = ref(null)

/* ===== 按画科给出最简单的轮廓与填色区域 ===== */
const SHAPES = {
  bamboo: {
    outline: 'M62 154 Q104 104 124 48 M124 48 Q166 34 206 50 M104 116 Q146 94 186 104',
    fill: 'M62 112 Q112 56 154 82 Q122 128 62 112 Z M142 88 Q196 40 254 66 Q206 116 142 88 Z M90 144 Q140 104 202 128 Q154 168 90 144 Z',
    name: '竹叶'
  },
  plum: {
    outline: 'M56 152 Q118 120 158 92 Q200 66 258 44 M158 92 Q148 58 160 30 M158 92 Q188 96 214 120',
    fill: 'M160 30 C140 8 180 8 160 30 C192 16 198 52 160 30 C192 60 148 78 160 30 C122 60 122 16 160 30 Z M214 120 C196 100 228 98 214 120 C238 108 240 140 214 120 C236 144 200 154 214 120 C186 142 188 108 214 120 Z',
    name: '梅花'
  },
  landscape: {
    outline: 'M26 148 L90 66 L132 108 L192 40 L252 116 L294 148',
    fill: 'M20 154 L90 66 L132 108 L192 40 L252 116 L300 154 Z',
    name: '山峦'
  },
  figure: {
    outline: 'M126 52 Q160 28 194 52 L232 150 L88 150 Z M160 28 C148 14 172 14 160 28',
    fill: 'M126 52 Q160 28 194 52 L232 150 L88 150 Z',
    name: '衣袍'
  }
}
const shape = computed(() => SHAPES[props.kind] || SHAPES.bamboo)

/* ===== 毛笔勾画 ===== */
const outlinePts = ref([])
const covered = ref([false, false, false])
const showGuide = ref(true)
const drawing = ref(false)
const lastPoint = ref(null)
const lastTime = ref(0)
const outlineTried = ref(false)
const demoing = ref(false)
let demoTimer = null
let demoHold = null

function samplePath(d, n = 72) {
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
  } catch (_) { return [] }
}
watch(() => shape.value.outline, (d) => { outlinePts.value = samplePath(d) }, { immediate: true })
const outlineSubs = computed(() => shape.value.outline.split(/(?=M)/).map(s => s.trim()).filter(Boolean))
// 三条独立笔画时按笔画对应「起/行/收」三段；单条连续线时按长度三等分
const outlineGroups = computed(() => {
  const subs = outlineSubs.value
  if (subs.length === 3) return subs.map(d => samplePath(d, 26))
  const g = outlinePts.value
  const seg = Math.floor(g.length / 3)
  return [0, 1, 2].map(i => g.slice(i * seg, (i + 1) * seg))
})

const doneCount = computed(() => covered.value.filter(Boolean).length)
const fitRate = computed(() => {
  if (!outlinePts.value.length || !outlineTried.value) return 0
  const g = outlinePts.value
  const hit = g.filter(([gx, gy]) => drawPoints.value.some(p => Math.hypot(p.x - gx, p.y - gy) < 34)).length
  return Math.round((hit / g.length) * 100)
})
const drawPoints = ref([])

function clearOutline() {
  const c = outlineCanvas.value
  if (!c) return
  const ctx = c.getContext('2d')
  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = '#faf6ee'
  ctx.fillRect(0, 0, W, H)
}
function posOf(e, canvas) {
  const r = canvas.getBoundingClientRect()
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }
}
function brushStroke(ctx, a, b, speed) {
  // 慢笔粗、快笔细，模拟毛笔提按
  const width = Math.max(3, Math.min(9.5, 9.5 - speed * 0.42))
  ctx.strokeStyle = '#2b2b2b'
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(a.x, a.y)
  ctx.lineTo(b.x, b.y)
  ctx.stroke()
}
function stopDemo() {
  if (demoTimer) { clearInterval(demoTimer); demoTimer = null }
  if (demoHold) { clearTimeout(demoHold); demoHold = null }
  demoing.value = false
}
function playOutlineDemo() {
  const subs = outlineSubs.value
  if (!subs.length || demoing.value) return
  stopDemo()
  demoing.value = true
  clearOutline()
  // 逐条子路径运笔，笔与笔之间抬笔，不连直线
  const seq = subs.flatMap((d, si) => samplePath(d, 24).map((p, i) => ({ p, brk: i === 0 && si > 0 })))
  let i = 1
  demoTimer = setInterval(() => {
    if (i >= seq.length) {
      clearInterval(demoTimer); demoTimer = null
      demoHold = setTimeout(() => { demoing.value = false; clearOutline() }, 800)
      return
    }
    const ctx = outlineCanvas.value?.getContext('2d')
    const prev = seq[i - 1], cur = seq[i]
    if (ctx && !cur.brk) brushStroke(ctx, { x: prev.p[0], y: prev.p[1] }, { x: cur.p[0], y: cur.p[1] }, 4)
    i++
  }, 24)
}
let strokeCount = 0
function onOutlineDown(e) {
  if (demoing.value) stopDemo()
  // 画满三笔后再落笔，自动进入新一轮，不清掉本轮已画的三笔
  if (strokeCount >= 3) {
    strokeCount = 0
    drawPoints.value = []
    covered.value = [false, false, false]
    outlineTried.value = false
    clearOutline()
  }
  const c = outlineCanvas.value
  const p = posOf(e, c)
  c.setPointerCapture?.(e.pointerId)
  drawing.value = true
  lastPoint.value = p
  lastTime.value = performance.now()
  drawPoints.value.push(p)
  emit('draw')
}
function onOutlineMove(e) {
  if (!drawing.value || !outlineCanvas.value) return
  const c = outlineCanvas.value
  const p = posOf(e, c)
  const now = performance.now()
  const dt = Math.max(1, now - lastTime.value)
  const speed = Math.hypot(p.x - lastPoint.value.x, p.y - lastPoint.value.y) / dt * 16
  brushStroke(c.getContext('2d'), lastPoint.value, p, speed)
  drawPoints.value.push(p)
  lastPoint.value = p
  lastTime.value = now
}
function onOutlineUp() {
  if (!drawing.value) return
  drawing.value = false
  if (drawPoints.value.length < 3) return
  strokeCount++
  outlineTried.value = true
  const next = outlineGroups.value.map(part => {
    if (!part.length) return false
    const hit = part.filter(([gx, gy]) => drawPoints.value.some(p => Math.hypot(p.x - gx, p.y - gy) < 34)).length
    return hit / part.length >= 0.28
  })
  covered.value = next
  emit('outline-result', { count: next.filter(Boolean).length, covered: next })
}
function resetOutline() {
  stopDemo()
  drawing.value = false
  strokeCount = 0
  drawPoints.value = []
  covered.value = [false, false, false]
  outlineTried.value = false
  clearOutline()
  emit('outline-result', { count: 0, covered: [false, false, false] })
}

const outlineFeedback = computed(() => {
  if (demoing.value) return '看好啦：顺着虚线从起点慢慢走到终点'
  if (!outlineTried.value) return '分三笔，每段顺着虚线从一端描到另一端，走慢一点线条更粗'
  if (doneCount.value === 3) return '三段都勾到了，线条很稳！可以试试点染上色'
  if (doneCount.value >= 1) return `已勾到 ${doneCount.value}/3 段，贴合度 ${fitRate.value}% · 再沿着虚线补一遍更完整`
  return `贴合度 ${fitRate.value}% · 从起点顺着虚线走一遍就好`
})

/* ===== 点染上色 ===== */
const INKS = [
  { name: '淡墨', rgb: '45,50,58', alpha: .18 },
  { name: '浓墨', rgb: '30,34,40', alpha: .3 },
  { name: '花青', rgb: '64,104,132', alpha: .22 },
  { name: '胭脂', rgb: '172,72,68', alpha: .22 }
]
const inkIndex = ref(0)
const ink = computed(() => INKS[inkIndex.value])
const washDots = ref([])
const washDrawing = ref(false)
const WASH_TARGET = 6

function clearWash() {
  const c = washCanvas.value
  if (!c) return
  const ctx = c.getContext('2d')
  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = '#faf6ee'
  ctx.fillRect(0, 0, W, H)
  // 淡底提示形状范围
  ctx.save()
  ctx.fillStyle = 'rgba(140, 75, 62, .06)'
  ctx.fill(new Path2D(shape.value.fill))
  ctx.restore()
}
function dab(x, y) {
  const c = washCanvas.value
  if (!c) return
  const ctx = c.getContext('2d')
  ctx.save()
  ctx.clip(new Path2D(shape.value.fill))
  const r = 26
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, `rgba(${ink.value.rgb},${ink.value.alpha})`)
  g.addColorStop(.55, `rgba(${ink.value.rgb},${ink.value.alpha * .45})`)
  g.addColorStop(1, `rgba(${ink.value.rgb},0)`)
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
  // 隔一定距离才算一次新点染，避免按住拖拽瞬间刷满
  if (!washDots.value.some(d => Math.hypot(d.x - x, d.y - y) < 22)) {
    washDots.value.push({ x, y })
    emit('wash-result', { count: washDots.value.length })
  }
}
function onWashDown(e) {
  const c = washCanvas.value
  const p = posOf(e, c)
  c.setPointerCapture?.(e.pointerId)
  washDrawing.value = true
  dab(p.x, p.y)
  emit('draw')
}
function onWashMove(e) {
  if (!washDrawing.value || !washCanvas.value) return
  const p = posOf(e, washCanvas.value)
  dab(p.x, p.y)
}
function onWashUp() { washDrawing.value = false }
function resetWash() {
  washDots.value = []
  clearWash()
  emit('wash-result', { count: 0 })
}
watch([() => shape.value.fill, inkIndex], () => {
  if (mode.value === 'wash') clearWash()
  else { washDots.value = []; clearWash() }
})
watch(mode, (m) => { if (m === 'wash') { washDots.value = []; clearWash() } })

const washFeedback = computed(() => {
  if (!washDots.value.length) return '在形状里点一下或轻轻扫，墨色会一层层变深'
  if (washDots.value.length >= WASH_TARGET) return '点染完成！浓淡自然，可以换种颜色再叠一叠'
  return `已点染 ${washDots.value.length}/${WASH_TARGET} 处，换个位置继续点`
})

watch(() => props.kind, () => { resetOutline(); resetWash() })
onUnmounted(stopDemo)
defineExpose({ setMode: (m) => { if (m === 'outline' || m === 'wash') mode.value = m } })
</script>

<template>
  <div class="bp">
    <div class="bp-tabs">
      <button type="button" :class="{ on: mode === 'outline' }" @click="mode = 'outline'">
        <span class="bp-no">1</span> 毛笔勾画
      </button>
      <button type="button" :class="{ on: mode === 'wash' }" @click="mode = 'wash'">
        <span class="bp-no">2</span> 点染上色
      </button>
    </div>

    <!-- ===== 1. 毛笔勾画 ===== -->
    <div v-if="mode === 'outline'" class="bp-panel">
      <div class="bp-info">
        <b>勾出{{ shape.name }}的轮廓</b>
        <span>分三笔沿虚线走 · 慢粗快细</span>
      </div>
      <div class="bp-stage">
        <svg class="bp-shape" viewBox="0 0 320 180" preserveAspectRatio="none">
          <path :d="shape.fill" class="bp-fill" />
        </svg>
        <canvas ref="outlineCanvas" :width="W" :height="H" class="bp-canvas"
          @pointerdown="onOutlineDown" @pointermove="onOutlineMove"
          @pointerup="onOutlineUp" @pointercancel="onOutlineUp"></canvas>
        <svg class="bp-guide" viewBox="0 0 320 180" preserveAspectRatio="none">
          <path v-if="showGuide && !outlineTried && !demoing" :d="shape.outline" class="bp-guide-line" />
          <circle v-if="showGuide && !outlineTried && !demoing && outlinePts.length" :cx="outlinePts[0][0]" :cy="outlinePts[0][1]" r="6" class="bp-start" />
        </svg>
        <span v-if="!outlineTried && !demoing" class="bp-hint">顺着虚线，分三笔慢慢勾</span>
      </div>
      <div class="bp-progress">
        <span v-for="(s, i) in ['起笔', '行笔', '收笔']" :key="i" class="bp-chip" :class="{ on: covered[i] }">
          <i>{{ covered[i] ? '✓' : i + 1 }}</i>{{ s }}
        </span>
        <span class="bp-rate">{{ outlineTried ? `贴合 ${fitRate}%` : '未落笔' }}</span>
      </div>
      <p class="bp-feedback">{{ outlineFeedback }}</p>
      <div class="bp-actions">
        <button type="button" @click="playOutlineDemo">▶ 看示范</button>
        <button type="button" :class="{ on: showGuide }" @click="showGuide = !showGuide">
          {{ showGuide ? '◉ 引导线：显示' : '○ 引导线：隐藏' }}
        </button>
        <button type="button" @click="resetOutline">重画</button>
        <button v-if="doneCount === 3" type="button" class="next" @click="mode = 'wash'">去点染上色 →</button>
      </div>
    </div>

    <!-- ===== 2. 点染上色 ===== -->
    <div v-else class="bp-panel">
      <div class="bp-info">
        <b>给{{ shape.name }}点染上色</b>
        <span>点一下加深，轻轻扫开晕染</span>
      </div>
      <div class="bp-stage">
        <canvas ref="washCanvas" :width="W" :height="H" class="bp-canvas"
          @pointerdown="onWashDown" @pointermove="onWashMove"
          @pointerup="onWashUp" @pointercancel="onWashUp"></canvas>
        <span v-if="!washDots.length" class="bp-hint">在浅色形状里点一点</span>
      </div>
      <div class="bp-inks">
        <button v-for="(c, i) in INKS" :key="c.name" type="button" class="bp-ink"
          :class="{ on: inkIndex === i }" @click="inkIndex = i">
          <i :style="{ background: `rgba(${c.rgb},${Math.min(.85, c.alpha * 3)})` }"></i>{{ c.name }}
        </button>
        <span class="bp-rate">{{ Math.min(washDots.length, WASH_TARGET) }} / {{ WASH_TARGET }} 处</span>
      </div>
      <p class="bp-feedback">{{ washFeedback }}</p>
      <div class="bp-actions">
        <button type="button" @click="resetWash">清空重染</button>
        <button v-if="washDots.length >= WASH_TARGET" type="button" class="next" @click="mode = 'outline'">再练勾画 →</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.bp { background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: 14px 16px; margin-bottom: 16px; }
.bp-tabs { display: flex; gap: 8px; margin-bottom: 12px; }
.bp-tabs button { flex: 1; border: 1px solid var(--color-line); background: var(--color-paper); color: var(--color-ink-light); border-radius: var(--radius-sm); padding: 9px 10px; font-size: 14px; font-family: var(--font-serif); cursor: pointer; transition: all .2s; }
.bp-tabs button.on { background: var(--color-accent); border-color: var(--color-accent); color: #fff; font-weight: 600; }
.bp-no { display: inline-grid; place-items: center; width: 18px; height: 18px; border-radius: 50%; border: 1px solid currentColor; font-size: 11px; margin-right: 5px; font-family: sans-serif; }
.bp-info { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 8px; }
.bp-info b { font-family: var(--font-serif); font-size: 15px; color: var(--color-ink); }
.bp-info span { font-size: 12px; color: var(--color-muted); }
.bp-stage { position: relative; aspect-ratio: 320 / 180; border: 1px solid #d9cbb0; border-radius: var(--radius-sm); overflow: hidden; background: #faf6ee; }
.bp-shape, .bp-guide { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.bp-shape { z-index: 1; }
.bp-fill { fill: rgba(140, 75, 62, .05); }
.bp-canvas { position: absolute; inset: 0; width: 100%; height: 100%; touch-action: none; cursor: crosshair; z-index: 2; }
.bp-guide { z-index: 3; }
.bp-guide-line { fill: none; stroke: #b98a76; stroke-width: 3; stroke-dasharray: 7 6; stroke-linecap: round; }
.bp-start { fill: #b8402c; }
.bp-hint { position: absolute; left: 50%; bottom: 8px; transform: translateX(-50%); font-size: 11px; color: #b9ae9a; pointer-events: none; z-index: 4; }
.bp-progress, .bp-inks { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; margin: 10px 0 8px; }
.bp-chip { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; color: var(--color-muted); border: 1px solid var(--color-line); border-radius: 999px; padding: 3px 9px 3px 3px; }
.bp-chip i { display: inline-grid; place-items: center; width: 17px; height: 17px; border-radius: 50%; background: var(--color-paper); border: 1px solid var(--color-line); font-size: 10px; font-style: normal; }
.bp-chip.on { color: #3d6b3d; border-color: #4a7a4a; background: #eef5ee; }
.bp-chip.on i { background: #4a7a4a; color: #fff; border-color: #4a7a4a; }
.bp-rate { margin-left: auto; font-size: 12px; color: var(--color-accent); font-weight: 600; }
.bp-ink { display: inline-flex; align-items: center; gap: 5px; border: 1px solid var(--color-line); background: var(--color-paper); color: var(--color-ink-light); border-radius: 999px; padding: 4px 10px; font-size: 12px; cursor: pointer; }
.bp-ink i { width: 12px; height: 12px; border-radius: 50%; border: 1px solid rgba(0,0,0,.12); }
.bp-ink.on { border-color: var(--color-accent); color: var(--color-accent); background: #faf0e8; }
.bp-feedback { margin: 0 0 10px; font-size: 12px; color: var(--color-ink-light); line-height: 1.6; }
.bp-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.bp-actions button { border: 1px solid var(--color-line); background: var(--color-card); color: var(--color-ink-light); border-radius: var(--radius-sm); padding: 6px 13px; font-size: 12px; cursor: pointer; }
.bp-actions button:hover { border-color: var(--color-accent); color: var(--color-accent); }
.bp-actions button.on { border-color: #4a7a4a; color: #3d6b3d; background: #eef5ee; }
.bp-actions button.next { margin-left: auto; background: var(--color-accent); border-color: var(--color-accent); color: #fff; }
</style>

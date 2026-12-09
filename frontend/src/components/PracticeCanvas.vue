<script setup>
import { ref, onMounted, watch } from 'vue'

/**
 * 练习画板：在 canvas 上动手体验水墨笔法。
 * 支持中锋/侧锋/点苔/橡皮四种笔，墨色浓淡与笔锋粗细可调，
 * 一键撤销上一步、清空画布，并把每次落笔存栈以便撤销。
 */
const props = defineProps({
  // 当前课程类别，仅用于占位提示
  category: { type: String, default: '花鸟' }
})

const canvasRef = ref(null)
const ctx = ref(null)
const strokes = ref([]) // 每笔的快照数据
let current = null
let drawing = false

const brush = ref('center') // center 中锋 / side 侧锋 / dot 点苔 / eraser 橡皮
const inkLevel = ref(70) // 墨色浓淡 0-100
const size = ref(8) // 笔锋粗细

const brushes = [
  { key: 'center', label: '中锋', hint: '细劲长线' },
  { key: 'side', label: '侧锋', hint: '阔笔皴擦' },
  { key: 'dot', label: '点苔', hint: '点簇' },
  { key: 'eraser', label: '宣纸橡皮', hint: '擦除' }
]

function initCanvas() {
  const c = canvasRef.value
  if (!c) return
  const ratio = window.devicePixelRatio || 1
  const rect = c.getBoundingClientRect()
  c.width = rect.width * ratio
  c.height = rect.height * ratio
  const context = c.getContext('2d')
  context.scale(ratio, ratio)
  context.lineCap = 'round'
  context.lineJoin = 'round'
  ctx.value = context
  paintBackground()
  strokes.value = []
}

function paperColor() {
  return '#faf6ee'
}

function paintBackground() {
  const c = canvasRef.value
  const context = ctx.value
  if (!c || !context) return
  const rect = c.getBoundingClientRect()
  context.save()
  context.fillStyle = paperColor()
  context.fillRect(0, 0, rect.width, rect.height)
  // 淡淡的米字格辅助线
  context.strokeStyle = 'rgba(160,140,110,0.16)'
  context.lineWidth = 1
  context.setLineDash([4, 5])
  context.beginPath()
  context.moveTo(rect.width / 2, 0)
  context.lineTo(rect.width / 2, rect.height)
  context.moveTo(0, rect.height / 2)
  context.lineTo(rect.width, rect.height / 2)
  context.stroke()
  context.restore()
}

function pos(e) {
  const rect = canvasRef.value.getBoundingClientRect()
  const point = e.touches ? e.touches[0] : e
  return { x: point.clientX - rect.left, y: point.clientY - rect.top }
}

function begin(e) {
  e.preventDefault()
  const context = ctx.value
  if (!context) return
  drawing = true
  const p = pos(e)
  current = {
    brush: brush.value,
    ink: inkLevel.value,
    size: Number(size.value),
    points: [p]
  }
  if (current.brush === 'dot') drawDot(p)
}

function move(e) {
  if (!drawing || !current) return
  e.preventDefault()
  const p = pos(e)
  current.points.push(p)
  if (current.brush === 'dot') {
    drawDot(p)
  } else {
    drawSegment(current.points[current.points.length - 2], p)
  }
}

function end() {
  if (!drawing) return
  drawing = false
  if (current) {
    strokes.value.push(snapshot())
    current = null
  }
}

function inkColor(alphaScale = 1) {
  const a = Math.max(0.08, (inkLevel.value / 100) * alphaScale)
  return `rgba(28,30,34,${a.toFixed(3)})`
}

function drawDot(p) {
  const context = ctx.value
  if (!context) return
  context.save()
  if (current.brush === 'eraser') {
    context.fillStyle = paperColor()
  } else {
    context.fillStyle = inkColor(0.9)
  }
  context.beginPath()
  context.arc(p.x, p.y, Number(size.value) * 0.6, 0, Math.PI * 2)
  context.fill()
  context.restore()
}

function drawSegment(a, b) {
  const context = ctx.value
  if (!context) return
  context.save()
  const isEraser = current.brush === 'eraser'
  if (isEraser) {
    context.strokeStyle = paperColor()
    context.lineWidth = Number(size.value) * 3
  } else if (current.brush === 'side') {
    context.strokeStyle = inkColor(0.5)
    context.lineWidth = Number(size.value) * 2.6
  } else {
    context.strokeStyle = inkColor(0.92)
    context.lineWidth = Number(size.value) * 0.55
  }
  context.beginPath()
  context.moveTo(a.x, a.y)
  context.lineTo(b.x, b.y)
  context.stroke()
  context.restore()
}

function snapshot() {
  return canvasRef.value ? canvasRef.value.toDataURL('image/png') : ''
}

function undo() {
  if (!strokes.value.length) return
  strokes.value.pop()
  const c = canvasRef.value
  const context = ctx.value
  if (!c || !context) return
  const img = new Image()
  img.onload = () => {
    const rect = c.getBoundingClientRect()
    context.clearRect(0, 0, rect.width, rect.height)
    context.drawImage(img, 0, 0, rect.width, rect.height)
  }
  if (strokes.value.length) {
    img.src = strokes.value[strokes.value.length - 1]
  } else {
    paintBackground()
  }
}

function clear() {
  paintBackground()
  strokes.value = []
}

function save() {
  const c = canvasRef.value
  if (!c) return
  const link = document.createElement('a')
  link.download = '我的作画练习.png'
  link.href = c.toDataURL('image/png')
  link.click()
}

onMounted(initCanvas)

// 课程切换时沿用同一块画布，这里仅更新提示，不清空（用户可保留练习）
watch(() => props.category, () => {})
</script>

<template>
  <div class="practice">
    <div class="toolbar">
      <div class="brush-group" role="group" aria-label="选择笔触">
        <button
          v-for="b in brushes" :key="b.key"
          type="button"
          class="brush-btn"
          :class="{ active: brush === b.key }"
          :title="b.hint"
          @click="brush = b.key"
        >
          {{ b.label }}
        </button>
      </div>
      <div class="slider-group">
        <label>
          <span>墨色 <b>{{ inkLevel }}%</b></span>
          <input v-model.number="inkLevel" type="range" min="10" max="100" />
        </label>
        <label>
          <span>笔锋 <b>{{ size }}</b></span>
          <input v-model.number="size" type="range" min="2" max="24" />
        </label>
      </div>
    </div>

    <div class="canvas-wrap">
      <canvas
        ref="canvasRef"
        class="board"
        @pointerdown="begin"
        @pointermove="move"
        @pointerup="end"
        @pointerleave="end"
        @touchstart="begin"
        @touchmove="move"
        @touchend="end"
      />
      <span class="canvas-hint">在此落笔 · {{ category }}</span>
    </div>

    <div class="actions">
      <button type="button" :disabled="!strokes.length" @click="undo">↶ 撤销</button>
      <button type="button" @click="clear">清空重画</button>
      <button type="button" class="primary" @click="save">保存作品</button>
    </div>
  </div>
</template>

<style scoped>
.practice {
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-card);
  padding: 14px;
}
.toolbar {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 12px;
}
.brush-group {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.brush-btn {
  padding: 6px 12px;
  font-size: 12px;
  color: var(--color-ink-light);
  background: var(--color-paper);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  cursor: pointer;
}
.brush-btn:hover {
  border-color: var(--color-accent);
}
.brush-btn.active {
  color: #fff;
  background: var(--color-accent);
  border-color: var(--color-accent);
}
.slider-group {
  display: flex;
  gap: 18px;
  flex-wrap: wrap;
}
.slider-group label {
  flex: 1;
  min-width: 130px;
  font-size: 12px;
  color: var(--color-ink-light);
}
.slider-group label span {
  display: flex;
  justify-content: space-between;
  margin-bottom: 4px;
}
.slider-group label b {
  color: var(--color-accent);
}
.slider-group input[type='range'] {
  width: 100%;
  accent-color: var(--color-accent);
  cursor: pointer;
}
.canvas-wrap {
  position: relative;
  border: 1px dashed var(--color-line);
  border-radius: var(--radius-sm);
  overflow: hidden;
  background: #faf6ee;
}
.board {
  display: block;
  width: 100%;
  aspect-ratio: 4 / 3;
  touch-action: none;
  cursor: crosshair;
}
.canvas-hint {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  font-family: var(--font-serif);
  font-size: 13px;
  color: rgba(140, 75, 62, 0.28);
  pointer-events: none;
}
.actions {
  display: flex;
  gap: 10px;
  margin-top: 12px;
  flex-wrap: wrap;
}
.actions button {
  padding: 7px 16px;
  font-size: 13px;
  color: var(--color-ink-light);
  background: var(--color-card);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  cursor: pointer;
}
.actions button:hover:not(:disabled) {
  border-color: var(--color-accent);
  color: var(--color-accent);
}
.actions button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.actions button.primary {
  color: #fff;
  background: var(--color-accent);
  border-color: var(--color-accent);
}
.actions button.primary:hover {
  opacity: 0.9;
  color: #fff;
}
</style>

<script setup>
import { computed, ref } from 'vue'

/**
 * 笔墨图式拼画 · 闯关分步学画创新（"用笔墨图式拼画"）
 * ------------------------------------------------------------------
 * 不用手绘：选一种笔墨图式（中锋/侧锋/皴法/点苔/渲染/浓墨/勾勒/留白），
 * 点画布即生成对应的一笔，可拖动位置、撤销、清空，组合成一幅画。
 * 每种图式的笔画形态、墨色、运笔方向都不同，呼应“图式”主题。
 * 通过 defineExpose 暴露 strokes / exportSvg 供保存分享组件导出。
 */
const props = defineProps({
  seed: { type: [String, Number], default: 15 }
})

const BRUSHES = [
  { code: 'Z', name: '中锋', color: '#26292c', hint: '挺拔长线' },
  { code: 'C', name: '侧锋', color: '#454a50', hint: '阔笔扫刷' },
  { code: 'N', name: '皴法', color: '#5b6066', hint: '山石肌理' },
  { code: 'D', name: '点苔', color: '#1f2124', hint: '聚散点厾' },
  { code: 'R', name: '渲染', color: '#9aa0a6', hint: '淡墨氤氲' },
  { code: 'M', name: '浓墨', color: '#111315', hint: '重墨块面' },
  { code: 'G', name: '勾勒', color: '#33373b', hint: '以线立形' },
  { code: 'L', name: '留白', color: '#faf6ee', hint: '计白当黑' }
]

const active = ref('Z')
const strokes = ref([]) // { id, code, x, y, rot, scale, opacity }
let seq = 0
const VB = { w: 400, h: 300 }

function brushOf(code) { return BRUSHES.find((b) => b.code === code) || BRUSHES[0] }

// 各图式在局部坐标(-30..30)内的笔画图形
function shapeFor(code) {
  switch (code) {
    case 'Z': return '<path d="M-6,28 C-2,10 -2,-10 6,-28" fill="none" stroke="COLOR" stroke-width="4.5" stroke-linecap="round"/>'
    case 'C': return '<path d="M-30,12 Q0,-6 30,2 L30,14 Q0,8 -30,24 Z" fill="COLOR" opacity="0.88"/>'
    case 'N': return '<path d="M-24,24 L-14,-6 M-10,26 L0,-10 M6,24 L16,-4 M20,26 L28,2" fill="none" stroke="COLOR" stroke-width="3.2" stroke-linecap="round"/>'
    case 'D': return '<g fill="COLOR"><circle cx="-16" cy="6" r="4.5"/><circle cx="-4" cy="-6" r="5.5"/><circle cx="10" cy="8" r="4"/><circle cx="20" cy="-4" r="5"/><circle cx="0" cy="16" r="3.5"/></g>'
    case 'R': return '<ellipse cx="0" cy="0" rx="34" ry="16" fill="COLOR" opacity="0.28"/><ellipse cx="6" cy="4" rx="22" ry="10" fill="COLOR" opacity="0.22"/>'
    case 'M': return '<path d="M-26,10 Q-6,-16 26,-6 Q10,14 -26,10 Z" fill="COLOR"/>'
    case 'G': return '<path d="M-22,20 C-16,-16 16,-22 24,6 C26,14 8,18 -4,10" fill="none" stroke="COLOR" stroke-width="3" stroke-linecap="round"/>'
    case 'L': return '<rect x="-24" y="-18" width="48" height="36" rx="10" fill="#faf6ee" stroke="#e7dcc4" stroke-width="1.5"/>'
    default: return '<path d="M-6,28 C-2,10 -2,-10 6,-28" fill="none" stroke="COLOR" stroke-width="4.5" stroke-linecap="round"/>'
  }
}

const strokeSvg = computed(() => strokes.value.map((s) => {
  const c = brushOf(s.code).color
  return `<g transform="translate(${s.x} ${s.y}) rotate(${s.rot}) scale(${s.scale})">${shapeFor(s.code).replace(/COLOR/g, c)}</g>`
}).join(''))

function addAt(x, y) {
  const s = {
    id: ++seq,
    code: active.value,
    x: Math.round(x), y: Math.round(y),
    rot: Math.round((Math.random() - 0.5) * 60),
    scale: +(0.8 + Math.random() * 0.7).toFixed(2),
    opacity: 1
  }
  strokes.value = [...strokes.value, s]
}
function addCenter() { addAt(VB.w / 2 + (Math.random() - 0.5) * 60, VB.h / 2 + (Math.random() - 0.5) * 50) }
function onCanvasClick(e) {
  const rect = e.currentTarget.getBoundingClientRect()
  addAt(((e.clientX - rect.left) / rect.width) * VB.w, ((e.clientY - rect.top) / rect.height) * VB.h)
}
function undo() { strokes.value = strokes.value.slice(0, -1) }
function clear() { strokes.value = [] }

// 拖动已落笔画
let dragging = null
function startDrag(s, e) {
  e.stopPropagation()
  dragging = { id: s.id, sx: e.clientX, sy: e.clientY, ox: s.x, oy: s.y, moved: false }
  window.addEventListener('pointermove', onDrag)
  window.addEventListener('pointerup', endDrag, { once: true })
}
function onDrag(e) {
  if (!dragging) return
  const scale = VB.w / (document.querySelector('.bc-canvas')?.getBoundingClientRect().width || VB.w)
  const dx = (e.clientX - dragging.sx) * scale
  const dy = (e.clientY - dragging.sy) * scale
  dragging.moved = true
  strokes.value = strokes.value.map((s) => s.id === dragging.id ? { ...s, x: Math.round(dragging.ox + dx), y: Math.round(dragging.oy + dy) } : s)
}
function endDrag() {
  dragging = null
  window.removeEventListener('pointermove', onDrag)
}

function exportSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${VB.w}" height="${VB.h}" viewBox="0 0 ${VB.w} ${VB.h}"><rect width="100%" height="100%" fill="#faf6ee"/>${strokeSvg.value}</svg>`
}

defineExpose({ strokes, exportSvg, clear })
</script>

<template>
  <div class="brush-compose">
    <div class="bc-head">
      <span class="bc-badge">图式拼画</span>
      <b>选一种笔墨图式，点画布落笔成画</b>
    </div>
    <div class="bc-tools">
      <button
        v-for="b in BRUSHES" :key="b.code" type="button"
        class="bc-brush" :class="{ on: active === b.code }"
        :title="b.hint" @click="active = b.code"
      >
        <i :style="{ background: b.color }"></i>{{ b.name }}
      </button>
    </div>
    <svg class="bc-canvas" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid meet" @click="onCanvasClick">
      <rect width="400" height="300" fill="#faf6ee" />
      <g
        v-for="s in strokes" :key="s.id"
        class="bc-stroke" :data-code="s.code"
        :transform="`translate(${s.x} ${s.y}) rotate(${s.rot}) scale(${s.scale})`"
        @pointerdown="startDrag(s, $event)"
        v-html="shapeFor(s.code).replace(/COLOR/g, brushOf(s.code).color)"
      ></g>
      <text v-if="!strokes.length" x="200" y="150" text-anchor="middle" class="bc-empty">点这里落下第一笔 · 当前「{{ brushOf(active).name }}」</text>
    </svg>
    <div class="bc-foot">
      <span class="bc-count">已落 {{ strokes.length }} 笔</span>
      <button type="button" class="bc-btn" @click="addCenter">＋ 落一笔</button>
      <button type="button" class="bc-btn" :disabled="!strokes.length" @click="undo">↶ 撤销</button>
      <button type="button" class="bc-btn" :disabled="!strokes.length" @click="clear">清空</button>
    </div>
    <p class="bc-tip">小提示：先「勾勒」定形，再「皴法」皴擦、「渲染」分层次，最后「点苔」提神——正是一幅文人画的作画顺序。</p>
  </div>
</template>

<style scoped>
.brush-compose { background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: 14px 16px; margin-bottom: 16px; }
.bc-head { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; flex-wrap: wrap; }
.bc-badge { font-size: 11px; color: #fff; background: #6b4a8a; border-radius: 999px; padding: 2px 9px; }
.bc-head b { font-family: var(--font-serif); font-size: 14px; color: var(--color-ink); }
.bc-tools { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
.bc-brush { display: inline-flex; align-items: center; gap: 4px; border: 1px solid var(--color-line); background: var(--color-paper); color: var(--color-ink-light); border-radius: 999px; padding: 4px 10px 4px 6px; font-size: 11px; cursor: pointer; }
.bc-brush i { width: 11px; height: 11px; border-radius: 50%; border: 1px solid rgba(0,0,0,.15); }
.bc-brush.on { border-color: #6b4a8a; color: #6b4a8a; background: #f4eef9; font-weight: 600; }
.bc-canvas { display: block; width: 100%; aspect-ratio: 4/3; border: 1px solid var(--color-line); border-radius: var(--radius-sm); cursor: crosshair; touch-action: none; }
.bc-stroke { cursor: grab; }
.bc-stroke:active { cursor: grabbing; }
.bc-empty { font-size: 13px; fill: #b9ae9a; font-family: var(--font-serif); }
.bc-foot { display: flex; align-items: center; gap: 8px; margin-top: 10px; flex-wrap: wrap; }
.bc-count { font-size: 12px; color: var(--color-muted); margin-right: auto; }
.bc-btn { border: 1px solid var(--color-line); background: var(--color-card); color: var(--color-ink-light); border-radius: var(--radius-sm); padding: 5px 12px; font-size: 12px; cursor: pointer; }
.bc-btn:hover:not(:disabled) { border-color: #6b4a8a; color: #6b4a8a; }
.bc-btn:disabled { opacity: .45; cursor: not-allowed; }
.bc-tip { font-size: 11px; color: var(--color-muted); line-height: 1.6; margin: 10px 0 0; }
</style>

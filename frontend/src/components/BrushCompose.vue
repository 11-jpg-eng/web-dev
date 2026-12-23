<script setup>
import { computed, onUnmounted, ref } from 'vue'

/**
 * 图式拼画 · 简单上手版
 * ------------------------------------------------------------------
 * 只保留真正有用的三件事：
 *   ① 一键成画：先看一幅完整成果，再自己改（降低上手门槛）
 *   ② 图式按钮直接画笔画样子：选之前就知道落下是什么（所见即所得）
 *   ③ 补一笔挑战：给半成品，选对图式补上，学会哪种图式用在哪（真玩法）
 * 落笔不随机旋转缩放，可拖动/撤销/清空。不碰判分逻辑。
 */
const props = defineProps({
  seed: { type: [String, Number], default: 15 }
})

// 按作画顺序排列，降低记忆负担
const BRUSHES = [
  { code: 'G', name: '勾勒', color: '#33373b', hint: '先定形' },
  { code: 'Z', name: '中锋', color: '#26292c', hint: '挺拔长线' },
  { code: 'C', name: '侧锋', color: '#454a50', hint: '阔笔扫叶' },
  { code: 'N', name: '皴法', color: '#5b6066', hint: '山石肌理' },
  { code: 'R', name: '渲染', color: '#9aa0a6', hint: '淡墨层次' },
  { code: 'D', name: '点苔', color: '#1f2124', hint: '最后提神' },
  { code: 'M', name: '浓墨', color: '#111315', hint: '重墨块面' },
  { code: 'L', name: '留白', color: '#faf6ee', hint: '计白当黑' }
]

// 一键成画模板
const TEMPLATES = [
  { key: 'bamboo', name: '竹', strokes: [
    { code: 'Z', x: 150, y: 158, rot: 8, scale: 1.5 },
    { code: 'Z', x: 205, y: 166, rot: -6, scale: 1.1 },
    { code: 'C', x: 178, y: 78, rot: -34, scale: 1 },
    { code: 'C', x: 224, y: 96, rot: 26, scale: 0.9 },
    { code: 'D', x: 150, y: 122, rot: 0, scale: 0.75 }
  ] },
  { key: 'mountain', name: '山石', strokes: [
    { code: 'G', x: 200, y: 150, rot: 0, scale: 1.9 },
    { code: 'N', x: 198, y: 172, rot: 0, scale: 1.3 },
    { code: 'R', x: 188, y: 205, rot: 0, scale: 1 },
    { code: 'D', x: 236, y: 118, rot: 0, scale: 0.85 }
  ] },
  { key: 'plum', name: '梅花', strokes: [
    { code: 'Z', x: 168, y: 188, rot: -26, scale: 1.45 },
    { code: 'G', x: 226, y: 150, rot: 16, scale: 1.2 },
    { code: 'D', x: 252, y: 108, rot: 0, scale: 1.05 },
    { code: 'D', x: 198, y: 92, rot: 0, scale: 0.9 },
    { code: 'D', x: 282, y: 162, rot: 0, scale: 0.8 }
  ] }
]

// 补一笔挑战：给半成品，选对图式补上后补全整幅画
const CHALLENGES = [
  {
    key: 'bamboo', name: '竹', target: 'C',
    todo: '这幅竹缺了叶子，用「侧锋」扫出来',
    wrong: '再想想：竹叶要用「侧锋」阔笔扫，不是细线',
    done: '补得好！侧锋一扫，竹叶生风',
    base: [{ code: 'Z', x: 150, y: 158, rot: 8, scale: 1.5 }, { code: 'Z', x: 205, y: 166, rot: -6, scale: 1.1 }],
    finish: [{ code: 'C', x: 178, y: 78, rot: -34, scale: 1 }, { code: 'C', x: 224, y: 96, rot: 26, scale: 0.9 }, { code: 'D', x: 150, y: 122, rot: 0, scale: 0.75 }]
  },
  {
    key: 'mountain', name: '山石', target: 'D',
    todo: '这幅山石缺了苔点，用「点苔」点上',
    wrong: '再想想：山石要点「点苔」才显出生气',
    done: '点苔到位！山石有了呼吸',
    base: [{ code: 'G', x: 200, y: 150, rot: 0, scale: 1.9 }, { code: 'N', x: 198, y: 172, rot: 0, scale: 1.3 }, { code: 'R', x: 188, y: 205, rot: 0, scale: 1 }],
    finish: [{ code: 'D', x: 236, y: 118, rot: 0, scale: 0.85 }]
  },
  {
    key: 'plum', name: '梅花', target: 'D',
    todo: '这幅梅缺了花，用「点苔」点出来',
    wrong: '再想想：花朵要用「点苔」点出，聚散才有致',
    done: '点上花！寒梅绽放，满纸生香',
    base: [{ code: 'Z', x: 168, y: 188, rot: -26, scale: 1.45 }, { code: 'G', x: 226, y: 150, rot: 16, scale: 1.2 }],
    finish: [{ code: 'D', x: 252, y: 108, rot: 0, scale: 1.05 }, { code: 'D', x: 198, y: 92, rot: 0, scale: 0.9 }, { code: 'D', x: 282, y: 162, rot: 0, scale: 0.8 }]
  }
]

const active = ref('G')
const strokes = ref([]) // { id, code, x, y, rot, scale, delay }
const challenge = ref(null) // { ...config, solved, msg }
let challengeIdx = 0
let seq = 0
const VB = { w: 400, h: 300 }

let finishTimers = []
function clearTimers() { finishTimers.forEach(clearTimeout); finishTimers = [] }
function brushOf(code) { return BRUSHES.find((b) => b.code === code) || BRUSHES[0] }

function shapeFor(code) {
  switch (code) {
    case 'Z': return '<path d="M-6,28 C-2,10 -2,-10 6,-28" fill="none" stroke="COLOR" stroke-width="4.5" stroke-linecap="round"/>'
    case 'C': return '<path d="M-30,12 Q0,-6 30,2 L30,14 Q0,8 -30,24 Z" fill="COLOR" opacity="0.88"/>'
    case 'N': return '<path d="M-24,24 L-14,-6 M-10,26 L0,-10 M6,24 L16,-4 M20,26 L28,2" fill="none" stroke="COLOR" stroke-width="3.2" stroke-linecap="round"/>'
    case 'D': return '<g fill="COLOR"><circle cx="-16" cy="6" r="4.5"/><circle cx="-4" cy="-6" r="5.5"/><circle cx="10" cy="8" r="4"/><circle cx="20" cy="-4" r="5"/><circle cx="0" cy="16" r="3.5"/></g>'
    case 'R': return '<ellipse cx="0" cy="0" rx="34" ry="16" fill="COLOR" opacity="0.45"/><ellipse cx="6" cy="4" rx="22" ry="10" fill="COLOR" opacity="0.35"/>'
    case 'M': return '<path d="M-26,10 Q-6,-16 26,-6 Q10,14 -26,10 Z" fill="COLOR"/>'
    case 'G': return '<path d="M-22,20 C-16,-16 16,-22 24,6 C26,14 8,18 -4,10" fill="none" stroke="COLOR" stroke-width="3" stroke-linecap="round"/>'
    case 'L': return '<rect x="-24" y="-18" width="48" height="36" rx="10" fill="COLOR" stroke="#c9bb9f" stroke-width="1.5"/>'
    default: return '<path d="M-6,28 C-2,10 -2,-10 6,-28" fill="none" stroke="COLOR" stroke-width="4.5" stroke-linecap="round"/>'
  }
}

const strokeSvg = computed(() => strokes.value.map((s) => {
  const c = brushOf(s.code).color
  return `<g transform="translate(${s.x} ${s.y}) rotate(${s.rot}) scale(${s.scale})">${shapeFor(s.code).replace(/COLOR/g, c)}</g>`
}).join(''))

// 一键成画：逐笔淡入，看得清每笔位置（纯动画，无多余文字）
function applyTemplate(t) {
  clearTimers()
  challenge.value = null
  strokes.value = t.strokes.map((s, i) => ({ id: ++seq, ...s, delay: i * 260 }))
}

// 补一笔挑战
function startChallenge() {
  clearTimers()
  const c = CHALLENGES[challengeIdx++ % CHALLENGES.length]
  challenge.value = { ...c, solved: false, msg: c.todo }
  strokes.value = c.base.map((s) => ({ id: ++seq, ...s, delay: 0 }))
}
function quitChallenge() {
  clearTimers()
  challenge.value = null
}

function addAt(x, y) {
  strokes.value = [...strokes.value, {
    id: ++seq, code: active.value,
    x: Math.round(x), y: Math.round(y), rot: 0, scale: 1, delay: 0
  }]
}
function onCanvasClick(e) {
  const rect = e.currentTarget.getBoundingClientRect()
  const x = ((e.clientX - rect.left) / rect.width) * VB.w
  const y = ((e.clientY - rect.top) / rect.height) * VB.h
  addAt(x, y)
  if (challenge.value && !challenge.value.solved) {
    if (active.value === challenge.value.target) {
      const c = challenge.value
      challenge.value = { ...c, solved: true, msg: c.done }
      c.finish.forEach((s, i) => {
        finishTimers.push(setTimeout(() => {
          strokes.value = [...strokes.value, { id: ++seq, ...s, delay: 0 }]
        }, 240 * (i + 1)))
      })
    } else {
      challenge.value = { ...challenge.value, msg: challenge.value.wrong }
    }
  }
}
function undo() { strokes.value = strokes.value.slice(0, -1) }
function clear() {
  clearTimers()
  strokes.value = []
  if (challenge.value) challenge.value = { ...challenge.value, solved: false, msg: challenge.value.todo }
}

// 拖动已落笔画
let dragging = null
function startDrag(s, e) {
  e.stopPropagation()
  // 先清理上一次拖拽可能残留的监听，避免重复叠加
  endDrag()
  dragging = { id: s.id, sx: e.clientX, sy: e.clientY, ox: s.x, oy: s.y }
  window.addEventListener('pointermove', onDrag)
  window.addEventListener('pointerup', endDrag, { once: true })
}
function onDrag(e) {
  if (!dragging) return
  const scale = VB.w / (document.querySelector('.bc-canvas')?.getBoundingClientRect().width || VB.w)
  const dx = (e.clientX - dragging.sx) * scale
  const dy = (e.clientY - dragging.sy) * scale
  strokes.value = strokes.value.map((s) => s.id === dragging.id ? { ...s, x: Math.round(dragging.ox + dx), y: Math.round(dragging.oy + dy) } : s)
}
function endDrag() {
  dragging = null
  window.removeEventListener('pointermove', onDrag)
  window.removeEventListener('pointerup', endDrag)
}
onUnmounted(endDrag)

function exportSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${VB.w}" height="${VB.h}" viewBox="0 0 ${VB.w} ${VB.h}"><rect width="100%" height="100%" fill="#faf6ee"/>${strokeSvg.value}</svg>`
}

defineExpose({ strokes, exportSvg, clear })
</script>

<template>
  <div class="brush-compose">
    <div class="bc-head">
      <span class="bc-badge">图式拼画</span>
      <b>先看一键成画，再自己添几笔</b>
    </div>

    <div class="bc-templates">
      <span class="bc-tpl-label">一键成画</span>
      <button
        v-for="t in TEMPLATES" :key="t.key" type="button" class="bc-tpl"
        @click="applyTemplate(t)"
      >{{ t.name }}</button>
      <button type="button" class="bc-tpl challenge" @click="startChallenge">🎯 补一笔</button>
      <button v-if="challenge" type="button" class="bc-tpl quit" @click="quitChallenge">退出</button>
    </div>

    <!-- 图式按钮：直接画笔画样子，选之前就知道落下是什么 -->
    <div class="bc-tools">
      <button
        v-for="b in BRUSHES" :key="b.code" type="button"
        class="bc-brush" :class="{ on: active === b.code, target: challenge && !challenge.solved && active === b.code }"
        :title="b.hint" @click="active = b.code"
      >
        <svg class="bc-thumb" viewBox="-34 -34 68 68" aria-hidden="true">
          <g v-html="shapeFor(b.code).replace(/COLOR/g, b.color)"></g>
        </svg>
        {{ b.name }}
      </button>
    </div>

    <!-- 挑战提示：只在挑战时显示，告诉用户缺什么、补得对不对 -->
    <div v-if="challenge" class="bc-challenge" :class="{ done: challenge.solved }">
      <span class="bc-ch-mark">{{ challenge.solved ? '✓' : '?' }}</span>
      <p>{{ challenge.msg }}</p>
    </div>

    <svg class="bc-canvas" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid meet" @click="onCanvasClick">
      <rect width="400" height="300" fill="#faf6ee" />
      <g
        v-for="s in strokes" :key="s.id"
        class="bc-stroke bc-grow" :data-code="s.code"
        :style="{ animationDelay: (s.delay || 0) + 'ms' }"
        :transform="`translate(${s.x} ${s.y}) rotate(${s.rot}) scale(${s.scale})`"
        @pointerdown="startDrag(s, $event)"
        v-html="shapeFor(s.code).replace(/COLOR/g, brushOf(s.code).color)"
      ></g>
      <text v-if="!strokes.length" x="200" y="150" text-anchor="middle" class="bc-empty">
        点「一键成画」，或选图式后点这里落笔
      </text>
    </svg>

    <div class="bc-foot">
      <span class="bc-count">已落 {{ strokes.length }} 笔</span>
      <button type="button" class="bc-btn" @click="addCenter">＋ 落一笔</button>
      <button type="button" class="bc-btn" :disabled="!strokes.length" @click="undo">↶ 撤销</button>
      <button type="button" class="bc-btn" :disabled="!strokes.length" @click="clear">清空</button>
    </div>
    <p class="bc-tip">玩法：点「竹/山石/梅花」一键成画，再拖动或加笔调整；试试「补一笔」选出图式让画完整。</p>
  </div>
</template>

<style scoped>
.brush-compose { background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: 14px 16px; margin-bottom: 16px; }
.bc-head { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; flex-wrap: wrap; }
.bc-badge { font-size: 11px; color: #fff; background: #6b4a8a; border-radius: 999px; padding: 2px 9px; }
.bc-head b { font-family: var(--font-serif); font-size: 14px; color: var(--color-ink); }

.bc-templates { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; background: #faf6ee; border: 1px dashed #d8c9ad; border-radius: var(--radius-sm); padding: 8px 10px; margin-bottom: 10px; }
.bc-tpl-label { font-size: 12px; color: var(--color-accent); font-weight: 600; }
.bc-tpl { border: 1px solid #c9bb9f; background: var(--color-card); color: var(--color-ink); border-radius: 999px; padding: 4px 14px; font-size: 12px; font-family: var(--font-serif); cursor: pointer; }
.bc-tpl:hover { border-color: #6b4a8a; color: #6b4a8a; background: #f4eef9; }
.bc-tpl.challenge { border-color: #a83b2f; color: #a83b2f; background: #fdf3f1; }
.bc-tpl.challenge:hover { background: #fbe7e3; }
.bc-tpl.quit { border-style: dashed; color: var(--color-muted); }

.bc-tools { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
.bc-brush { display: inline-flex; align-items: center; gap: 3px; border: 1px solid var(--color-line); background: var(--color-paper); color: var(--color-ink-light); border-radius: 999px; padding: 3px 10px 3px 4px; font-size: 11px; cursor: pointer; }
.bc-thumb { width: 20px; height: 20px; flex: 0 0 auto; }
.bc-brush.on { border-color: #6b4a8a; color: #6b4a8a; background: #f4eef9; font-weight: 600; }
.bc-brush.target { border-color: #a83b2f; box-shadow: 0 0 0 1px #a83b2f inset; }

.bc-challenge { display: flex; align-items: center; gap: 10px; background: #fdf3f1; border: 1px solid #e2b9b2; border-radius: var(--radius-sm); padding: 8px 12px; margin-bottom: 10px; }
.bc-challenge.done { border-color: #9dbb9d; background: #eef5ee; }
.bc-ch-mark { flex: 0 0 auto; width: 22px; height: 22px; border-radius: 50%; background: #a83b2f; color: #fff; display: grid; place-items: center; font-size: 13px; font-weight: 700; }
.bc-challenge.done .bc-ch-mark { background: #4a7a4a; }
.bc-challenge p { margin: 0; font-size: 12px; color: var(--color-ink-light); line-height: 1.5; }

.bc-canvas { display: block; width: 100%; aspect-ratio: 4/3; border: 1px solid var(--color-line); border-radius: var(--radius-sm); cursor: crosshair; touch-action: none; }
.bc-stroke { cursor: grab; }
.bc-stroke:active { cursor: grabbing; }
.bc-grow { animation: bc-ink .45s ease-out both; }
@keyframes bc-ink { from { opacity: 0; filter: blur(3px); } to { opacity: 1; filter: blur(0); } }
.bc-empty { font-size: 13px; fill: #b9ae9a; font-family: var(--font-serif); }
.bc-foot { display: flex; align-items: center; gap: 8px; margin-top: 10px; flex-wrap: wrap; }
.bc-count { font-size: 12px; color: var(--color-muted); margin-right: auto; }
.bc-btn { border: 1px solid var(--color-line); background: var(--color-card); color: var(--color-ink-light); border-radius: var(--radius-sm); padding: 5px 12px; font-size: 12px; cursor: pointer; }
.bc-btn:hover:not(:disabled) { border-color: #6b4a8a; color: #6b4a8a; }
.bc-btn:disabled { opacity: .45; cursor: not-allowed; }
.bc-tip { font-size: 11px; color: var(--color-muted); line-height: 1.6; margin: 10px 0 0; }
</style>

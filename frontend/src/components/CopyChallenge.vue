<script setup>
import { computed, onUnmounted, ref } from 'vue'
import { useGameJourney } from '@/composables/useGameJourney'

/**
 * 记忆对画 · 闯关独家玩法
 * ------------------------------------------------------------------
 * 其他页面是看图、拼豆或自由画板；这里是把三者合一的“闯关”体验：
 *   看画 5 秒 → 遮住凭记忆落笔 → 揭开对照 → 给出神似度反馈。
 * 玩法单一、易上手，靠“记 + 画 + 对照”激发兴趣，不堆砌小游戏。
 * 神似度是趣味参考（按落笔是否落在画面主体区域估算），非精确图像比对。
 */
const props = defineProps({
  src: { type: String, default: '' },
  title: { type: String, default: '名作' },
  painter: { type: String, default: '' },
  lid: { type: [String, Number], default: '' }
})
const emit = defineEmits(['draw', 'composed'])

const { saveArtwork } = useGameJourney()

const W = 320, H = 220
const canvasRef = ref(null)
const phase = ref('watch') // watch | draw | reveal
const countdown = ref(5)
const drawing = ref(false)
const points = ref([])
const score = ref(0)
const saved = ref(false)
let timer = null

const BRUSHES = [
  { key: 'center', label: '中锋', width: 3, color: '#2b2b2b' },
  { key: 'side', label: '侧锋', width: 9, color: '#4a4038' },
  { key: 'dot', label: '点苔', width: 5, color: '#1f1f1f' }
]
const brush = ref('center')
const currentBrush = computed(() => BRUSHES.find((b) => b.key === brush.value) || BRUSHES[0])

const feedback = computed(() => {
  if (score.value >= 85) return '神了！笔墨位置和名作主体几乎重合'
  if (score.value >= 65) return '很像！再留意主体聚散和留白'
  if (score.value >= 40) return '有模有样，试着把笔墨往主体集中'
  return '别急，再看一眼名作，重新落笔会更快进步'
})

function startWatch() {
  clearInterval(timer)
  points.value = []
  score.value = 0
  saved.value = false
  phase.value = 'watch'
  countdown.value = 5
  clearCanvas()
  timer = setInterval(() => {
    countdown.value -= 1
    if (countdown.value <= 0) {
      clearInterval(timer)
      phase.value = 'draw'
    }
  }, 1000)
}

function clearCanvas() {
  const c = canvasRef.value
  if (!c) return
  const ctx = c.getContext('2d')
  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = '#faf6ee'
  ctx.fillRect(0, 0, W, H)
}

function skipWatch() {
  clearInterval(timer)
  phase.value = 'draw'
}

function pointOf(e) {
  const r = canvasRef.value.getBoundingClientRect()
  return {
    x: (e.clientX - r.left) / r.width * W,
    y: (e.clientY - r.top) / r.height * H
  }
}

function onDown(e) {
  if (phase.value !== 'draw') return
  drawing.value = true
  const p = pointOf(e)
  points.value = [...points.value, [p.x / W, p.y / H]]
  const ctx = canvasRef.value.getContext('2d')
  ctx.beginPath()
  ctx.moveTo(p.x, p.y)
  emit('draw')
}

function onMove(e) {
  if (!drawing.value || phase.value !== 'draw') return
  const p = pointOf(e)
  points.value = [...points.value, [p.x / W, p.y / H]]
  const ctx = canvasRef.value.getContext('2d')
  const b = currentBrush.value
  ctx.strokeStyle = b.color
  ctx.lineWidth = b.width
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.lineTo(p.x, p.y)
  ctx.stroke()
}

function onUp() {
  drawing.value = false
}

/** 神似度：落笔落在主体椭圆内的比例 + 覆盖的分区数，趣味估算 */
function reveal() {
  if (!points.value.length) { score.value = 0; phase.value = 'reveal'; return }
  let inside = 0
  const cells = new Set()
  for (const [x, y] of points.value) {
    const nx = (x - 0.5) / 0.38
    const ny = (y - 0.5) / 0.42
    if (nx * nx + ny * ny <= 1) inside += 1
    cells.add(`${Math.min(7, Math.floor(x * 8))}-${Math.min(5, Math.floor(y * 6))}`)
  }
  const centerRatio = inside / points.value.length
  const spread = Math.min(1, cells.size / 20)
  score.value = Math.max(0, Math.min(99, Math.round(centerRatio * 70 + spread * 30)))
  phase.value = 'reveal'
  if (score.value > 0) emit('composed')
}

function save() {
  const c = canvasRef.value
  if (!c) return
  saveArtwork({ lid: props.lid, title: props.title, data: c.toDataURL('image/jpeg', 0.7) })
  saved.value = true
}

onUnmounted(() => clearInterval(timer))
</script>

<template>
  <div class="copy-challenge">
    <div class="cc-head">
      <span class="cc-badge">闯关独家 · 记忆对画</span>
      <b>记住名作，遮住落笔，再揭开对照</b>
    </div>

    <div class="cc-stage">
      <div class="cc-art">
        <img v-if="src" :src="src" :alt="title" :class="{ blurred: phase === 'draw' }" />
        <div v-else class="cc-art-ph">{{ title }}</div>
        <div v-if="phase === 'draw'" class="cc-cover">已遮住 · 凭记忆画</div>
        <div v-if="phase === 'watch'" class="cc-count">{{ countdown }} 秒后遮住</div>
      </div>

      <div class="cc-paper">
        <canvas
          ref="canvasRef" :width="W" :height="H"
          @pointerdown="onDown" @pointermove="onMove"
          @pointerup="onUp" @pointerleave="onUp"
        ></canvas>
        <span class="cc-paper-tag">我的宣纸</span>
      </div>
    </div>

    <div class="cc-toolbar">
      <template v-if="phase === 'watch'">
        <button type="button" class="cc-btn primary" @click="skipWatch">记住了，开始画 →</button>
      </template>
      <template v-else-if="phase === 'draw'">
        <div class="cc-brushes">
          <button
            v-for="b in BRUSHES" :key="b.key" type="button"
            :class="{ on: brush === b.key }" @click="brush = b.key"
          >{{ b.label }}</button>
        </div>
        <div class="cc-actions">
          <button type="button" class="cc-btn" @click="startWatch">重看</button>
          <button type="button" class="cc-btn primary" @click="reveal">揭开对照 →</button>
        </div>
      </template>
      <template v-else>
        <div class="cc-score">
          <span class="cc-score-num">{{ score }}</span>
          <span class="cc-score-unit">神似度</span>
          <p>{{ feedback }}</p>
        </div>
        <div class="cc-actions">
          <button type="button" class="cc-btn" @click="startWatch">再画一次</button>
          <button type="button" class="cc-btn keep" :disabled="saved" @click="save">{{ saved ? '✓ 已入画廊' : '存入画廊' }}</button>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.copy-challenge { background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: 16px 18px; margin-bottom: 16px; }
.cc-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }
.cc-badge { font-size: 11px; color: #fff; background: var(--color-accent); border-radius: 999px; padding: 3px 10px; }
.cc-head b { font-family: var(--font-serif); font-size: 14px; color: var(--color-ink); }
.cc-stage { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.cc-art, .cc-paper { position: relative; border: 1px solid #d9cbb0; border-radius: var(--radius-sm); overflow: hidden; background: #faf6ee; aspect-ratio: 320 / 220; }
.cc-art img { width: 100%; height: 100%; object-fit: cover; display: block; transition: filter .3s; }
.cc-art img.blurred { filter: blur(16px) grayscale(.6); }
.cc-art-ph { display: grid; place-items: center; width: 100%; height: 100%; font-family: var(--font-serif); color: var(--color-muted); font-size: 15px; }
.cc-cover, .cc-count { position: absolute; inset: 0; display: grid; place-items: center; background: rgba(250,246,238,.72); color: var(--color-accent); font-family: var(--font-serif); font-size: 14px; }
.cc-count { background: rgba(140,75,62,.85); color: #fff; font-size: 18px; }
.cc-paper canvas { display: block; width: 100%; height: 100%; touch-action: none; cursor: crosshair; }
.cc-paper-tag { position: absolute; left: 8px; bottom: 6px; font-size: 10px; color: #b9ae9a; }
.cc-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-top: 14px; }
.cc-brushes { display: flex; gap: 6px; }
.cc-brushes button { border: 1px solid var(--color-line); background: var(--color-card); color: var(--color-muted); border-radius: var(--radius-sm); padding: 6px 12px; font-size: 12px; cursor: pointer; }
.cc-brushes button.on { border-color: var(--color-accent); color: var(--color-accent); background: #fbf5f0; }
.cc-actions { display: flex; gap: 8px; }
.cc-btn { border: 1px solid var(--color-line); background: var(--color-card); color: var(--color-ink-light); border-radius: var(--radius-sm); padding: 7px 14px; font-size: 12px; cursor: pointer; }
.cc-btn.primary { border-color: var(--color-accent); background: var(--color-accent); color: #fff; }
.cc-btn.keep { border-color: #a8791f; color: #a8791f; }
.cc-btn:disabled { opacity: .6; cursor: default; }
.cc-score { display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap; }
.cc-score-num { font-family: var(--font-serif); font-size: 30px; color: var(--color-accent); line-height: 1; }
.cc-score-unit { font-size: 12px; color: var(--color-muted); }
.cc-score p { flex-basis: 100%; margin: 2px 0 0; font-size: 12px; color: var(--color-ink-light); }

@media (max-width: 640px) {
  .cc-stage { grid-template-columns: 1fr; }
}
</style>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useGameJourney } from '@/composables/useGameJourney'

/**
 * 描红跟画 · 闯关独家玩法（替代记忆对画）
 * ------------------------------------------------------------------
 * 名作淡淡垫底，笔画一条条给出引导虚线 + 起笔点；学员顺着虚线描。
 * 描时实时纠错放在侧栏：偏离时侧栏变红并提示往哪个方向修正，贴合百分比实时更新；
 * 笔迹本身统一墨色，保持画面干净——纠错看得见，但不会把画画成红黑相间。
 * 与看图页、拼豆、自由画板都不同——它像教练一样手把手带你走笔顺。
 */
const props = defineProps({
  src: { type: String, default: '' },
  title: { type: String, default: '名作' },
  painter: { type: String, default: '' },
  lid: { type: [String, Number], default: '' },
  kind: { type: String, default: 'bamboo' }
})
const emit = defineEmits(['draw', 'composed'])

const { saveArtwork } = useGameJourney()

const W = 320, H = 220
const canvasRef = ref(null)
const imgRef = ref(null)
const strokeIdx = ref(0)
const strokeScores = ref([])
const phase = ref('trace') // trace | done
const drawing = ref(false)
const curPts = ref([])
const lastScore = ref(null)
const saved = ref(false)
const onTrackCount = ref(0) // 当前笔落在引导线上的点数（实时纠错统计）

const BRUSHES = [
  { key: 'center', label: '中锋', width: 3, color: '#2b2b2b' },
  { key: 'side', label: '侧锋', width: 9, color: '#4a4038' },
  { key: 'dot', label: '点苔', width: 5, color: '#1f1f1f' }
]
const brush = ref('center')
const curBrush = computed(() => BRUSHES.find((b) => b.key === brush.value) || BRUSHES[0])

// 按题材给一组精简的写意笔画（viewBox 0 0 320 220），3 条为主，易上手
const STROKE_SET = {
  bamboo: [
    { d: 'M96,212 C102,150 104,92 110,28', w: 6, label: '立主竿' },
    { d: 'M150,212 C154,158 156,108 162,52', w: 5, label: '写副竿' },
    { d: 'M110,96 C140,80 168,74 196,60', w: 4, label: '撇叶势' }
  ],
  plum: [
    { d: 'M52,212 C92,172 104,124 154,104 C196,88 226,72 260,44', w: 8, label: '立主干' },
    { d: 'M154,104 C164,74 154,50 142,26', w: 4, label: '出分枝' },
    { d: 'M196,88 C214,64 236,58 258,60', w: 4, label: '发新枝' }
  ],
  mountain: [
    { d: 'M18,152 C74,96 122,104 168,136', w: 3, label: '远山' },
    { d: 'M90,196 C126,112 168,66 210,118 C232,146 252,150 296,164', w: 4, label: '主峰' },
    { d: 'M18,204 C92,182 152,200 224,186', w: 3, label: '近坡' }
  ],
  figure: [
    { d: 'M162,112 C132,150 122,196 120,212 L212,212 C210,188 200,150 180,112', w: 4, label: '衣袍轮廓' },
    { d: 'M172,124 C168,156 168,186 170,208', w: 3, label: '衣纹' },
    { d: 'M144,136 C160,150 186,150 202,136', w: 3, label: '披肩' }
  ],
  flower: [
    { d: 'M64,206 C104,176 128,140 168,118', w: 5, label: '花枝' },
    { d: 'M168,118 C196,96 224,88 258,84', w: 4, label: '枝梢' },
    { d: 'M120,158 C146,140 150,112 146,86', w: 4, label: '旁枝' }
  ],
  bird: [
    { d: 'M96,150 C132,118 178,116 214,140', w: 5, label: '鸟身' },
    { d: 'M214,140 C240,128 258,110 272,88', w: 4, label: '尾羽' },
    { d: 'M120,150 C130,180 150,196 178,200', w: 4, label: '枝干' }
  ]
}
const strokes = computed(() => STROKE_SET[props.kind] || STROKE_SET.bamboo)
const curStroke = computed(() => strokes.value[strokeIdx.value] || strokes.value[0])
const progressText = computed(() => `第 ${Math.min(strokeIdx.value + 1, strokes.value.length)} / ${strokes.value.length} 笔`)
const guidePoints = computed(() => samplePath(curStroke.value?.d || ''))
const startPoint = computed(() => guidePoints.value[0] || [0, 0])

// 描时实时纠错：当前笔的贴合状态、百分比与方向提示
const liveRatio = ref(0)          // 当前笔已描部分中“在轨”的比例 0-100
const liveOff = ref(false)        // 当前落笔是否偏离引导线
const liveDir = ref('')           // 偏离方向提示：往左/右/上/下
const hintFrom = ref(null)        // 偏离时：笔尖位置 [x,y]
const hintTo = ref(null)          // 偏离时：引导线上最近的正确位置 [x,y]
const TRACK_R = 18                // 在轨判定半径（画布坐标）

/** 点到引导线的最近距离与最近引导点 */
function nearestOnGuide(p, guide) {
  let min = Infinity
  let near = null
  for (const [gx, gy] of guide) {
    const d = Math.hypot(p.x - gx, p.y - gy)
    if (d < min) { min = d; near = [gx, gy] }
  }
  return { dist: min, near }
}

/** 偏离时给出“往哪边修正”的提示 */
function directionHint(p, near) {
  if (!near) return '回到虚线上'
  const dx = near[0] - p.x
  const dy = near[1] - p.y
  if (Math.abs(dx) > Math.abs(dy) * 1.2) return dx > 0 ? '往右一点 →' : '← 往左一点'
  if (Math.abs(dy) > Math.abs(dx) * 1.2) return dy > 0 ? '往下一点 ↓' : '↑ 往上一点'
  return '贴着虚线走'
}

const liveLabel = computed(() => {
  if (liveOff.value) return liveDir.value || '偏了，回到虚线'
  if (liveRatio.value >= 80) return '很稳，保持住！'
  if (liveRatio.value >= 50) return '方向对了，继续'
  return '顺着虚线慢慢描'
})

const totalScore = computed(() => {
  if (!strokeScores.value.length) return 0
  return Math.round(strokeScores.value.reduce((a, b) => a + b, 0) / strokeScores.value.length)
})

const strokeFeedback = (s) => {
  if (s >= 85) return '这一笔稳、准，笔势很到位'
  if (s >= 65) return '贴着引导走，已经有几分像了'
  if (s >= 40) return '大方向对，再贴近虚线一点更好'
  return '别急，从起点顺着虚线慢慢描'
}
const totalFeedback = computed(() => {
  const s = totalScore.value
  if (s >= 85) return '整幅描得有模有样，笔顺和走势都抓住了！'
  if (s >= 65) return '形神初具，笔画再稳一点就更像了。'
  if (s >= 40) return '骨架已经出来，顺着虚线再描一遍会更贴合。'
  return '先认准起笔点，一笔一笔跟着虚线走，会越来越准。'
})

/** 把 SVG path 采样成点，用于贴合度估算 */
function samplePath(d, n = 90) {
  try {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('width', '0')
    svg.setAttribute('height', '0')
    svg.style.position = 'absolute'
    svg.style.opacity = '0'
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    path.setAttribute('d', d)
    svg.appendChild(path)
    document.body.appendChild(svg)
    const len = path.getTotalLength()
    const pts = []
    for (let i = 0; i <= n; i++) {
      const pt = path.getPointAtLength((len * i) / n)
      pts.push([pt.x, pt.y])
    }
    document.body.removeChild(svg)
    return pts
  } catch (e) {
    return []
  }
}

function clearCanvas() {
  const c = canvasRef.value
  if (!c) return
  const ctx = c.getContext('2d')
  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = '#faf6ee'
  ctx.fillRect(0, 0, W, H)
  // 名作淡淡垫底，导出时作品也有底味
  const img = imgRef.value
  if (img && img.complete && img.naturalWidth) {
    try {
      ctx.save()
      ctx.globalAlpha = 0.14
      ctx.drawImage(img, 0, 0, W, H)
      ctx.restore()
    } catch (e) { /* 跨域图片忽略 */ }
  }
}

function pointOf(e) {
  const r = canvasRef.value.getBoundingClientRect()
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }
}

function onDown(e) {
  if (phase.value !== 'trace') return
  drawing.value = true
  onTrackCount.value = 0
  liveRatio.value = 0
  liveOff.value = false
  liveDir.value = ''
  curPts.value = []
  const p = pointOf(e)
  // 起点若离引导线太远，也给一次提示
  const { dist, near } = nearestOnGuide(p, guidePoints.value)
  if (dist > TRACK_R) {
    liveOff.value = true
    liveDir.value = directionHint(p, near)
    hintFrom.value = [p.x, p.y]
    hintTo.value = near
  } else onTrackCount.value = 1
  curPts.value = [p]
  emit('draw')
}

function onMove(e) {
  if (!drawing.value || phase.value !== 'trace') return
  const p = pointOf(e)
  const prev = curPts.value[curPts.value.length - 1]
  curPts.value = [...curPts.value, p]

  // 实时判定：贴着线走是墨色，偏离立即变红并提示方向
  const { dist, near } = nearestOnGuide(p, guidePoints.value)
  const onTrack = dist <= TRACK_R
  if (onTrack) onTrackCount.value += 1
  liveOff.value = !onTrack
  liveDir.value = onTrack ? '' : directionHint(p, near)
  // 偏离时给出笔尖→正确位置的指引；回到线上就隐藏
  if (onTrack) { hintFrom.value = null; hintTo.value = null }
  else { hintFrom.value = [p.x, p.y]; hintTo.value = near }
  liveRatio.value = Math.round(onTrackCount.value / curPts.value.length * 100)

  const c = canvasRef.value
  const ctx = c.getContext('2d')
  const b = curBrush.value
  // 笔迹统一墨色，不再逐段变色：纠错交给侧栏，画面保持干净
  ctx.strokeStyle = b.color
  ctx.lineWidth = b.width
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
  if (!curPts.value.length) return
  // 贴合度直接取实时在轨比例（与描红过程中看到的反馈一致）
  const guide = samplePath(curStroke.value.d)
  const cover = guide.length
    ? guide.filter(([gx, gy]) => curPts.value.some((p) => Math.hypot(p.x - gx, p.y - gy) < 22)).length / guide.length
    : 0
  const onTrack = curPts.value.length ? onTrackCount.value / curPts.value.length : 0
  lastScore.value = Math.max(40, Math.min(99, Math.round(onTrack * 60 + cover * 40)))
  // 收笔后清掉实时提示，交给本笔小结
  liveOff.value = false
  liveDir.value = ''
  hintFrom.value = null
  hintTo.value = null
}

function nextStroke() {
  strokeScores.value = [...strokeScores.value, lastScore.value ?? 0]
  lastScore.value = null
  curPts.value = []
  if (strokeScores.value.length >= strokes.value.length) {
    phase.value = 'done'
    if (totalScore.value > 0) emit('composed', strokes.value.length)
  } else {
    strokeIdx.value += 1
    clearCanvas()
  }
}

function restart() {
  strokeIdx.value = 0
  strokeScores.value = []
  lastScore.value = null
  curPts.value = []
  onTrackCount.value = 0
  liveRatio.value = 0
  liveOff.value = false
  liveDir.value = ''
  hintFrom.value = null
  hintTo.value = null
  saved.value = false
  phase.value = 'trace'
  clearCanvas()
}

function save() {
  const c = canvasRef.value
  if (!c) return
  saveArtwork({ lid: props.lid, title: props.title, data: c.toDataURL('image/jpeg', 0.7) })
  saved.value = true
}

onMounted(clearCanvas)
watch(() => props.src, () => { restart() })
watch(() => props.kind, () => { restart() })
</script>

<template>
  <div class="trace-challenge">
    <div class="tc-head">
      <span class="tc-badge">闯关独家 · 描红跟画</span>
      <b>名作垫底，顺着虚线描，每笔都有反馈</b>
      <span class="tc-step">{{ progressText }}</span>
    </div>

    <div class="tc-stage">
      <div class="tc-art">
        <img v-if="src" ref="imgRef" :src="src" :alt="title" @load="clearCanvas" />
        <div v-else ref="imgRef" class="tc-art-ph">{{ title }}</div>
        <svg v-if="phase === 'trace'" class="tc-guide" viewBox="0 0 320 220" preserveAspectRatio="none">
          <path
            v-for="(s, i) in strokes" :key="s.d + i" :d="s.d"
            :class="{ current: i === strokeIdx }"
            :stroke-width="s.w + (i === strokeIdx ? 1 : 0)"
          />
          <circle
            v-if="curStroke && phase === 'trace'" :cx="startPoint[0]" :cy="startPoint[1]"
            r="6" class="tc-start"
          />
          <text
            v-if="phase === 'trace'" :x="startPoint[0] + 10" :y="startPoint[1] - 6"
            class="tc-start-label"
          >起点</text>
          <!-- 偏离指引：笔尖 → 引导线上最近的正确位置，带箭头与靶心 -->
          <g v-if="phase === 'trace' && liveOff && hintFrom && hintTo" class="tc-hint">
            <line
              :x1="hintFrom[0]" :y1="hintFrom[1]" :x2="hintTo[0]" :y2="hintTo[1]"
              class="tc-hint-arrow" marker-end="url(#tc-arrowhead)"
            />
            <circle :cx="hintTo[0]" :cy="hintTo[1]" r="9" class="tc-hint-target" />
          </g>
          <defs>
            <marker id="tc-arrowhead" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto" markerUnits="strokeWidth">
              <path d="M0,0 L6,3 L0,6 Z" fill="#c0392b" />
            </marker>
          </defs>
        </svg>
        <canvas
          ref="canvasRef" :width="W" :height="H"
          @pointerdown="onDown" @pointermove="onMove"
          @pointerup="onUp" @pointerleave="onUp"
        ></canvas>
        <span class="tc-paper-tag">我的宣纸</span>
      </div>

      <div class="tc-side">
        <div class="tc-now">
          <span class="tc-now-label">正在描</span>
          <b>{{ phase === 'done' ? '全部完成' : curStroke?.label }}</b>
          <small>{{ painter || '名作' }} · {{ title }}</small>
        </div>
        <div class="tc-dots">
          <span
            v-for="(s, i) in strokes" :key="i" class="tc-dot"
            :class="{ on: i < strokeScores.length, now: i === strokeIdx && phase === 'trace' }"
          >{{ i < strokeScores.length ? '✓' : i + 1 }}</span>
        </div>
        <!-- 描的过程中实时纠错：偏离变红、告诉往哪边修正 -->
        <div v-if="drawing && phase === 'trace'" class="tc-live" :class="{ off: liveOff }">
          <div class="tc-live-top">
            <span class="tc-live-label">{{ liveOff ? '偏离了' : '跟得不错' }}</span>
            <span class="tc-live-pct">{{ liveRatio }}%</span>
          </div>
          <div class="tc-live-bar"><i :style="{ width: liveRatio + '%' }"></i></div>
          <p class="tc-live-dir">{{ liveLabel }}</p>
        </div>
        <div v-else-if="lastScore !== null && phase === 'trace'" class="tc-feedback">
          <span class="tc-score-num">{{ lastScore }}</span>
          <span class="tc-score-unit">本笔贴合</span>
          <p>{{ strokeFeedback(lastScore) }}</p>
        </div>
        <div v-if="phase === 'done'" class="tc-feedback done">
          <span class="tc-score-num">{{ totalScore }}</span>
          <span class="tc-score-unit">总贴合度</span>
          <p>{{ totalFeedback }}</p>
        </div>
      </div>
    </div>

    <div class="tc-toolbar">
      <template v-if="phase === 'trace'">
        <div class="tc-brushes">
          <button
            v-for="b in BRUSHES" :key="b.key" type="button"
            :class="{ on: brush === b.key }" @click="brush = b.key"
          >{{ b.label }}</button>
        </div>
        <div class="tc-actions">
          <button type="button" class="tc-btn" @click="restart">重描</button>
          <button
            type="button" class="tc-btn primary" :disabled="lastScore === null"
            @click="nextStroke"
          >{{ strokeIdx >= strokes.length - 1 ? '完成 →' : '下一笔 →' }}</button>
        </div>
      </template>
      <template v-else>
        <div class="tc-actions wide">
          <button type="button" class="tc-btn" @click="restart">再描一遍</button>
          <button type="button" class="tc-btn keep" :disabled="saved" @click="save">
            {{ saved ? '✓ 已入画廊' : '存入画廊' }}
          </button>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.trace-challenge { background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: 16px 18px; margin-bottom: 16px; }
.tc-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }
.tc-badge { font-size: 11px; color: #fff; background: var(--color-accent); border-radius: 999px; padding: 3px 10px; }
.tc-head b { font-family: var(--font-serif); font-size: 14px; color: var(--color-ink); }
.tc-step { margin-left: auto; font-size: 12px; color: var(--color-muted); }
.tc-stage { display: grid; grid-template-columns: 1.35fr 1fr; gap: 16px; }
.tc-art { position: relative; border: 1px solid #d9cbb0; border-radius: var(--radius-sm); overflow: hidden; background: #faf6ee; aspect-ratio: 320 / 220; }
.tc-art img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: .18; display: block; }
.tc-art-ph { position: absolute; inset: 0; display: grid; place-items: center; font-family: var(--font-serif); color: var(--color-muted); font-size: 15px; opacity: .3; }
.tc-guide { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 2; }
.tc-guide path { fill: none; stroke: #b9ae9a; stroke-width: 2; stroke-dasharray: 6 6; stroke-linecap: round; opacity: .45; }
.tc-guide path.current { stroke: #8c4b3e; stroke-width: 3; opacity: .85; }
.tc-start { fill: #8c4b3e; animation: tc-pulse 1.4s ease-in-out infinite; }
.tc-start-label { fill: #8c4b3e; font-size: 9px; font-family: var(--font-serif); }
@keyframes tc-pulse { 0%, 100% { r: 5; opacity: .9; } 50% { r: 8; opacity: .35; } }
/* 偏离指引：笔尖→正确位置的箭头 + 靶心 */
.tc-hint-arrow { stroke: #c0392b; stroke-width: 2; stroke-dasharray: 5 4; stroke-linecap: round; }
.tc-hint-target { fill: rgba(192,57,43,.12); stroke: #c0392b; stroke-width: 2; animation: tc-target-pulse 1s ease-in-out infinite; }
@keyframes tc-target-pulse { 0%, 100% { opacity: 1; } 50% { opacity: .45; } }
.tc-art canvas { position: absolute; inset: 0; display: block; width: 100%; height: 100%; touch-action: none; cursor: crosshair; }
.tc-paper-tag { position: absolute; left: 8px; bottom: 6px; font-size: 10px; color: #b9ae9a; }
.tc-side { display: flex; flex-direction: column; gap: 12px; }
.tc-now { display: flex; flex-direction: column; gap: 3px; }
.tc-now-label { font-size: 11px; color: var(--color-muted); }
.tc-now b { font-family: var(--font-serif); font-size: 18px; color: var(--color-ink); }
.tc-now small { font-size: 11px; color: var(--color-muted); }
.tc-dots { display: flex; gap: 8px; }
.tc-dot { width: 26px; height: 26px; border-radius: 50%; border: 1px solid var(--color-line); display: grid; place-items: center; font-size: 12px; color: var(--color-muted); }
.tc-dot.on { background: #4a7a4a; color: #fff; border-color: #4a7a4a; }
.tc-dot.now { border-color: var(--color-accent); color: var(--color-accent); box-shadow: 0 0 0 2px rgba(140,75,62,.15); }
.tc-feedback { margin-top: auto; background: var(--color-paper); border: 1px solid var(--color-line); border-radius: var(--radius-sm); padding: 10px 12px; }
.tc-feedback.done { border-color: #c9bb9f; }
.tc-score-num { font-family: var(--font-serif); font-size: 30px; color: var(--color-accent); line-height: 1; }
/* 描时实时纠错条 */
.tc-live { margin-top: auto; background: #f2f7f2; border: 1px solid #9dbb9d; border-radius: var(--radius-sm); padding: 10px 12px; transition: background .15s, border-color .15s; }
.tc-live.off { background: #fdf1ef; border-color: #d88c80; }
.tc-live-top { display: flex; align-items: baseline; justify-content: space-between; }
.tc-live-label { font-size: 12px; color: #3d6b3d; font-weight: 600; }
.tc-live.off .tc-live-label { color: #c0392b; }
.tc-live-pct { font-family: var(--font-serif); font-size: 20px; color: #3d6b3d; }
.tc-live.off .tc-live-pct { color: #c0392b; }
.tc-live-bar { height: 6px; border-radius: 999px; background: rgba(0,0,0,.06); margin: 8px 0 6px; overflow: hidden; }
.tc-live-bar i { display: block; height: 100%; border-radius: 999px; background: #4a7a4a; transition: width .1s; }
.tc-live.off .tc-live-bar i { background: #c0392b; }
.tc-live-dir { font-size: 12px; color: var(--color-ink-light); margin: 0; line-height: 1.6; }
.tc-score-unit { font-size: 12px; color: var(--color-muted); }
.tc-feedback p { margin: 4px 0 0; font-size: 12px; color: var(--color-ink-light); line-height: 1.6; }
.tc-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-top: 14px; }
.tc-brushes { display: flex; gap: 6px; }
.tc-brushes button { border: 1px solid var(--color-line); background: var(--color-card); color: var(--color-muted); border-radius: var(--radius-sm); padding: 6px 12px; font-size: 12px; cursor: pointer; }
.tc-brushes button.on { border-color: var(--color-accent); color: var(--color-accent); background: #fbf5f0; }
.tc-actions { display: flex; gap: 8px; }
.tc-actions.wide { margin-left: auto; }
.tc-btn { border: 1px solid var(--color-line); background: var(--color-card); color: var(--color-ink-light); border-radius: var(--radius-sm); padding: 7px 14px; font-size: 12px; cursor: pointer; }
.tc-btn.primary { border-color: var(--color-accent); background: var(--color-accent); color: #fff; }
.tc-btn.keep { border-color: #a8791f; color: #a8791f; }
.tc-btn:disabled { opacity: .55; cursor: default; }

@media (max-width: 640px) {
  .tc-stage { grid-template-columns: 1fr; }
  .tc-side { flex-direction: row; flex-wrap: wrap; align-items: center; }
  .tc-feedback { margin-top: 0; flex-basis: 100%; }
}
</style>

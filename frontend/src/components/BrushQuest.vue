<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { QUEST_ACTS, buildBrushQuest } from '@/data/brushQuest'
import { evaluateStroke, pointOnTrack, trackLength } from '@/data/brushCoach'

/**
 * 闯关第二段 · 「笔法四幕」
 * ------------------------------------------------------------------
 * 去掉与「跟着大师学作画」重复的十步临摹 / 画板 / 描红 / 拼画，
 * 完全依据「笔墨图式交互赏析」里的九种笔法重新组织：
 *   ① 溯源：这笔法怎么来的（来历故事 + 来历题）
 *   ② 辨法：三个特点 + 四维属性，两道辨析题
 *   ③ 试笔：在宣纸画布上亲手落一笔，按该笔法专属标准判「妙 / 好 / 再试」
 *   ④ 入画：把笔法用回画面 + 落款盖章，领取笔法印
 * 判分数据通过 complete 事件交给关卡页，进现有成绩 / 进度体系。
 */
const props = defineProps({
  lesson: { type: Object, default: null }
})
const emit = defineEmits(['complete', 'progress'])

const quest = computed(() => buildBrushQuest(props.lesson))

/* ---------- 四幕进度状态 ---------- */
const act = ref('origin')
const originPicked = ref(-1)
const senseIdx = ref(0)
const sensePicked = ref(-1)
const senseResults = ref([null, null])
const applyPicked = ref(-1)
const sealed = ref(false)

const originCorrect = computed(() => originPicked.value >= 0 && originPicked.value === quest.value.origin.answer)
const currentSense = computed(() => quest.value.sense[senseIdx.value] || quest.value.sense[0])
const senseCorrect = computed(() => senseResults.value.filter((r) => r === true).length)
const senseDone = computed(() => senseResults.value.every((r) => r !== null))
const applyCorrect = computed(() => applyPicked.value >= 0 && applyPicked.value === quest.value.apply.answer)

const canOpen = computed(() => ({
  origin: true,
  sense: originPicked.value >= 0,
  paint: senseDone.value,
  apply: strokePassed.value
}))
const actDone = computed(() => ({
  origin: originPicked.value >= 0,
  sense: senseDone.value,
  paint: strokePassed.value,
  apply: applyPicked.value >= 0 && sealed.value
}))
const walked = computed(() => originPicked.value >= 0 && senseDone.value && strokePassed.value && applyPicked.value >= 0 && sealed.value)

function optClass(picked, answer, i) {
  return {
    picked: picked === i,
    right: picked >= 0 && i === answer,
    wrong: picked >= 0 && picked === i && i !== answer
  }
}
function optMark(picked, answer, i) {
  if (picked < 0) return ''
  if (i === answer) return '✓'
  if (picked === i) return '✕'
  return ''
}

function goAct(key, force = false) {
  if (!key) return
  if (!force && !canOpen.value[key]) return
  act.value = key
  if (key === 'paint') nextTick(startPaint)
}
function pickOrigin(i) {
  if (originPicked.value >= 0) return
  originPicked.value = i
}
function pickSense(i) {
  if (sensePicked.value >= 0) return
  sensePicked.value = i
  const next = [...senseResults.value]
  next[senseIdx.value] = i === currentSense.value.answer
  senseResults.value = next
}
function nextSense() {
  if (sensePicked.value < 0) return
  if (senseIdx.value < quest.value.sense.length - 1) {
    senseIdx.value += 1
    sensePicked.value = -1
    return
  }
  goAct('paint')
}
function pickApply(i) {
  if (applyPicked.value >= 0) return
  applyPicked.value = i
}
function stampSeal() {
  if (!applyCorrect.value || sealed.value) return
  sealed.value = true
}
function finish() {
  if (!sealed.value) return
  emit('complete', {
    originCorrect: originCorrect.value,
    senseCorrect: senseCorrect.value,
    senseTotal: quest.value.sense.length,
    strokeTier: strokeTier.value,
    applyCorrect: applyCorrect.value,
    sealed: sealed.value,
    badge: quest.value.badge,
    work: quest.value.work,
    group: quest.value.id
  })
}

/* ---------- 试笔画布（480 × 320 逻辑坐标，与赏析页试炼同源） ---------- */
const W = 480
const H = 320
const canvas = ref(null)
let raf = null
let dpr = 1
let userStrokes = []
let curUser = null
let drawing = false
let rewards = []
let demoStart = 0
let strokeDownAt = 0

const strokeTried = ref(0)
const strokeTier = ref('')
const strokeMark = ref('')
const strokeLine = ref('')
const strokePassed = computed(() => strokeTier.value === 'good' || strokeTier.value === 'ok')
const dotLit = ref([false, false, false])
const dotTimes = [0, 0, 0]

const practiced = computed(() => strokeTried.value > 0)

function resetDots() {
  dotLit.value = [false, false, false]
  dotTimes.fill(0)
}

function clearPaint(silent = false) {
  userStrokes = []
  curUser = null
  drawing = false
  rewards = []
  resetDots()
  if (!silent) {
    strokeTier.value = ''
    strokeMark.value = ''
    strokeLine.value = ''
  }
}

function reset() {
  act.value = 'origin'
  originPicked.value = -1
  senseIdx.value = 0
  sensePicked.value = -1
  senseResults.value = [null, null]
  applyPicked.value = -1
  sealed.value = false
  strokeTried.value = 0
  clearPaint()
  demoStart = 0
}

/* ---------- 画布绘制辅助 ---------- */
function sampleTrack(track, n = 18) {
  const out = []
  const len = trackLength(track)
  for (let k = 0; k <= n; k++) {
    const p = pointOnTrack(track, k / n)
    out.push({ x: p[0], y: p[1], f: len ? (k / n) * len : k / n })
  }
  return out
}

function softBlob(g, x, y, r, alpha, rgb = '44,50,58') {
  const gr = g.createRadialGradient(x, y, 0, x, y, r)
  gr.addColorStop(0, `rgba(${rgb},${alpha})`)
  gr.addColorStop(1, `rgba(${rgb},0)`)
  g.fillStyle = gr
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  g.fill()
}

function drawBand(g, pts, widths, fill) {
  g.fillStyle = fill
  g.beginPath()
  // 上沿
  const upper = []
  const lower = []
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]
    const prev = pts[Math.max(0, i - 1)]
    const next = pts[Math.min(pts.length - 1, i + 1)]
    const dx = next.x - prev.x
    const dy = next.y - prev.y
    const d = Math.hypot(dx, dy) || 1
    const nx = -dy / d
    const ny = dx / d
    const w = (typeof widths === 'number' ? widths : widths[i]) / 2
    upper.push([p.x + nx * w, p.y + ny * w])
    lower.push([p.x - nx * w, p.y - ny * w])
  }
  upper.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])))
  for (let i = lower.length - 1; i >= 0; i--) g.lineTo(lower[i][0], lower[i][1])
  g.closePath()
  g.fill()
}

/** 笔法的「目标影」：先看见这一笔会画成什么形状 */
function drawTarget(g, id, track, now) {
  const pulse = 0.72 + Math.sin(now / 560) * 0.28
  g.save()
  g.lineCap = 'round'
  g.lineJoin = 'round'
  if (id === 'dots') {
    const dots = track.dots || []
    dots.forEach(([x, y], i) => {
      softBlob(g, x, y, 22, 0.1 * pulse)
      g.fillStyle = `rgba(70,76,82,${0.1 + i * 0.02})`
      g.beginPath()
      g.ellipse(x, y, 8, 6, -0.3, 0, Math.PI * 2)
      g.fill()
    })
  } else {
    const pts = sampleTrack(track, 22)
    if (id === 'longline') {
      for (const off of [-10, -3, 4, 11]) {
        g.strokeStyle = `rgba(54,62,68,${0.1 + 0.05 * pulse})`
        g.lineWidth = 2.6
        g.beginPath()
        pts.forEach((p, i) => {
          const x = p.x + Math.sin(i * 1.2 + off) * 2
          const y = p.y + off
          i ? g.lineTo(x, y) : g.moveTo(x, y)
        })
        g.stroke()
      }
    } else if (id === 'chop') {
      const widths = pts.map((_, i) => 30 - (i / pts.length) * 20)
      drawBand(g, pts, widths, `rgba(54,60,66,${0.1 + 0.04 * pulse})`)
      const e = pts[pts.length - 1]
      g.strokeStyle = `rgba(140,75,62,${0.4 + 0.15 * pulse})`
      g.lineWidth = 1.8
      for (const d of [-0.4, 0, 0.4]) {
        g.beginPath()
        g.moveTo(e.x, e.y)
        g.lineTo(e.x + Math.cos(d) * 22, e.y + Math.sin(d) * 22)
        g.stroke()
      }
    } else if (id === 'swirl') {
      const c = { x: 280, y: 150 }
      for (let r = 24; r < 110; r += 24) {
        softBlob(g, c.x, c.y, r + 14, 0.05 * pulse, '72,86,96')
        g.strokeStyle = `rgba(72,86,96,${0.12 + 0.05 * pulse})`
        g.lineWidth = 3
        g.beginPath()
        g.arc(c.x, c.y, r, 0.3, Math.PI * 1.7)
        g.stroke()
      }
      drawBand(g, sampleTrack(track, 26), pts.map((_, i) => 4 + Math.sin((i / pts.length) * Math.PI) * 3), `rgba(72,86,96,${0.1 + 0.04 * pulse})`)
    } else if (id === 'blank') {
      g.strokeStyle = `rgba(44,48,54,${0.18 + 0.08 * pulse})`
      g.lineWidth = 2.6
      g.beginPath()
      pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)))
      g.stroke()
      g.strokeStyle = `rgba(140,120,100,${0.3 + 0.12 * pulse})`
      g.lineWidth = 1.2
      g.setLineDash([5, 5])
      g.beginPath()
      g.roundRect(280, 96, 164, 138, 10)
      g.stroke()
      g.setLineDash([])
      g.fillStyle = `rgba(140,120,100,${0.55 + 0.15 * pulse})`
      g.font = 'bold 13px serif'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText('留白区 · 不用画', 362, 146)
      for (let i = 0; i < 3; i++) {
        g.beginPath()
        g.moveTo(310, 178 + i * 12)
        g.quadraticCurveTo(362, 172 + i * 12, 414, 178 + i * 12)
        g.stroke()
      }
    } else if (id === 'ink') {
      for (let i = 0; i < pts.length; i += 2) softBlob(g, pts[i].x, pts[i].y, 30 + (i % 3) * 4, 0.09 * pulse)
      drawBand(g, pts, pts.map((_, i) => 14 + Math.sin((i / pts.length) * Math.PI) * 8), `rgba(44,50,58,${0.1 + 0.04 * pulse})`)
    } else if (id === 'line') {
      drawBand(g, pts, pts.map((_, i) => 2.4 + Math.abs(Math.sin((i / pts.length) * Math.PI * 2.5)) * 4.4), `rgba(44,48,54,${0.13 + 0.04 * pulse})`)
    } else if (id === 'color') {
      const w = pts.map((_, i) => 16 + Math.sin((i / pts.length) * Math.PI) * 9)
      drawBand(g, pts, w.map((x) => x * 1.3), 'rgba(108,132,96,.1)')
      drawBand(g, pts, w, 'rgba(72,118,128,.11)')
      drawBand(g, pts, w.map((x) => x * 0.7), 'rgba(176,108,72,.09)')
      ;['176,108,72', '72,118,128', '108,132,96'].forEach((c, i) => {
        g.fillStyle = `rgba(${c},.8)`
        g.beginPath()
        g.arc(pts[0].x + 8 + i * 15, pts[0].y - 30, 5, 0, Math.PI * 2)
        g.fill()
      })
    } else {
      drawBand(g, pts, pts.map((_, i) => (i < 3 ? 6.5 : 4.2)), `rgba(44,48,54,${0.13 + 0.04 * pulse})`)
      const e = pts[pts.length - 1]
      g.fillStyle = `rgba(184,64,44,${0.32 + 0.18 * pulse})`
      g.fillRect(e.x + 4, e.y - 20, 12, 12)
    }
  }
  g.restore()
}

/** 朱红引导线：流动虚线 + 起笔圈 + 游动小笔尖；点苔则是三个待点亮圈 */
function drawGuide(g, id, track, now) {
  g.save()
  g.lineCap = 'round'
  g.lineJoin = 'round'
  if (track.kind === 'dots') {
    const dots = track.dots || []
    dots.forEach(([x, y], i) => {
      const lit = !!dotLit.value[i]
      const beat = (Math.sin(now / 430 + i * 1.15) + 1) / 2
      if (lit) {
        softBlob(g, x, y, 13, 0.9, '38,42,48')
        g.strokeStyle = 'rgba(184,64,44,.9)'
        g.lineWidth = 1.8
        g.beginPath()
        g.arc(x, y, 14, 0, Math.PI * 2)
        g.stroke()
        g.fillStyle = '#b8402c'
        g.beginPath()
        g.arc(x + 13, y - 11, 6, 0, Math.PI * 2)
        g.fill()
        g.fillStyle = '#fff'
        g.font = 'bold 8px sans-serif'
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.fillText('✓', x + 13, y - 10.5)
        const age = now - dotTimes[i]
        if (age >= 0 && age < 520) {
          const sp = age / 520
          g.strokeStyle = `rgba(184,64,44,${(1 - sp) * 0.7})`
          g.lineWidth = 2.2
          g.beginPath()
          g.arc(x, y, 14 + sp * 22, 0, Math.PI * 2)
          g.stroke()
        }
        return
      }
      const rr = 13 + beat * 5
      g.strokeStyle = 'rgba(184,64,44,.66)'
      g.lineWidth = 1.8
      g.setLineDash([4, 4])
      g.lineDashOffset = -now / 42
      g.beginPath()
      g.arc(x, y, rr, 0, Math.PI * 2)
      g.stroke()
      g.setLineDash([])
      g.fillStyle = `rgba(184,64,44,${0.14 + beat * 0.16})`
      g.beginPath()
      g.arc(x, y, rr, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = `rgba(60,64,70,${0.22 + beat * 0.12})`
      g.beginPath()
      g.ellipse(x, y, 4.4, 3.6, -0.3, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = '#fff'
      g.font = 'bold 9px sans-serif'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText(String(i + 1), x, y + 0.5)
    })
    g.restore()
    return
  }
  const pts = track.pts || []
  if (!pts.length) { g.restore(); return }
  g.strokeStyle = 'rgba(184,64,44,.58)'
  g.lineWidth = 2.4
  g.setLineDash([2, 10])
  g.lineDashOffset = -now / 26
  g.beginPath()
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  g.stroke()
  g.setLineDash([])
  const pulse = 1 + Math.sin(now / 320) * 0.16
  const x0 = pts[0][0]
  const y0 = pts[0][1]
  g.fillStyle = 'rgba(184,64,44,.16)'
  g.beginPath()
  g.arc(x0, y0, 13 * pulse, 0, Math.PI * 2)
  g.fill()
  g.strokeStyle = 'rgba(184,64,44,.88)'
  g.lineWidth = 2
  g.beginPath()
  g.arc(x0, y0, 13 * pulse, 0, Math.PI * 2)
  g.stroke()
  g.fillStyle = '#8c4b3e'
  g.font = 'bold 10px sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText('起', x0, y0 + 0.5)
  const [px, py] = pointOnTrack(track, (now / 2400) % 1)
  g.fillStyle = 'rgba(184,64,44,.22)'
  g.beginPath()
  g.arc(px, py, 13, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = '#b8402c'
  g.beginPath()
  g.arc(px, py, 5, 0, Math.PI * 2)
  g.fill()
  g.restore()
}

/** 看一笔示范：沿轨迹游走的小笔锋 + 渐显的示范线 */
function drawDemo(g, track, now) {
  if (!demoStart) return
  const age = now - demoStart
  if (age > 1800) { demoStart = 0; return }
  const p = Math.min(1, age / 1500)
  const eased = 1 - Math.pow(1 - p, 2)
  g.save()
  g.lineCap = 'round'
  g.lineJoin = 'round'
  if (track.kind === 'dots') {
    const dots = track.dots || []
    dots.forEach(([x, y], i) => {
      if (p > i / dots.length) {
        softBlob(g, x, y, 16, 0.85, '38,42,48')
      }
    })
    g.restore()
    return
  }
  const pts = sampleTrack(track, 20)
  const count = Math.max(1, Math.floor(pts.length * eased))
  g.strokeStyle = 'rgba(56,60,66,.55)'
  g.lineWidth = 4
  g.beginPath()
  for (let i = 0; i < count; i++) (i ? g.lineTo(pts[i].x, pts[i].y) : g.moveTo(pts[i].x, pts[i].y))
  g.stroke()
  const [tx, ty] = pointOnTrack(track, eased)
  g.fillStyle = 'rgba(184,64,44,.2)'
  g.beginPath()
  g.arc(tx, ty, 14, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = '#b8402c'
  g.beginPath()
  g.arc(tx, ty, 5.5, 0, Math.PI * 2)
  g.fill()
  g.restore()
}

/** 用户墨迹：不同笔法不同笔性（披麻细长、斧劈楔形、泼墨晕开、设色三层……） */
function drawStyledStroke(g, pts, id) {
  if (!pts || pts.length < 2) return
  g.save()
  g.lineCap = 'round'
  g.lineJoin = 'round'
  if (id === 'color') {
    const layers = [
      ['176,108,72', 0.24, 22],
      ['72,118,128', 0.2, 17],
      ['108,132,96', 0.2, 12]
    ]
    layers.forEach(([rgb, a, w]) => {
      g.strokeStyle = `rgba(${rgb},${a})`
      g.lineWidth = w
      g.beginPath()
      pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)))
      g.stroke()
    })
    g.restore()
    return
  }
  if (id === 'ink') {
    for (let i = 0; i < pts.length; i += 3) softBlob(g, pts[i].x, pts[i].y, 26, 0.16, '40,46,54')
  }
  const base = { longline: 2.8, chop: 15, swirl: 3.4, blank: 3, ink: 13, line: 4, composite: 6 }[id] || 3
  const rgb = { longline: '56,62,68', chop: '42,46,52', swirl: '62,74,84', blank: '40,44,50', ink: '38,42,48', line: '38,42,48', composite: '40,44,50' }[id] || '44,48,54'
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]
    const b = pts[i]
    const d = Math.hypot(b.x - a.x, b.y - a.y)
    const dt = Math.max(1, (b.t || 0) - (a.t || 0))
    const speed = d / dt
    const u = i / pts.length
    let w = base
    if (id === 'chop') w = base * (1 - u * 0.55)
    else if (id === 'composite') w = u < 0.2 ? base * (0.6 + u * 2) : base * (1 - (u - 0.2) * 0.45)
    else if (id === 'line') w = Math.min(4.8, Math.max(1.6, 4.4 - speed * 0.05))
    g.strokeStyle = `rgba(${rgb},.84)`
    g.lineWidth = Math.max(0.8, w)
    g.beginPath()
    g.moveTo(a.x, a.y)
    g.lineTo(b.x, b.y)
    g.stroke()
  }
  g.restore()
}

function drawRewards(g, now) {
  if (!rewards.length) return
  for (let i = rewards.length - 1; i >= 0; i--) {
    const r = rewards[i]
    const age = (now - r.t0) / 1000
    if (age > 2.4) { rewards.splice(i, 1); continue }
    const enter = Math.min(1, age / 0.28)
    const scale = enter < 0.7 ? 1.6 - (enter / 0.7) * 0.6 : 1 - (age > 1.7 ? ((age - 1.7) / 0.7) * 0.22 : 0)
    const alpha = age > 1.7 ? Math.max(0, 1 - (age - 1.7) / 0.7) : 1
    const x = Math.min(444, Math.max(36, r.x))
    const y = Math.min(282, Math.max(34, r.y - 32 - (age > 1.4 ? (age - 1.4) * 14 : 0)))
    if (age < 0.6) {
      const sp = age / 0.6
      g.save()
      g.globalAlpha = (1 - sp) * 0.8
      g.fillStyle = '#b8402c'
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI * 2 * k) / 6 + 0.4
        const d = 13 + sp * 28
        g.beginPath()
        g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 2.4 * (1 - sp * 0.6), 0, Math.PI * 2)
        g.fill()
      }
      g.restore()
    }
    g.save()
    g.translate(x, y)
    g.rotate(-0.1)
    g.scale(scale, scale)
    g.globalAlpha = alpha
    g.fillStyle = r.tier === 'good' ? '#b8402c' : r.tier === 'ok' ? '#8c4b3e' : '#7c7063'
    g.beginPath()
    g.roundRect(-16, -16, 32, 32, 4)
    g.fill()
    g.strokeStyle = 'rgba(255,253,248,.82)'
    g.lineWidth = 1.3
    g.strokeRect(-11.5, -11.5, 23, 23)
    g.fillStyle = '#fff'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    if (r.label.length >= 2) {
      g.font = 'bold 10px serif'
      g.fillText(r.label, 0, 1)
    } else {
      g.font = 'bold 17px serif'
      g.fillText(r.label, 0, 1)
    }
    g.restore()
  }
}

function render(now) {
  const c = canvas.value
  if (!c) { raf = null; return }
  const g = c.getContext('2d')
  if (!g) { raf = null; return }
  const q = quest.value
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  g.clearRect(0, 0, W, H)
  const bg = g.createLinearGradient(0, 0, 0, H)
  bg.addColorStop(0, '#fbf7ef')
  bg.addColorStop(1, '#efe8d9')
  g.fillStyle = bg
  g.fillRect(0, 0, W, H)
  // 宣纸细纹
  g.strokeStyle = 'rgba(140,120,95,.06)'
  g.lineWidth = 1
  for (let y = 26; y < H; y += 34) {
    g.beginPath()
    g.moveTo(0, y)
    g.lineTo(W, y)
    g.stroke()
  }
  // 角落小印
  g.fillStyle = 'rgba(140,75,62,.16)'
  g.font = 'bold 11px serif'
  g.textAlign = 'left'
  g.textBaseline = 'top'
  g.fillText(`${q.groupLabel} · ${q.name}`, 14, 12)
  drawTarget(g, q.id, q.track, now)
  drawGuide(g, q.id, q.track, now)
  drawDemo(g, q.track, now)
  if (q.track.kind !== 'dots') {
    for (const s of userStrokes) drawStyledStroke(g, s, q.id)
  }
  drawRewards(g, now)
  raf = requestAnimationFrame(render)
}

function startPaint() {
  const c = canvas.value
  if (!c) return
  dpr = Math.min(2, window.devicePixelRatio || 1)
  c.width = W * dpr
  c.height = H * dpr
  c.getContext('2d')?.setTransform(dpr, 0, 0, dpr, 0, 0)
  if (!raf) raf = requestAnimationFrame(render)
}
function stopPaint() {
  if (raf) { cancelAnimationFrame(raf); raf = null }
}

/* ---------- 指针交互 ---------- */
function posOf(e) {
  const r = canvas.value.getBoundingClientRect()
  return {
    x: Math.max(0, Math.min(W, ((e.clientX - r.left) / r.width) * W)),
    y: Math.max(0, Math.min(H, ((e.clientY - r.top) / r.height) * H)),
    t: performance.now()
  }
}
function onDown(e) {
  if (!canvas.value) return
  canvas.value.setPointerCapture?.(e.pointerId)
  const p = posOf(e)
  strokeDownAt = p.t
  drawing = true
  curUser = [p]
  if (quest.value.track.kind !== 'dots') userStrokes.push(curUser)
}
function onMove(e) {
  if (!drawing || !curUser) return
  const p = posOf(e)
  const last = curUser[curUser.length - 1]
  if (last && Math.hypot(p.x - last.x, p.y - last.y) < 2) return
  curUser.push(p)
}
function onUp() {
  if (!drawing) return
  drawing = false
  const stroke = curUser
  curUser = null
  if (!stroke || !stroke.length) return
  const q = quest.value
  // 点苔只点一下（单个点），在长度判断前单独处理
  if (q.track.kind === 'dots') {
    finishDotTap(stroke)
    return
  }
  if (stroke.length < 2) return
  const dur = (stroke[stroke.length - 1].t || 0) - (stroke[0].t || 0)
  if (dur < 12 && stroke.length < 2) return
  strokeTried.value += 1
  const res = evaluateStroke(q.id, stroke, dur, strokeTried.value - 1)
  const end = stroke[stroke.length - 1]
  rewards.push({ x: end.x, y: end.y, label: res.mark, tier: res.tier, t0: performance.now() })
  if (rewards.length > 4) rewards.shift()
  strokeTier.value = res.tier
  strokeMark.value = res.mark
  strokeLine.value = res.line
}

function finishDotTap(stroke) {
  const q = quest.value
  strokeTried.value += 1
  const now = performance.now()
  let len = 0
  for (let i = 1; i < stroke.length; i++) {
    len += Math.hypot(stroke[i].x - stroke[i - 1].x, stroke[i].y - stroke[i - 1].y)
  }
  const start = stroke[0]
  const end = stroke[stroke.length - 1]
  const showRes = (tier, mark, line, x, y) => {
    rewards.push({ x, y, label: mark, tier, t0: now })
    if (rewards.length > 4) rewards.shift()
    strokeTier.value = tier
    strokeMark.value = mark
    strokeLine.value = line
  }
  if (q.track.kind === 'dots' && dotLit.value.every(Boolean)) {
    resetDots()
  }
  if (len >= 42) {
    showRes('retry', '再试', '哈哈，你把墨点拖成线啦～点苔要轻轻点一下就好，盯住那三个亮圈！', end.x, end.y)
    return
  }
  const dots = q.track.dots || []
  let hit = -1
  let best = 999
  dots.forEach(([x, y], i) => {
    if (dotLit.value[i]) return
    const d = Math.hypot(start.x - x, start.y - y)
    if (d < best) { best = d; hit = i }
  })
  if (hit >= 0 && best <= 46) {
    const next = [...dotLit.value]
    next[hit] = true
    dotLit.value = next
    dotTimes[hit] = now
    const litCount = next.filter(Boolean).length
    if (litCount >= dots.length) {
      showRes('good', '妙', '咚！三个墨点全被你点亮啦——聚散有致，整座山一下提神了，试笔通关！', start.x, start.y)
    } else {
      showRes('ok', '咚', `咚！第 ${litCount} 个点亮啦～还有 ${dots.length - litCount} 个亮圈等着你点！`, start.x, start.y)
    }
    return
  }
  let nearLit = false
  dots.forEach(([x, y], i) => {
    if (dotLit.value[i] && Math.hypot(start.x - x, start.y - y) <= 38) nearLit = true
  })
  if (nearLit) showRes('retry', '再试', '这一点已经亮过啦～去点还没亮的那几个圈，一个个来！', start.x, start.y)
  else showRes('retry', '再试', '哎哟，点到圈外啦～轻轻点进朱红亮圈里，啪一下就行！', start.x, start.y)
}

function playDemo() {
  demoStart = performance.now()
  if (!raf) startPaint()
}

/* ---------- 生命周期与上报 ---------- */
watch(act, (val) => {
  if (val === 'paint') nextTick(startPaint)
  else stopPaint()
})
watch(() => props.lesson?.lid, () => {
  reset()
  nextTick(() => { if (act.value === 'paint') startPaint() })
})
watch([act, walked, practiced, originPicked, senseResults, strokePassed, sealed], () => {
  emit('progress', {
    act: act.value,
    total: QUEST_ACTS.length,
    reachedLast: walked.value,
    practiced: practiced.value
  })
}, { immediate: true, deep: true })

onMounted(() => { if (act.value === 'paint') nextTick(startPaint) })
onBeforeUnmount(stopPaint)

defineExpose({
  goAct,
  reset,
  setTab: (key) => goAct(key, true)
})
</script>

<template>
  <div class="bq">
    <!-- 本关笔法名片 -->
    <header class="bq-head">
      <div class="bq-id">
        <span class="bq-kicker"><i></i> 本关笔法 · {{ quest.groupLabel }}</span>
        <h2>{{ quest.name }}<span class="bq-short">{{ quest.short }}</span></h2>
        <p class="bq-analogy">「{{ quest.analogy }}」</p>
        <p class="bq-lesson">闯关名作：{{ lesson?.title || '本关图式' }}</p>
      </div>
      <div class="bq-dims" role="list" aria-label="笔法四维">
        <div v-for="d in quest.dims" :key="d.k" class="dim" role="listitem">
          <span>{{ d.k }}</span><b>{{ d.v }}</b>
        </div>
      </div>
    </header>

    <!-- 四幕导航 -->
    <nav class="bq-acts" aria-label="笔法四幕">
      <button
        v-for="(a, i) in QUEST_ACTS" :key="a.key" type="button" class="act-tab"
        :class="{ on: act === a.key, done: actDone[a.key], locked: !canOpen[a.key] }"
        :disabled="!canOpen[a.key]" @click="goAct(a.key)"
      >
        <span class="act-no">{{ actDone[a.key] ? '✓' : i + 1 }}</span>
        <span class="act-copy"><b>{{ a.name }}</b><small>{{ a.hint }}</small></span>
      </button>
    </nav>

    <div class="bq-body">
      <!-- 第一幕 · 溯源 -->
      <section v-if="act === 'origin'" class="act-panel origin-panel">
        <div class="story-scroll">
          <span class="scroll-seal">来历</span>
          <h3>{{ quest.name }}是怎么来的？</h3>
          <p class="story-text">{{ quest.story }}</p>
          <div class="story-foot">
            <span class="sf-tag">画法口诀</span>
            <p>{{ quest.action }}</p>
          </div>
        </div>
        <div class="q-card">
          <div class="q-head"><span>第一幕 · 溯源</span><em>来历题</em></div>
          <h3>{{ quest.origin.q }}</h3>
          <div class="q-opts">
            <button
              v-for="(opt, i) in quest.origin.options" :key="i" type="button" class="q-opt"
              :class="optClass(originPicked, quest.origin.answer, i)"
              :disabled="originPicked >= 0" @click="pickOrigin(i)"
            >
              <span class="opt-key">{{ 'ABCD'[i] }}</span>
              <span class="opt-txt">{{ opt }}</span>
              <span class="opt-mark">{{ optMark(originPicked, quest.origin.answer, i) }}</span>
            </button>
          </div>
          <transition name="fade">
            <div v-if="originPicked >= 0" class="q-feedback" :class="{ ok: originCorrect }">
              <b>{{ originCorrect ? '答对啦！' : '差一点：' }}</b>{{ quest.origin.explain }}
            </div>
          </transition>
          <div class="q-foot">
            <span />
            <button type="button" class="btn main" :disabled="originPicked < 0" @click="goAct('sense')">下一幕 · 辨法 →</button>
          </div>
        </div>
      </section>

      <!-- 第二幕 · 辨法 -->
      <section v-else-if="act === 'sense'" class="act-panel sense-panel">
        <div class="traits-col">
          <span class="col-tag">这笔法的三个模样</span>
          <div class="trait-cards">
            <article v-for="(t, i) in quest.traits" :key="t.title" class="trait-card">
              <span class="tc-no">0{{ i + 1 }}</span>
              <h4>{{ t.title }}</h4>
              <p>{{ t.note }}</p>
            </article>
          </div>
          <div class="dim-note">
            <span v-for="d in quest.dims" :key="d.k"><em>{{ d.k }}</em>{{ d.v }}</span>
          </div>
        </div>
        <div class="q-card">
          <div class="q-head"><span>第二幕 · 辨法</span><em>第 {{ senseIdx + 1 }} / {{ quest.sense.length }} 题</em></div>
          <h3>{{ currentSense.q }}</h3>
          <div class="q-opts">
            <button
              v-for="(opt, i) in currentSense.options" :key="i" type="button" class="q-opt"
              :class="optClass(sensePicked, currentSense.answer, i)"
              :disabled="sensePicked >= 0" @click="pickSense(i)"
            >
              <span class="opt-key">{{ 'ABCD'[i] }}</span>
              <span class="opt-txt">{{ opt }}</span>
              <span class="opt-mark">{{ optMark(sensePicked, currentSense.answer, i) }}</span>
            </button>
          </div>
          <transition name="fade">
            <div v-if="sensePicked >= 0" class="q-feedback" :class="{ ok: senseResults[senseIdx] }">
              <b>{{ senseResults[senseIdx] ? '答对啦！' : '差一点：' }}</b>{{ currentSense.explain }}
            </div>
          </transition>
          <div class="q-foot">
            <span class="q-score">辨法答对 {{ senseCorrect }} / {{ quest.sense.length }}</span>
            <button type="button" class="btn main" :disabled="sensePicked < 0" @click="nextSense">
              {{ senseIdx < quest.sense.length - 1 ? '下一题 →' : '下一幕 · 试笔 →' }}
            </button>
          </div>
        </div>
      </section>

      <!-- 第三幕 · 试笔 -->
      <section v-else-if="act === 'paint'" class="act-panel paint-panel">
        <div class="paint-left">
          <div class="paint-top">
            <span class="p-tag">{{ quest.name }} · 试笔</span>
            <span class="p-tip">{{ quest.track.tip }}</span>
          </div>
          <div class="canvas-wrap">
            <canvas
              ref="canvas" class="quest-canvas" width="480" height="320"
              @pointerdown.prevent="onDown" @pointermove.prevent="onMove"
              @pointerup.prevent="onUp" @pointerleave.prevent="onUp" @pointercancel.prevent="onUp"
            ></canvas>
            <span class="canvas-tag">{{ quest.word }}</span>
          </div>
          <div class="paint-ctrls">
            <button type="button" class="btn ghost" @click="playDemo">▶ 看一笔示范</button>
            <button type="button" class="btn ghost" @click="clearPaint">↺ 重画一笔</button>
          </div>
        </div>
        <div class="paint-right">
          <div class="paint-invite">
            <span class="pi-badge">试 · 笔</span>
            <p>{{ quest.invite }}</p>
          </div>
          <div class="paint-rule">
            <h4>这一笔，考你什么？</h4>
            <ul>
              <li v-for="t in quest.traits" :key="t.title"><b>{{ t.title }}</b><span>{{ t.note }}</span></li>
            </ul>
          </div>
          <div class="paint-result" :class="strokeTier || 'idle'">
            <span class="pr-mark">{{ strokeTier ? strokeMark : '墨' }}</span>
            <div>
              <b v-if="strokeTier">{{ strokeTier === 'good' ? '妙！这一笔成了' : strokeTier === 'ok' ? '有味道了，还能更妙' : '再试一次' }}</b>
              <b v-else>按住毛笔，在纸上落一笔</b>
              <p>{{ strokeTier ? strokeLine : (strokeTried ? '抬笔后会盖印点评' : '顺着朱红虚线走，别怕画歪') }}</p>
            </div>
          </div>
          <div class="q-foot">
            <span />
            <button type="button" class="btn main" :disabled="!strokePassed" @click="goAct('apply')">下一幕 · 入画 →</button>
          </div>
        </div>
      </section>

      <!-- 第四幕 · 入画 -->
      <section v-else class="act-panel apply-panel">
        <div class="q-card">
          <div class="q-head"><span>第四幕 · 入画</span><em>运用题</em></div>
          <h3>{{ quest.apply.q }}</h3>
          <div class="q-opts">
            <button
              v-for="(opt, i) in quest.apply.options" :key="i" type="button" class="q-opt"
              :class="optClass(applyPicked, quest.apply.answer, i)"
              :disabled="applyPicked >= 0" @click="pickApply(i)"
            >
              <span class="opt-key">{{ 'ABCD'[i] }}</span>
              <span class="opt-txt">{{ opt }}</span>
              <span class="opt-mark">{{ optMark(applyPicked, quest.apply.answer, i) }}</span>
            </button>
          </div>
          <transition name="fade">
            <div v-if="applyPicked >= 0" class="q-feedback" :class="{ ok: applyCorrect }">
              <b>{{ applyCorrect ? '答对啦！' : '差一点：' }}</b>{{ quest.apply.explain }}
            </div>
          </transition>
        </div>
        <div class="seal-stage" :class="{ ready: applyCorrect, sealed }">
          <div class="mini-scroll">
            <span class="ms-title">{{ lesson?.title || quest.name }}</span>
            <span class="ms-line"></span>
            <span class="ms-sub">本关笔法 · {{ quest.name }} — {{ quest.work }}</span>
            <button
              type="button" class="big-seal" :class="{ stamped: sealed }"
              :disabled="!applyCorrect || sealed" :title="sealed ? '已盖章' : '点一下盖章落款'" @click="stampSeal"
            >
              <span>{{ sealed ? '印' : '盖印' }}</span>
            </button>
          </div>
          <p class="seal-hint">
            {{ sealed ? '啪！朱印落定，四幕闯关完成。' : applyCorrect ? '答对啦，点一下朱印，为这幅小画落款。' : '先把上面的运用题答对，再来落款盖章。' }}
          </p>
          <div class="q-foot">
            <span />
            <button type="button" class="btn main finish" :disabled="!sealed" @click="finish">
              领取「{{ quest.badge }}」· 完成本关 →
            </button>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.bq { max-width: 1180px; margin: 0 auto; }

/* 本关笔法名片 */
.bq-head {
  display: flex; align-items: center; justify-content: space-between; gap: 20px; flex-wrap: wrap;
  background: linear-gradient(120deg, #fffdf8, #f7f0e4);
  border: 1px solid #e2d7c5; border-left: 4px solid var(--color-accent);
  border-radius: 12px; padding: 16px 22px; margin-bottom: 14px;
}
.bq-kicker { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: #8c4b3e; letter-spacing: .5px; }
.bq-kicker i { width: 6px; height: 6px; border-radius: 50%; background: #b8402c; display: inline-block; }
.bq-id h2 { font-family: var(--font-serif); font-size: 26px; margin: 4px 0 2px; color: var(--color-ink); letter-spacing: 1px; }
.bq-short { font-family: var(--font-sans); font-size: 12px; font-weight: 400; color: #8c7a68; margin-left: 10px; border: 1px solid #ddcfb9; border-radius: 999px; padding: 2px 10px; vertical-align: middle; }
.bq-analogy { font-family: var(--font-serif); font-size: 14.5px; color: #5a3b32; margin: 4px 0 2px; }
.bq-lesson { margin: 0; font-size: 12px; color: var(--color-muted); }
.bq-dims { display: grid; grid-template-columns: repeat(4, minmax(64px, 1fr)); gap: 8px; }
.dim { text-align: center; background: #faf5ec; border: 1px solid #e7dcc8; border-radius: 8px; padding: 7px 10px; min-width: 70px; }
.dim span { display: block; font-size: 10px; color: var(--color-muted); letter-spacing: 1px; }
.dim b { font-family: var(--font-serif); font-size: 14px; color: var(--color-accent); font-weight: 600; }

/* 四幕导航 */
.bq-acts { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 16px; }
.act-tab {
  display: flex; align-items: center; gap: 10px; text-align: left;
  background: var(--color-card); border: 1px solid var(--color-line); border-radius: 10px;
  padding: 10px 14px; cursor: pointer; color: var(--color-muted); transition: all .2s;
}
.act-tab:hover:not(:disabled) { border-color: #c9a88f; transform: translateY(-1px); }
.act-tab.locked { opacity: .5; cursor: not-allowed; }
.act-tab.on { border-color: var(--color-accent); background: #fff8f2; box-shadow: 0 0 0 3px rgba(140, 75, 62, .1); }
.act-tab.done .act-no { background: #b8402c; color: #fff; border-color: #b8402c; }
.act-no {
  flex: none; width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center;
  font-family: var(--font-serif); font-size: 14px; color: var(--color-muted);
  background: var(--color-card); border: 1.5px solid var(--color-line);
}
.act-tab.on .act-no { background: var(--color-accent); border-color: var(--color-accent); color: #fff; }
.act-copy b { display: block; font-family: var(--font-serif); font-size: 15px; color: var(--color-ink); line-height: 1.3; }
.act-tab.on .act-copy b { color: var(--color-accent); }
.act-copy small { display: block; font-size: 11px; color: var(--color-muted); white-space: nowrap; }

/* 面板通用 */
.act-panel { display: grid; gap: 18px; align-items: start; }
.origin-panel { grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); }
.sense-panel { grid-template-columns: minmax(0, .95fr) minmax(0, 1.05fr); }
.paint-panel { grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); }
.apply-panel { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }

/* 溯源故事卷 */
.story-scroll {
  position: relative; background: linear-gradient(160deg, #fdfaf3, #f5eddf);
  border: 1px solid #e2d7c5; border-radius: 12px; padding: 22px 24px 20px 28px;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .6);
}
.story-scroll::before {
  content: ''; position: absolute; left: 12px; top: 18px; bottom: 18px; width: 3px; border-radius: 3px;
  background: linear-gradient(#b8402c, rgba(184, 64, 44, .1));
}
.scroll-seal {
  display: inline-block; font-family: var(--font-serif); font-size: 12px; color: #fff;
  background: #b8402c; border-radius: 4px; padding: 3px 9px; letter-spacing: 2px;
  box-shadow: 0 2px 8px rgba(184, 64, 44, .25);
}
.story-scroll h3 { font-family: var(--font-serif); font-size: 21px; margin: 10px 0 10px; color: var(--color-ink); }
.story-text { font-size: 14.5px; line-height: 2; color: #4b4037; margin: 0 0 16px; text-indent: 2em; }
.story-foot { display: flex; gap: 10px; align-items: flex-start; padding-top: 12px; border-top: 1px dashed #e0d2bd; }
.sf-tag { flex: none; font-size: 11px; color: var(--color-accent); border: 1px solid rgba(140, 75, 62, .35); border-radius: 999px; padding: 2px 9px; margin-top: 2px; }
.story-foot p { margin: 0; font-size: 13.5px; line-height: 1.8; color: #5a4a3e; }
.story-foot p::before { content: '“'; color: #b8402c; }
.story-foot p::after { content: '”'; color: #b8402c; }

/* 题卡 */
.q-card {
  background: var(--color-card); border: 1px solid var(--color-line); border-radius: 12px; padding: 20px 22px;
}
.q-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
.q-head span { font-family: var(--font-serif); font-size: 13px; color: var(--color-accent); letter-spacing: 1px; }
.q-head em { font-style: normal; font-size: 11px; color: #8c7a68; background: #f6eee0; border-radius: 999px; padding: 2px 10px; }
.q-card h3 { font-family: var(--font-serif); font-size: 18px; line-height: 1.55; margin: 0 0 14px; color: var(--color-ink); }
.q-opts { display: grid; gap: 8px; }
.q-opt {
  display: flex; align-items: center; gap: 10px; text-align: left; width: 100%;
  padding: 10px 13px; border: 1px solid var(--color-line); border-radius: 8px;
  background: var(--color-card); color: var(--color-ink); font-size: 13.5px; line-height: 1.55; cursor: pointer;
  transition: border-color .15s, background .15s, transform .15s;
}
.q-opt:hover:not(:disabled) { border-color: var(--color-accent); transform: translateX(2px); }
.q-opt:disabled { cursor: default; }
.opt-key {
  flex: none; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center;
  font-size: 11px; color: var(--color-muted); border: 1px solid var(--color-line);
}
.opt-txt { flex: 1; }
.opt-mark { font-weight: 700; font-size: 13px; }
.q-opt.picked { border-color: var(--color-accent); background: #fbf5f0; }
.q-opt.picked .opt-key { background: var(--color-accent); border-color: var(--color-accent); color: #fff; }
.q-opt.right { border-color: #4a7a4a; background: #eef5ee; }
.q-opt.right .opt-key { background: #4a7a4a; border-color: #4a7a4a; color: #fff; }
.q-opt.right .opt-mark { color: #4a7a4a; }
.q-opt.wrong { border-color: #b8402c; background: #fbeeee; }
.q-opt.wrong .opt-key { background: #b8402c; border-color: #b8402c; color: #fff; }
.q-opt.wrong .opt-mark { color: #b8402c; }
.q-feedback {
  margin-top: 12px; font-size: 13px; line-height: 1.75; color: var(--color-ink-light);
  background: #fbeeee; border-radius: 8px; padding: 10px 13px; border-left: 3px solid #c8837a;
}
.q-feedback.ok { background: #eef5ee; border-left-color: #6f9a6f; }
.q-feedback b { color: var(--color-ink); margin-right: 6px; }
.q-foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 16px; }
.q-score { font-size: 12px; color: var(--color-muted); }
.btn {
  border-radius: 8px; padding: 9px 20px; font-size: 13.5px; cursor: pointer;
  border: 1px solid var(--color-line); background: var(--color-card); color: var(--color-ink-light);
  transition: all .18s;
}
.btn:hover:not(:disabled) { border-color: var(--color-accent); color: var(--color-accent); }
.btn:disabled { opacity: .45; cursor: not-allowed; }
.btn.main { border-color: var(--color-accent); background: var(--color-accent); color: #fff; }
.btn.main:hover:not(:disabled) { background: #7e3f34; color: #fff; }
.btn.finish { background: #b8402c; box-shadow: 0 4px 12px rgba(184, 64, 44, .25); }

/* 第二幕：三个特点 */
.traits-col { display: grid; gap: 12px; align-content: start; }
.col-tag { font-family: var(--font-serif); font-size: 13px; color: var(--color-accent); letter-spacing: 1px; }
.trait-cards { display: grid; gap: 9px; }
.trait-card {
  position: relative; background: linear-gradient(120deg, #fffdf8, #f8f1e5);
  border: 1px solid #e4d9c7; border-radius: 10px; padding: 12px 16px 12px 52px;
  transition: transform .2s, box-shadow .2s;
}
.trait-card:hover { transform: translateX(4px); box-shadow: 0 4px 14px rgba(80, 60, 40, .08); }
.tc-no {
  position: absolute; left: 14px; top: 50%; transform: translateY(-50%);
  font-family: var(--font-serif); font-size: 13px; color: #fff; background: #b8402c;
  width: 26px; height: 26px; border-radius: 5px; display: grid; place-items: center; transform: translateY(-50%) rotate(-4deg);
}
.trait-card h4 { margin: 0 0 2px; font-family: var(--font-serif); font-size: 16px; color: var(--color-ink); }
.trait-card p { margin: 0; font-size: 12.5px; line-height: 1.65; color: var(--color-ink-light); }
.dim-note { display: flex; flex-wrap: wrap; gap: 8px; }
.dim-note span { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; color: var(--color-ink-light); background: #f7f1e4; border: 1px solid #e6dac6; border-radius: 999px; padding: 4px 11px; }
.dim-note em { font-style: normal; color: var(--color-accent); font-weight: 600; }

/* 第三幕：试笔 */
.paint-left { min-width: 0; }
.paint-top { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; flex-wrap: wrap; }
.p-tag { font-family: var(--font-serif); font-size: 12px; color: #fff; background: var(--color-accent); border-radius: 4px; padding: 3px 10px; }
.p-tip { font-size: 12.5px; color: var(--color-ink-light); }
.canvas-wrap {
  position: relative; background: #f4eddf; border: 1px solid #e0d3bd; border-radius: 12px;
  overflow: hidden; box-shadow: inset 0 2px 10px rgba(120, 95, 60, .06);
}
.quest-canvas { display: block; width: 100%; height: auto; touch-action: none; cursor: crosshair; }
.canvas-tag {
  position: absolute; right: 10px; bottom: 8px; font-family: var(--font-serif); font-size: 11px;
  color: #8c4b3e; background: rgba(255, 253, 248, .85); border: 1px solid rgba(140, 75, 62, .25);
  border-radius: 999px; padding: 2px 10px; pointer-events: none;
}
.paint-ctrls { display: flex; gap: 8px; margin-top: 10px; }
.paint-ctrls .btn { padding: 7px 14px; font-size: 12.5px; }
.paint-right { display: grid; gap: 12px; align-content: start; min-width: 0; }
.paint-invite {
  display: flex; gap: 10px; align-items: flex-start; background: #fbf5ec;
  border: 1px solid #e7dbc6; border-radius: 10px; padding: 12px 14px;
}
.pi-badge { flex: none; font-family: var(--font-serif); font-size: 11px; color: #fff; background: #b8402c; border-radius: 999px; padding: 2px 9px; margin-top: 2px; white-space: nowrap; }
.paint-invite p { margin: 0; font-size: 13.5px; line-height: 1.75; color: #5a4638; }
.paint-rule { background: var(--color-card); border: 1px solid var(--color-line); border-radius: 10px; padding: 13px 16px; }
.paint-rule h4 { margin: 0 0 8px; font-family: var(--font-serif); font-size: 14px; color: var(--color-ink); }
.paint-rule ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 6px; }
.paint-rule li { display: flex; gap: 8px; align-items: baseline; font-size: 12.5px; line-height: 1.6; }
.paint-rule li b { flex: none; font-family: var(--font-serif); color: var(--color-accent); font-weight: 600; }
.paint-rule li span { color: var(--color-ink-light); }
.paint-result {
  display: flex; gap: 12px; align-items: center; background: #faf6ee;
  border: 1px solid #e7dcc4; border-radius: 10px; padding: 12px 14px; min-height: 78px;
}
.paint-result.good { background: #eef5ee; border-color: #cfe0cf; }
.paint-result.ok { background: #fbf5e8; border-color: #e6d6b6; }
.paint-result.retry { background: #fbeeee; border-color: #ecd2cc; }
.pr-mark {
  flex: none; width: 42px; height: 42px; border-radius: 6px; display: grid; place-items: center;
  font-family: var(--font-serif); font-size: 18px; color: #fff; background: #b8402c;
  transform: rotate(-5deg); box-shadow: 0 3px 10px rgba(184, 64, 44, .25);
}
.paint-result.retry .pr-mark { background: #8c7a68; box-shadow: none; }
.paint-result.ok .pr-mark { background: #8c4b3e; }
.paint-result.idle .pr-mark { background: #c9b8a0; box-shadow: none; }
.paint-result b { display: block; font-family: var(--font-serif); font-size: 15px; color: var(--color-ink); margin-bottom: 2px; }
.paint-result p { margin: 0; font-size: 12.5px; line-height: 1.65; color: var(--color-ink-light); }

/* 第四幕：入画落款 */
.apply-panel .q-card { align-self: start; }
.seal-stage {
  background: linear-gradient(160deg, #fffdf8, #f5eddf);
  border: 1px solid #e2d7c5; border-radius: 12px; padding: 18px 22px 16px; text-align: center;
}
.mini-scroll {
  position: relative; background: #fffdf7; border: 1px solid #e6dac5; border-radius: 8px;
  padding: 18px 22px 18px; margin-bottom: 10px; box-shadow: 0 3px 12px rgba(120, 95, 60, .06);
  display: flex; flex-direction: column; align-items: center; gap: 8px;
}
.ms-title { font-family: var(--font-serif); font-size: 22px; color: var(--color-ink); letter-spacing: 3px; }
.ms-line { width: 120px; height: 1px; background: linear-gradient(90deg, transparent, #cbbc9f, transparent); }
.ms-sub { font-size: 12px; color: var(--color-muted); letter-spacing: 1px; }
.big-seal {
  position: relative; width: 66px; height: 66px; border-radius: 8px; margin-top: 4px;
  border: 2px solid #b8402c; background: #fff8f2; color: #b8402c;
  font-family: var(--font-serif); font-size: 18px; letter-spacing: 1px; cursor: pointer;
  transition: transform .2s, box-shadow .2s, opacity .2s;
}
.big-seal:hover:not(:disabled) { transform: scale(1.06) rotate(-3deg); box-shadow: 0 4px 14px rgba(184, 64, 44, .25); }
.big-seal:disabled { opacity: .45; cursor: not-allowed; }
.big-seal.stamped {
  background: #b8402c; color: #fff; opacity: 1;
  animation: sealStamp .5s cubic-bezier(.2, 1.5, .4, 1) both;
  box-shadow: 0 4px 14px rgba(184, 64, 44, .32);
}
@keyframes sealStamp {
  0% { transform: scale(2) rotate(-16deg); opacity: 0; }
  65% { transform: scale(.9) rotate(3deg); opacity: 1; }
  100% { transform: scale(1) rotate(-4deg); opacity: 1; }
}
.seal-hint { font-size: 12.5px; color: var(--color-ink-light); margin: 0 0 4px; line-height: 1.7; }

.fade-enter-active, .fade-leave-active { transition: opacity .2s ease, transform .2s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; transform: translateY(4px); }

@media (max-width: 980px) {
  .origin-panel, .sense-panel, .paint-panel, .apply-panel { grid-template-columns: 1fr; }
  .bq-dims { grid-template-columns: repeat(4, minmax(56px, 1fr)); width: 100%; }
}
@media (max-width: 620px) {
  .bq-head { padding: 14px 16px; }
  .bq-id h2 { font-size: 22px; }
  .bq-acts { grid-template-columns: repeat(2, 1fr); }
  .act-copy small { white-space: normal; }
  .q-card { padding: 16px; }
  .btn { padding: 8px 14px; font-size: 13px; }
}
@media (prefers-reduced-motion: reduce) {
  .act-tab, .trait-card, .big-seal, .btn { transition: none; }
  .big-seal.stamped { animation: none; }
}
</style>

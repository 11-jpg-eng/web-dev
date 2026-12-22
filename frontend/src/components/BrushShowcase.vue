<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import InkScholarGuide from '@/components/InkScholarGuide.vue'
import { narrationFor, NARRATION_STAGES } from '@/data/brushNarration'

/**
 * 笔法动态演示台：把「披麻顺坡 / 斧劈横扫 / 点苔聚散 / 留白 / 墨晕 / 设色」
 * 真正一笔一笔画出来；由「小墨童」用沉稳口语分四段讲解，讲到哪、画到哪，
 * 并支持语音朗读、自己拖笔试画、参数滑块实时改变笔触。
 */
const props = defineProps({
  profile: { type: Object, required: true },
  density: { type: Number, default: 50 },
  dots: { type: Number, default: 30 },
  whitespace: { type: Number, default: 40 },
  focus: { type: Number, default: 0 },
  name: { type: String, default: '' }
})
const emit = defineEmits(['try-stroke'])

const canvas = ref(null)
const playing = ref(true)
const tried = ref(0)
const hint = ref('按住鼠标，在画上拖一笔试试')
const stageIndex = ref(0)
const STAGE_NAMES = NARRATION_STAGES
const focusLabel = computed(() => props.profile?.traits?.[props.focus]?.title || '')

// 小墨童讲解：沉稳口语四句，语音朗读时逐句推进并让演示跳到对应阶段
const narrating = ref(false)
const lineIndex = ref(0)
const speechSupported = ref(typeof window !== 'undefined' && 'speechSynthesis' in window)
const showingIndex = computed(() => (narrating.value ? lineIndex.value : stageIndex.value))
const currentLine = computed(() => {
  const lines = narrationFor(props.profile?.id)
  return lines[showingIndex.value] || lines[0]
})
const stageLabel = computed(() => STAGE_NAMES[showingIndex.value] || STAGE_NAMES[0])
let speakToken = 0
let fallbackTimer = null

function pickVoice() {
  try {
    const voices = window.speechSynthesis?.getVoices?.() || []
    const zh = voices.filter((v) => /zh|cmn/i.test(v.lang))
    return zh.find((v) => /yunxi|yunyang|kangkang|xiaoxiao|male|男|沉稳/i.test(v.name)) || zh[0] || voices[0] || null
  } catch { return null }
}
function speakLine(idx) {
  if (!narrating.value) return
  const token = speakToken
  const lines = narrationFor(props.profile?.id)
  if (idx >= lines.length) { narrating.value = false; return }
  lineIndex.value = idx
  seekStage(idx)
  if (fallbackTimer) { clearTimeout(fallbackTimer); fallbackTimer = null }
  let advanced = false
  const next = () => {
    if (advanced) return
    advanced = true
    if (fallbackTimer) { clearTimeout(fallbackTimer); fallbackTimer = null }
    if (token === speakToken && narrating.value) speakLine(idx + 1)
  }
  // 语音读完后 onend 立即接管；遇到无音频设备或浏览器不触发 onend 时按句长兜底推进
  const est = Math.max(3600, Math.min(11000, lines[idx].length * 210 + 700))
  fallbackTimer = setTimeout(next, est)
  if (!speechSupported.value) return
  try {
    const u = new SpeechSynthesisUtterance(lines[idx])
    u.lang = 'zh-CN'
    u.rate = 0.9       // 沉稳，不赶
    u.pitch = 0.92     // 略低，温和
    u.volume = 1
    const v = pickVoice()
    if (v) u.voice = v
    u.onend = next
    u.onerror = next
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(u)
  } catch { /* 已由上面的兜底定时器推进 */ }
}
function stopNarration() {
  speakToken++
  narrating.value = false
  if (fallbackTimer) { clearTimeout(fallbackTimer); fallbackTimer = null }
  try { window.speechSynthesis?.cancel?.() } catch { /* 忽略浏览器语音接口差异 */ }
}
function startNarration() {
  stopNarration()
  narrating.value = true
  speakToken++
  speakLine(0)
}
function toggleNarration() {
  if (narrating.value) stopNarration()
  else startNarration()
}

let raf = null
let startTime = 0
let pausedAt = 0
let strokes = []
let totalDur = 3000
let drawDur = 2100
let userStrokes = []
let drawing = false
let curUser = null

const INK = '38,42,48'

function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, Number(v) || 0)) }
function rnd(i, salt) {
  const s = `${props.name}|${i}|${salt}`
  let h = 2166136261
  for (let k = 0; k < s.length; k++) { h ^= s.charCodeAt(k); h = Math.imul(h, 16777619) }
  return ((h >>> 0) % 10000) / 10000
}
function curve(x0, y0, cx, cy, x1, y1, w0, w1, steps = 26) {
  const pts = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, mt = 1 - t
    pts.push({
      x: mt * mt * x0 + 2 * mt * t * cx + t * t * x1,
      y: mt * mt * y0 + 2 * mt * t * cy + t * t * y1,
      w: w0 + (w1 - w0) * t
    })
  }
  return pts
}

function buildStrokes() {
  const id = props.profile?.id || 'longline'
  const density = clamp(props.density, 0, 100)
  const dots = clamp(props.dots, 0, 100)
  const blank = clamp(props.whitespace, 0, 100)
  const f = props.focus
  const out = []
  const push = (s, i) => out.push({ ...s, _i: i })

  const hillX = 60 + blank * 1.9
  const hillY = 210 - blank * 0.45
  push({ type: 'stroke', color: '74,80,86', alpha: 0.16,
    pts: curve(28, 262, hillX, hillY - 70, 340, 252, 1.6, 1.2, 36) }, 0)

  if (id === 'longline') {
    const cols = Math.max(2, Math.ceil(10 + density / 100 * 16))
    const n = cols * 2
    for (let i = 0; i < n; i++) {
      const col = i % cols
      const x = 46 + col * (380 / cols) + (rnd(i, 'x') - 0.5) * 22
      const y = 126 + rnd(i, 'y') * 44 + (f === 1 ? (i % 3) * 20 : 0)
      const len = 74 + rnd(i, 'len') * 72
      const bend = (rnd(i, 'b') - 0.35) * 46
      push({ type: 'stroke', color: INK, alpha: f === 2 ? 0.22 + (i / n) * 0.52 : 0.3 + rnd(i, 'a') * 0.42,
        pts: curve(x, y, x + bend, y + len * 0.55, x + bend * 0.6, y + len, 1.3 + rnd(i, 'w') * 1.8, 0.6 + rnd(i, 'w2') * 0.9, 22) }, i)
    }
    const dN = Math.round(5 + dots / 100 * 16)
    for (let i = 0; i < dN; i++) push({ type: 'dot', color: INK, alpha: 0.28 + rnd(i, 'da') * 0.4,
      x: 60 + rnd(i, 'dx') * 260, y: 235 + rnd(i, 'dy') * 38, r: 1.2 + rnd(i, 'dr') * 2.4 }, i)
  } else if (id === 'chop') {
    const n = Math.round(8 + density / 100 * 16)
    for (let i = 0; i < n; i++) {
      const x = 58 + rnd(i, 'x') * 230, y = 148 + rnd(i, 'y') * 96
      const len = 34 + rnd(i, 'len') * 62, slant = (rnd(i, 's') - 0.3) * 40
      push({ type: 'chop', color: INK, alpha: 0.24 + rnd(i, 'a') * 0.45,
        pts: [{ x, y, w: 7 + rnd(i, 'w') * 6 }, { x: x + slant * 0.6, y: y + len * 0.5, w: 5 + rnd(i, 'w') * 4 }, { x: x + slant, y: y + len * 0.72, w: 1.2 }] }, i)
    }
  } else if (id === 'dot') {
    const n = Math.round(24 + dots / 100 * 70)
    const cx = 160 + (rnd(0, 'c') - 0.5) * 80
    for (let i = 0; i < n; i++) {
      const cluster = rnd(i, 'cl') > 0.32
      const x = cluster ? cx + (rnd(i, 'x') - 0.5) * 130 : 45 + rnd(i, 'x') * 290
      const y = 155 + rnd(i, 'y') * 125
      push({ type: 'dot', color: INK, alpha: 0.24 + rnd(i, 'a') * 0.58, x, y,
        r: 2.4 + rnd(i, 'r') * (f === 1 ? 5.2 : 3.4), wide: true }, i)
    }
  } else if (id === 'swirl') {
    const n = Math.round(7 + density / 100 * 12)
    for (let i = 0; i < n; i++) {
      const x = 66 + rnd(i, 'x') * 230, y = 152 + rnd(i, 'y') * 104, r = 16 + rnd(i, 'r') * 22
      const pts = []
      for (let k = 0; k <= 30; k++) {
        const t = k / 30, ang = t * Math.PI * 2.6 + rnd(i, 'rot') * 6
        pts.push({ x: x + Math.cos(ang) * r * (1 - t * 0.45), y: y + Math.sin(ang) * r * (1 - t * 0.45), w: 2.2 - t * 1.4 })
      }
      push({ type: 'stroke', color: INK, alpha: 0.3 + rnd(i, 'a') * 0.35, pts }, i)
    }
  } else if (id === 'blank') {
    push({ type: 'stroke', color: INK, alpha: 0.46, pts: curve(20, 268, 86, 130 - blank * 0.25, 152, 240, 2.4, 1.1, 36) }, 0)
    push({ type: 'stroke', color: INK, alpha: 0.24, pts: curve(152, 240, 200, 210, 250, 262, 1.4, 0.8, 24) }, 1)
    push({ type: 'wash', color: '246,241,232', alpha: 0.9, x: 250, y: 205, r: 60 + blank * 0.5 }, 2)
    const n = Math.round(2 + dots / 100 * 6)
    for (let i = 0; i < n; i++) push({ type: 'dot', color: INK, alpha: 0.5, x: 66 + rnd(i, 'x') * 80, y: 190 + rnd(i, 'y') * 60, r: 2 + rnd(i, 'r') * 2 }, i)
  } else if (id === 'ink') {
    const n = Math.round(3 + density / 100 * 6)
    for (let i = 0; i < n; i++) push({ type: 'wash', color: i % 2 ? '46,52,58' : '78,84,90',
      alpha: 0.12 + (i / n) * 0.22, x: 100 + rnd(i, 'x') * 180, y: 155 + rnd(i, 'y') * 100, r: 34 + rnd(i, 'r') * 46 }, i)
    const dN = Math.round(6 + dots / 100 * 18)
    for (let i = 0; i < dN; i++) push({ type: 'dot', color: INK, alpha: 0.25 + rnd(i, 'a') * 0.4,
      x: 70 + rnd(i, 'x') * 220, y: 175 + rnd(i, 'y') * 90, r: 2 + rnd(i, 'r') * 4 }, i)
  } else if (id === 'line') {
    const n = Math.round(5 + density / 100 * 9)
    for (let i = 0; i < n; i++) {
      const x = 60 + i * (250 / n)
      push({ type: 'stroke', color: INK, alpha: 0.42 + rnd(i, 'a') * 0.35,
        pts: curve(x, 140 + rnd(i, 'y') * 20, x + (rnd(i, 'b') - 0.5) * 80, 205 + rnd(i, 'b2') * 30,
          x + (rnd(i, 'e') - 0.5) * 90, 265 + rnd(i, 'e2') * 20, 3.6 + rnd(i, 'w') * 2, 0.8, 30) }, i)
    }
  } else if (id === 'color') {
    for (let i = 0; i < 10; i++) {
      const x = 60 + rnd(i, 'x') * 240, y = 150 + rnd(i, 'y') * 90
      push({ type: 'stroke', color: INK, alpha: 0.32 + rnd(i, 'a') * 0.3,
        pts: curve(x, y, x - 10, y + 28, x - 6, y + 54, 1.4, 0.7, 16) }, i)
    }
    const colors = ['176,108,72', '72,118,128', '108,132,96']
    for (let i = 0; i < 6; i++) push({ type: 'wash', color: colors[i % colors.length],
      alpha: 0.16 + (i % 3) * 0.04, x: 95 + rnd(i, 'cx') * 190, y: 160 + rnd(i, 'cy') * 95, r: 34 + rnd(i, 'cr') * 30 }, i)
  } else {
    for (let i = 0; i < 6; i++) {
      const x = 80 + rnd(i, 'x') * 200, y = 150 + rnd(i, 'y') * 80
      push({ type: 'stroke', color: INK, alpha: 0.4 + rnd(i, 'a') * 0.3,
        pts: curve(x, y, x - 18, y + 30, x + 8, y + 60, 3, 0.9, 20) }, i)
    }
    push({ type: 'seal', color: '184,64,44', alpha: 0.86, x: 354, y: 66, r: 22 }, 0)
  }

  let t = 0
  const step = Math.max(18, Math.min(85, 2100 / Math.max(1, out.length)))
  out.forEach((s) => {
    s.start = t
    t += step
    s.dur = s.type === 'wash' ? 560 : s.type === 'dot' ? 320 : 480
  })
  drawDur = t + 320
  totalDur = drawDur + 1100
  return out
}

/** 按笔法画一个有趣的水墨小场景（背景层） */
function drawScene(ctx, id, t) {
  ctx.save()
  // 纸纹
  ctx.strokeStyle = 'rgba(120,105,85,.06)'
  ctx.lineWidth = 1
  for (let i = 0; i < 18; i++) {
    const y = i * 19 + 6
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(480, y); ctx.stroke()
  }
  if (id === 'longline' || id === 'dot') {
    // 江南细雨 + 远山
    ctx.fillStyle = 'rgba(110,118,124,.1)'
    ctx.beginPath(); ctx.moveTo(0, 150); ctx.quadraticCurveTo(90, 96, 180, 142); ctx.quadraticCurveTo(280, 82, 380, 136); ctx.lineTo(480, 120); ctx.lineTo(480, 320); ctx.lineTo(0, 320); ctx.fill()
    ctx.strokeStyle = 'rgba(90,110,125,.16)'; ctx.lineWidth = .9
    for (let i = 0; i < 28; i++) {
      const x = (i * 37 + t * 0.03) % 500 - 10
      const y = (i * 53 + t * 0.09) % 320
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 16); ctx.stroke()
    }
  } else if (id === 'chop') {
    // 北方峭壁剪影 + 风痕
    ctx.fillStyle = 'rgba(80,86,92,.09)'
    ctx.beginPath(); ctx.moveTo(240, 320); ctx.lineTo(290, 110); ctx.lineTo(350, 145); ctx.lineTo(410, 70); ctx.lineTo(480, 130); ctx.lineTo(480, 320); ctx.fill()
    ctx.strokeStyle = 'rgba(90,90,90,.12)'; ctx.lineWidth = 1
    for (let i = 0; i < 6; i++) {
      const y = 70 + i * 32
      ctx.beginPath(); ctx.moveTo(20 + t * 0.02 % 40, y); ctx.lineTo(130 + t * 0.02 % 40, y - 8); ctx.stroke()
    }
  } else if (id === 'swirl') {
    ctx.strokeStyle = 'rgba(110,120,128,.13)'; ctx.lineWidth = 1.4
    for (let i = 0; i < 4; i++) {
      const x = 70 + i * 110 + Math.sin(t / 1400 + i) * 8, y = 80 + (i % 2) * 40
      ctx.beginPath(); ctx.arc(x, y, 24 + i * 5, 0.3, Math.PI * 1.5); ctx.stroke()
    }
  } else if (id === 'blank') {
    // 寒江孤舟
    const sway = Math.sin(t / 700) * 3
    ctx.strokeStyle = 'rgba(70,76,82,.18)'; ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(0, 266); ctx.lineTo(480, 266); ctx.stroke()
    ctx.fillStyle = 'rgba(46,50,56,.55)'
    ctx.beginPath(); ctx.moveTo(270, 258 + sway); ctx.quadraticCurveTo(300, 268 + sway, 332, 258 + sway); ctx.quadraticCurveTo(300, 264 + sway, 270, 258 + sway); ctx.fill()
    ctx.beginPath(); ctx.arc(302, 249 + sway, 4, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = 'rgba(46,50,56,.45)'; ctx.lineWidth = 1.2
    ctx.beginPath(); ctx.moveTo(306, 250 + sway); ctx.lineTo(316, 236 + sway); ctx.stroke()
  } else if (id === 'ink') {
    // 砚台 + 涟漪
    ctx.strokeStyle = 'rgba(60,66,72,.14)'; ctx.lineWidth = 1.2
    for (let i = 0; i < 3; i++) {
      const r = 26 + ((t / 22 + i * 34) % 100)
      ctx.globalAlpha = 1 - r / 130
      ctx.beginPath(); ctx.ellipse(240, 200, r * 1.4, r * 0.6, 0, 0, Math.PI * 2); ctx.stroke()
    }
    ctx.globalAlpha = 1
    ctx.fillStyle = 'rgba(46,50,56,.12)'
    ctx.beginPath(); ctx.ellipse(240, 200, 64, 26, 0, 0, Math.PI * 2); ctx.fill()
  } else if (id === 'line') {
    // 飘动衣带
    ctx.strokeStyle = 'rgba(140,75,62,.12)'; ctx.lineWidth = 2
    ctx.beginPath()
    for (let x = 0; x <= 480; x += 8) ctx.lineTo(x, 100 + Math.sin(x / 55 + t / 600) * 18)
    ctx.stroke()
  } else if (id === 'color') {
    // 三只色碟
    const cols = ['176,108,72', '72,118,128', '108,132,96']
    cols.forEach((c, i) => {
      ctx.fillStyle = `rgba(${c},.24)`
      ctx.beginPath(); ctx.arc(390 + (i % 2) * 34, 240 + Math.floor(i / 2) * 34, 13, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = 'rgba(100,90,75,.2)'; ctx.lineWidth = 1; ctx.stroke()
    })
  } else {
    // 案头卷轴
    ctx.fillStyle = 'rgba(160,140,115,.1)'
    ctx.fillRect(352, 88, 96, 118)
    ctx.strokeStyle = 'rgba(120,100,80,.2)'; ctx.lineWidth = 2
    ctx.strokeRect(352, 88, 96, 118)
  }
  ctx.restore()
}

/** 让整幅小场景真正「活」起来：飘云、飞鸟、落花、水波、墨气 */
function drawAmbient(ctx, id, t) {
  ctx.save()
  // 缓缓横移的淡墨云雾
  for (let i = 0; i < 3; i++) {
    const cx = ((t * (0.011 + i * 0.004) + i * 190) % 640) - 80
    const cy = 58 + i * 52 + Math.sin(t / 1500 + i) * 7
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 74)
    g.addColorStop(0, 'rgba(255,253,248,.68)')
    g.addColorStop(1, 'rgba(255,253,248,0)')
    ctx.fillStyle = g
    ctx.beginPath(); ctx.ellipse(cx, cy, 86, 24, 0, 0, Math.PI * 2); ctx.fill()
  }
  // 两只飞鸟轮流掠过
  for (let i = 0; i < 2; i++) {
    const bx = ((t * (0.026 + i * 0.008) + i * 270) % 600) - 60
    const by = 46 + i * 36 + Math.sin(t / 520 + i * 2) * 6
    const flap = Math.sin(t / 190 + i) * 3
    ctx.strokeStyle = 'rgba(62,66,72,.38)'; ctx.lineWidth = 1.1
    ctx.beginPath()
    ctx.moveTo(bx - 7, by + flap); ctx.quadraticCurveTo(bx - 3, by - 4 - flap, bx, by)
    ctx.quadraticCurveTo(bx + 3, by - 4 - flap, bx + 7, by + flap)
    ctx.stroke()
  }
  // 轻飘的花瓣 / 墨点
  for (let i = 0; i < 5; i++) {
    const px = (i * 97 + Math.sin(t / 1100 + i) * 26 + 480) % 480
    const py = (i * 73 + t * (0.014 + i * 0.003)) % 340
    ctx.save(); ctx.translate(px, py); ctx.rotate(t / 900 + i)
    ctx.fillStyle = i % 2 ? 'rgba(184,64,44,.22)' : 'rgba(60,64,70,.14)'
    ctx.beginPath(); ctx.ellipse(0, 0, 3.2, 1.8, 0, 0, Math.PI * 2); ctx.fill()
    ctx.restore()
  }
  if (id === 'blank') {
    ctx.strokeStyle = 'rgba(70,76,82,.13)'; ctx.lineWidth = .9
    for (let i = 0; i < 4; i++) {
      const y = 274 + i * 9
      ctx.beginPath()
      for (let x = 0; x <= 480; x += 12) ctx.lineTo(x, y + Math.sin(x / 34 + t / 480 + i) * 1.8)
      ctx.stroke()
    }
  }
  if (id === 'longline' || id === 'dot') {
    ctx.strokeStyle = 'rgba(84,102,116,.1)'
    const shift = (t * 0.05) % 90
    for (let i = 0; i < 8; i++) {
      const x = 40 + i * 56 + shift
      ctx.beginPath(); ctx.moveTo(x, 20); ctx.lineTo(x - 12, 56); ctx.stroke()
    }
  }
  ctx.restore()
}

/** 跟着笔尖跑的一支毛笔：笔锋压弯、笔杆轻斜、笔尖带墨星 */
function drawBrushTip(ctx, x, y, w, tilt) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(-0.62 + tilt * 0.12)
  const press = Math.min(1.3, Math.max(.45, w / 3))
  // 笔毫
  const g = ctx.createLinearGradient(0, 0, 0, -22)
  g.addColorStop(0, 'rgba(32,35,40,.95)'); g.addColorStop(1, 'rgba(78,74,68,.85)')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.moveTo(0, 2)
  ctx.quadraticCurveTo(-3.4 * press, -8, -2.8 * press, -20)
  ctx.lineTo(2.8 * press, -20)
  ctx.quadraticCurveTo(3.4 * press, -8, 0, 2)
  ctx.closePath(); ctx.fill()
  // 笔杆
  ctx.strokeStyle = '#8b6d4e'; ctx.lineWidth = 4.2; ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(0, -68); ctx.stroke()
  ctx.strokeStyle = 'rgba(255,245,225,.35)'; ctx.lineWidth = 1
  ctx.beginPath(); ctx.moveTo(-1, -22); ctx.lineTo(-1, -66); ctx.stroke()
  // 笔箍
  ctx.fillStyle = '#c4a87e'; ctx.fillRect(-3, -24, 6, 4)
  ctx.restore()
}

function drawPart(ctx, s, progress, loopT) {
  if (progress <= 0) return
  ctx.save()
  ctx.globalAlpha = s.alpha
  if (s.type === 'stroke') {
    const pts = s.pts
    const count = Math.max(1, Math.floor((pts.length - 1) * progress))
    // 沿法线生成变宽墨迹轮廓，一次填充：提按自然、不出现分段接点的「断珠」
    const left = [], right = []
    for (let i = 0; i <= count; i++) {
      const p = pts[i]
      const prev = pts[Math.max(0, i - 1)]
      const next = pts[Math.min(pts.length - 1, i + 1)]
      const dx = next.x - prev.x, dy = next.y - prev.y
      const len = Math.hypot(dx, dy) || 1
      const nx = -dy / len, ny = dx / len
      left.push([p.x + nx * p.w / 2, p.y + ny * p.w / 2])
      right.push([p.x - nx * p.w / 2, p.y - ny * p.w / 2])
    }
    ctx.fillStyle = `rgba(${s.color},${s.alpha})`
    ctx.beginPath()
    ctx.moveTo(left[0][0], left[0][1])
    for (let i = 1; i < left.length; i++) ctx.lineTo(left[i][0], left[i][1])
    for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1])
    ctx.closePath(); ctx.fill()
    const tip = pts[Math.min(count, pts.length - 1)]
    if (progress < 1) {
      // 笔尖 + 飞溅的小墨星
      ctx.globalAlpha = 0.92
      ctx.fillStyle = `rgb(${s.color})`
      ctx.beginPath(); ctx.arc(tip.x, tip.y, Math.max(2.2, tip.w * 0.85), 0, Math.PI * 2); ctx.fill()
      for (let k = 0; k < 3; k++) {
        const a = rnd(s._i, 'sp' + k) * 6.28 + tip.x * 0.1
        const d = 7 + rnd(s._i, 'sd' + k) * 14
        ctx.globalAlpha = 0.28 + rnd(s._i, 'sa' + k) * 0.35
        ctx.beginPath(); ctx.arc(tip.x + Math.cos(a) * d, tip.y + Math.sin(a) * d, 1 + rnd(s._i, 'sr' + k) * 1.6, 0, Math.PI * 2); ctx.fill()
      }
    }
  } else if (s.type === 'chop') {
    const p = s.pts, t = progress * 2, upto = Math.min(2, Math.floor(t))
    ctx.fillStyle = `rgb(${s.color})`
    for (let i = 1; i <= upto + 1 && i < p.length; i++) {
      const from = p[i - 1], to = p[i], frac = i === upto + 1 ? (t - upto) : 1
      if (frac <= 0) continue
      const ex = from.x + (to.x - from.x) * frac, ey = from.y + (to.y - from.y) * frac
      const ew = from.w + (to.w - from.w) * frac
      const nx = -(ey - from.y), ny = ex - from.x, len = Math.hypot(nx, ny) || 1
      ctx.beginPath()
      ctx.moveTo(from.x + nx / len * from.w / 2, from.y + ny / len * from.w / 2)
      ctx.lineTo(ex + nx / len * ew / 2, ey + ny / len * ew / 2)
      ctx.lineTo(ex - nx / len * ew / 2, ey - ny / len * ew / 2)
      ctx.lineTo(from.x - nx / len * from.w / 2, from.y - ny / len * from.w / 2)
      ctx.closePath(); ctx.fill()
    }
  } else if (s.type === 'dot') {
    ctx.fillStyle = `rgb(${s.color})`
    ctx.beginPath()
    ctx.ellipse(s.x, s.y, s.r * (s.wide ? 1.45 : 1) * progress, s.r * (s.wide ? 0.72 : 1) * progress, -0.2, 0, Math.PI * 2)
    ctx.fill()
  } else if (s.type === 'wash') {
    const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * progress)
    g.addColorStop(0, `rgba(${s.color},${s.alpha})`)
    g.addColorStop(0.65, `rgba(${s.color},${s.alpha * 0.45})`)
    g.addColorStop(1, `rgba(${s.color},0)`)
    ctx.globalAlpha = 1
    ctx.fillStyle = g
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r * progress, 0, Math.PI * 2); ctx.fill()
  } else if (s.type === 'seal') {
    const sz = s.r * progress
    ctx.fillStyle = `rgb(${s.color})`
    ctx.fillRect(s.x - sz, s.y - sz, sz * 2, sz * 2)
    ctx.fillStyle = '#f8f3e9'
    ctx.font = 'bold 18px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText('文', s.x, s.y)
  }
  ctx.restore()
}

/** 一轮画完，右上角「啪」地盖一枚朱红小印，带印泥晕开 */
function drawEndSeal(ctx, loopT) {
  const p = clamp((loopT - drawDur) / 260, 0, 1)
  if (p <= 0) return
  const scale = p < 0.7 ? 1 + (1 - p / 0.7) * 0.9 : 1 - (p - 0.7) * 0.2
  ctx.save()
  ctx.translate(438, 46)
  if (p < 0.9) {
    ctx.globalAlpha = (1 - p / 0.9) * .38
    ctx.fillStyle = '#b8402c'
    ctx.beginPath(); ctx.arc(0, 0, 18 + p * 28, 0, Math.PI * 2); ctx.fill()
  }
  ctx.scale(scale, scale)
  ctx.globalAlpha = 0.88
  ctx.fillStyle = '#b8402c'
  ctx.fillRect(-14, -14, 28, 28)
  ctx.fillStyle = '#fff'
  ctx.font = 'bold 15px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillText('妙', 0, 1)
  ctx.restore()
}

/** 底部右侧的「起笔 → 行笔 → 收锋 → 落印」动态进度条 */
function drawStageBar(ctx, loopT) {
  const x = 208, y = 305, w = 256, seg = w / 4
  const p = clamp(loopT / totalDur)
  const cur = Math.min(3, Math.floor(p * 4))
  ctx.save()
  for (let i = 0; i < 4; i++) {
    const sx = x + i * seg
    const on = p >= i / 4
    const isCur = i === cur
    ctx.fillStyle = isCur ? 'rgba(140,75,62,.95)' : on ? 'rgba(140,75,62,.45)' : 'rgba(120,108,92,.2)'
    ctx.fillRect(sx, y, seg - 6, isCur ? 4 : 3)
    ctx.fillStyle = isCur ? '#8c4b3e' : on ? 'rgba(140,75,62,.7)' : 'rgba(100,90,78,.72)'
    ctx.font = isCur ? 'bold 11px sans-serif' : '11px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(STAGE_NAMES[i], sx + (seg - 6) / 2, y - 5)
  }
  ctx.restore()
}

function paintUserStrokes(ctx) {
  const id = props.profile?.id
  userStrokes.forEach((st) => {
    if (st.length < 2) {
      ctx.fillStyle = id === 'dot' ? 'rgba(38,42,48,.6)' : 'rgba(140,75,62,.45)'
      ctx.beginPath(); ctx.arc(st[0].x, st[0].y, id === 'dot' ? 4 : 2.5, 0, Math.PI * 2); ctx.fill()
      return
    }
    ctx.save()
    ctx.strokeStyle = id === 'color' ? 'rgba(140,110,80,.45)' : id === 'ink' ? 'rgba(38,42,48,.22)' : 'rgba(140,75,62,.6)'
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'
    for (let i = 1; i < st.length; i++) {
      const speed = Math.hypot(st[i].x - st[i - 1].x, st[i].y - st[i - 1].y)
      ctx.lineWidth = id === 'chop' ? 6 : Math.max(1.5, Math.min(8, 6 - speed * 0.4))
      ctx.beginPath(); ctx.moveTo(st[i - 1].x, st[i - 1].y); ctx.lineTo(st[i].x, st[i].y); ctx.stroke()
    }
    ctx.restore()
  })
}

function render(now) {
  const c = canvas.value, ctx = c?.getContext('2d')
  if (!ctx) return
  const W = 480, H = 320
  const elapsed = playing.value ? (now - startTime) : pausedAt
  const loopT = elapsed % totalDur
  ctx.clearRect(0, 0, W, H)
  const bg = ctx.createLinearGradient(0, 0, 0, H)
  bg.addColorStop(0, '#f9f5ec'); bg.addColorStop(1, '#eee7d9')
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H)
  drawScene(ctx, props.profile?.id, elapsed)
  drawAmbient(ctx, props.profile?.id, elapsed)

  // 阶段与小墨点台词（只在阶段切换时更新 Vue 状态）
  const nextStage = loopT < drawDur * .12 ? 0 : loopT < drawDur * .75 ? 1 : loopT < drawDur ? 2 : 3
  if (nextStage !== stageIndex.value) stageIndex.value = nextStage

  let tip = null
  strokes.forEach((s) => {
    const p = clamp((loopT - s.start) / s.dur, 0, 1)
    if (s.type === 'stroke') {
      drawPart(ctx, s, p, loopT)
      if (p > 0 && p < 1 && !tip) {
        const pts = s.pts, idx = Math.min(pts.length - 1, Math.floor((pts.length - 1) * p))
        const prev = pts[Math.max(0, idx - 1)]
        tip = { x: pts[idx].x, y: pts[idx].y, w: pts[idx].w, tilt: pts[idx].x - prev.x }
      }
    } else if (s.type === 'chop') {
      drawPart(ctx, s, p, loopT)
      if (p > 0 && p < 1 && !tip) {
        const pts = s.pts, k = Math.min(2, Math.floor(p * 2))
        const f = p * 2 - k
        const a = pts[k], b = pts[Math.min(pts.length - 1, k + 1)]
        tip = { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, w: a.w, tilt: b.x - a.x }
      }
    } else {
      drawPart(ctx, s, p, loopT)
    }
  })
  if (tip) drawBrushTip(ctx, tip.x, tip.y, tip.w, tip.tilt)
  drawEndSeal(ctx, loopT)
  drawStageBar(ctx, loopT)
  paintUserStrokes(ctx)
  if (playing.value) raf = requestAnimationFrame(render)
}

function restart() {
  if (raf) cancelAnimationFrame(raf)
  strokes = buildStrokes()
  startTime = performance.now(); pausedAt = 0
  playing.value = true
  raf = requestAnimationFrame(render)
}
/** 讲解推进到某句时，演示跳到对应阶段：讲到哪、画到哪 */
function seekStage(i) {
  const offsets = [0, drawDur * .12, drawDur * .75, drawDur + 40]
  const off = offsets[Math.min(3, Math.max(0, i))] || 0
  if (raf) cancelAnimationFrame(raf)
  startTime = performance.now() - off
  pausedAt = off
  playing.value = true
  raf = requestAnimationFrame(render)
}
function togglePlay() {
  if (playing.value) {
    pausedAt = performance.now() - startTime
    playing.value = false
    if (raf) cancelAnimationFrame(raf)
  } else {
    startTime = performance.now() - pausedAt
    playing.value = true
    raf = requestAnimationFrame(render)
  }
}
function clearUser() {
  userStrokes = []; tried.value = 0
  hint.value = '按住鼠标，在画上拖一笔试试'
}
function posOf(e) {
  const r = canvas.value.getBoundingClientRect()
  return { x: (e.clientX - r.left) / r.width * 480, y: (e.clientY - r.top) / r.height * 320 }
}
function onDown(e) {
  canvas.value?.setPointerCapture?.(e.pointerId)
  drawing = true; curUser = [posOf(e)]; userStrokes.push(curUser)
}
function onMove(e) { if (drawing && curUser) curUser.push(posOf(e)) }
function onUp() {
  if (!drawing) return
  drawing = false
  if (curUser && curUser.length > 3) {
    tried.value++
    hint.value = `已试画 ${tried.value} 笔 · 换个方向或快慢再试试`
    emit('try-stroke', tried.value)
  }
  curUser = null
}
function setupCanvas() {
  const c = canvas.value
  if (!c) return
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  c.width = 480 * dpr; c.height = 320 * dpr
  c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0)
}
onMounted(() => { setupCanvas(); restart() })
onBeforeUnmount(() => { stopNarration(); if (raf) cancelAnimationFrame(raf) })
watch(() => [props.profile?.id, props.density, props.dots, props.whitespace, props.focus, props.name], () => {
  stopNarration()
  setupCanvas(); restart()
})
</script>

<template>
  <div class="showcase">
    <div class="show-head">
      <div>
        <span class="show-tag">{{ profile.groupLabel }}</span>
        <span v-if="focusLabel" class="show-focus">正在看：{{ focusLabel }}</span>
      </div>
      <div class="show-ctrls">
        <button type="button" class="narrate-btn" :class="{ on: narrating }" @click="toggleNarration">
          {{ narrating ? '⏹ 停止讲解' : speechSupported ? '🔊 听小墨童讲' : '📖 字幕讲解' }}
        </button>
        <button type="button" @click="togglePlay">{{ playing ? '⏸ 暂停' : '▶ 继续' }}</button>
        <button type="button" @click="restart">↻ 重看演示</button>
        <button v-if="tried" type="button" @click="clearUser">清空试笔</button>
      </div>
    </div>

    <div class="canvas-wrap">
      <canvas ref="canvas" class="show-canvas"
        @pointerdown="onDown" @pointermove="onMove" @pointerup="onUp" @pointercancel="onUp" />
      <!-- 小墨童：戴东坡巾、执毛笔，沉稳口语讲解，讲到哪画到哪 -->
      <InkScholarGuide :line="currentLine" :stage-label="stageLabel"
        :speaking="narrating" @toggle="toggleNarration" />
      <span class="show-hint">{{ hint }}</span>
      <span class="show-label">{{ name }}</span>
    </div>
  </div>
</template>

<style scoped>
.showcase {
  border: 1px solid #e2d7c5;
  border-radius: 10px;
  background: #fffdf8;
  overflow: hidden;
  box-shadow: 0 3px 0 rgba(140, 75, 62, .07), 0 8px 22px rgba(60, 50, 35, .04);
}
.show-head {
  display: flex; align-items: center; justify-content: space-between;
  gap: 10px; flex-wrap: wrap; padding: 11px 14px;
  border-bottom: 1px solid #ece4d7; background: #faf6ef;
}
.show-tag {
  display: inline-block; font-size: 11px; color: #8c4b3e;
  border: 1px solid rgba(140, 75, 62, .35); border-radius: 4px; padding: 2px 8px; margin-right: 8px;
}
.show-focus { font-size: 12px; color: #6d5b4c; }
.show-ctrls { display: flex; gap: 6px; }
.show-ctrls button {
  font-size: 12px; padding: 4px 10px; color: #6d5b4c;
  background: #fffdf8; border: 1px solid #ded3c2; border-radius: 5px; cursor: pointer;
  transition: color .2s, border-color .2s;
}
.show-ctrls button:hover { color: #8c4b3e; border-color: #8c4b3e; }
.show-ctrls .narrate-btn { color: #8c4b3e; border-color: rgba(140,75,62,.45); background: #fbf3ea; }
.show-ctrls .narrate-btn.on { color: #fff; background: #8c4b3e; border-color: #8c4b3e; }
.canvas-wrap { position: relative; }
.show-canvas { display: block; width: 100%; aspect-ratio: 3 / 2; cursor: crosshair; touch-action: none; }
.show-hint {
  position: absolute; left: 12px; bottom: 10px;
  font-size: 11px; color: #6d5b4c;
  background: rgba(255, 253, 248, .86);
  padding: 3px 9px; border-radius: 4px; pointer-events: none;
}
.show-label {
  position: absolute; right: 12px; top: 10px;
  font-family: var(--font-serif); font-size: 13px; letter-spacing: 2px;
  color: rgba(50, 45, 40, .6); writing-mode: vertical-rl; pointer-events: none;
}
</style>

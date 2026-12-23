<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import InkScholarGuide from '@/components/InkScholarGuide.vue'
import { narrationFor, NARRATION_STAGES, questFor } from '@/data/brushNarration'
import {
  GUIDE_TRACKS, PRACTICE_INVITES, PRACTICE_WORDS, pointOnTrack, evaluateStroke
} from '@/data/brushCoach'
import { narrationClipUrl, coachClipUrl } from '@/data/xiaomotongVoice'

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
const stageIndex = ref(0)
const STAGE_NAMES = NARRATION_STAGES
const quest = computed(() => questFor(props.profile?.id))
const focusLabel = computed(() => props.profile?.traits?.[props.focus]?.title || '')

// 小墨童笔法五讲 + 亲手试笔：连续讲五讲 → 自动进入“亲手试笔” → 拖一笔立即点评
const narrating = ref(false)
const coachSpeaking = ref(false)
const lineIndex = ref(0)
const speechSupported = ref(typeof window !== 'undefined' && (typeof window.Audio !== 'undefined' || 'speechSynthesis' in window))
const practice = ref(false)      // 亲手试笔/点评阶段
const cleared = ref(false)       // 试笔是否画到位
const guideOn = ref(false)       // 画布显示运笔引导虚线
const guideActive = ref(false)   // 用户落笔中，引导自动变淡
const coachLine = ref('')        // 小墨童插话（邀请 / 点评），优先于讲解句
const coachStage = ref('')       // 亲手试笔 / 试笔点评 / 试笔中
// 点苔：三个亮圈要一个个亲手点亮
const dotLit = ref([false, false, false])
const dotTimes = [0, 0, 0]
function resetDots() {
  dotLit.value = [false, false, false]
  dotTimes[0] = dotTimes[1] = dotTimes[2] = 0
}
// 不讲解时，画面自播的起笔/行笔/收锋/落印对应第 2~5 讲
const drawLineIndex = computed(() => Math.min(STAGE_NAMES.length - 1, stageIndex.value + 1))
const showingIndex = computed(() => (narrating.value ? lineIndex.value : drawLineIndex.value))
const currentLine = computed(() => {
  if (coachLine.value) return coachLine.value
  const lines = narrationFor(props.profile?.id)
  return lines[showingIndex.value] || lines[0]
})
const stageLabel = computed(() => {
  if (coachStage.value) return coachStage.value
  const i = showingIndex.value
  return `第${i + 1}讲 · ${STAGE_NAMES[i] || ''}`
})
const guideTalking = computed(() => narrating.value || coachSpeaking.value)
const guideTrack = computed(() => GUIDE_TRACKS[props.profile?.id] || GUIDE_TRACKS.longline)
const hint = computed(() => {
  if (practice.value && cleared.value) return '🏅 试笔有成！再画一笔还能刷新招式'
  if (practice.value && guideOn.value && guideTrack.value.kind === 'dots') {
    const rest = dotLit.value.filter((x) => !x).length
    return `🎯 亲手试笔：在亮圈里啪、啪、啪点亮（还剩 ${rest} 个）`
  }
  if (practice.value && guideOn.value) return `🎯 亲手试笔：${guideTrack.value.tip}`
  if (tried.value > 0) return `已出招 ${tried.value} 次 · 换个方向或快慢再玩玩`
  return '按住笔，在纸上拖一笔试试 ✍'
})
const rewards = []

// 气泡逐字显现：句子推进时文字平滑流出来，不再整块弹跳
const displayLine = ref('')
let typeTimer = null
function typeOut(text) {
  if (typeTimer) { clearInterval(typeTimer); typeTimer = null }
  const target = text || ''
  displayLine.value = ''
  if (!target) return
  displayLine.value = target.slice(0, 1)
  let i = 1
  typeTimer = setInterval(() => {
    i += 1
    displayLine.value = target.slice(0, i)
    if (i >= target.length) { clearInterval(typeTimer); typeTimer = null }
  }, 46)
}
watch(currentLine, (v) => {
  if (!narrating.value && !coachLine.value) {
    if (typeTimer) { clearInterval(typeTimer); typeTimer = null }
    displayLine.value = v
    return
  }
  typeOut(v)
}, { immediate: true })

let narrToken = 0
let guardTimer = null
let coachTimer = null

// 小墨童的讲解音色：播放离线克隆好的语音片段（音色取自参考录音），缺片段或播放失败时才退回浏览器朗读
let activeAudio = null
function stopClip() {
  if (!activeAudio) return
  const a = activeAudio
  activeAudio = null
  try { a.onended = null; a.onerror = null; a.pause() } catch { /* 忽略播放器差异 */ }
}
function playClip(url, { onend, onerror } = {}) {
  stopClip()
  let settled = false
  try {
    const a = new Audio(url)
    a.preload = 'auto'
    activeAudio = a
    const finish = (ok) => {
      if (settled) return
      settled = true
      if (activeAudio === a) activeAudio = null
      if (ok) onend?.()
      else onerror?.()
    }
    a.onended = () => finish(true)
    a.onerror = () => finish(false)
    const p = a.play()
    if (p && p.then) p.catch(() => finish(false))
    return a
  } catch { onerror?.(); return null }
}
function pickVoice() {
  try {
    const voices = window.speechSynthesis?.getVoices?.() || []
    const zh = voices.filter((v) => /zh|cmn/i.test(v.lang))
    // 兜底朗读用清亮女声
    const child = zh.find((v) => /xiaoyi|xiaoxiao|huihui|tongtong|tingting|童|少女|女|female/i.test(v.name))
    return child || zh[0] || voices[0] || null
  } catch { return null }
}
function safeCancelSpeech() {
  stopClip()
  try { window.speechSynthesis?.cancel?.() } catch { /* 忽略浏览器语音接口差异 */ }
}
function speakTts(text, { rate = 1.02, pitch = 1.35 } = {}, onDone) {
  try {
    if (!('speechSynthesis' in window)) return false
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'zh-CN'
    u.rate = rate
    u.pitch = pitch
    u.volume = 1
    const v = pickVoice()
    if (v) u.voice = v
    let done = false
    const end = () => { if (done) return; done = true; onDone?.() }
    u.onend = end
    u.onerror = end
    window.speechSynthesis.speak(u)
    return true
  } catch { return false }
}
function clearGuard() {
  if (guardTimer) { clearTimeout(guardTimer); guardTimer = null }
}
/** 每句的防卡死安全阀：音频结束时驱动下一讲，音频加载/播放卡住时按字数兜底推进 */
function guardMs(text) {
  return Math.max(3600, text.length * 250 + 1500)
}
function fallbackNarr(i, token) {
  if (token !== narrToken || !narrating.value) return false
  const lines = narrationFor(props.profile?.id)
  clearGuard()
  guardTimer = setTimeout(() => {
    if (token === narrToken && narrating.value) playNarr(i + 1, token)
  }, guardMs(lines[i]))
  speakTts(lines[i], { rate: 1.02, pitch: 1.35 }, () => {
    if (token === narrToken && narrating.value) playNarr(i + 1, token)
  })
  return true
}
function playNarr(i, token) {
  if (token !== narrToken || !narrating.value) return
  const lines = narrationFor(props.profile?.id)
  if (i >= lines.length) { finishNarration(token); return }
  lineIndex.value = i
  clearGuard()
  const next = () => { if (token === narrToken && narrating.value) playNarr(i + 1, token) }
  const url = narrationClipUrl(props.profile?.id, i)
  if (url) {
    const a = playClip(url, { onend: next, onerror: () => { if (token === narrToken && narrating.value) fallbackNarr(i, token) } })
    if (a) return
  }
  if (!fallbackNarr(i, token)) {
    guardTimer = setTimeout(next, guardMs(lines[i]))
  }
}
function startNarration(startIdx = 0) {
  const lines = narrationFor(props.profile?.id)
  const from = Math.max(0, Math.min(lines.length - 1, Number(startIdx) || 0))
  resetCoach()
  const token = ++narrToken
  narrating.value = true
  restart() // 只重起一次动画，之后画面连续铺画，不再逐句硬跳
  playNarr(from, token)
}
/** 直接跳到某一讲（0=来历 … 4=落印）：从这一讲开始往后讲，不用一步步等 */
function jumpToStage(i) {
  startNarration(i)
}
function finishNarration(token) {
  if (token !== undefined && token !== narrToken) return
  if (!narrating.value) return
  clearGuard()
  narrating.value = false
  enterPractice(true)
}
/** 小墨童说一句点评/邀请（克隆音色短句，读完自动收起说话动作） */
function speakCoach(text, cancel = true) {
  if (coachTimer) { clearTimeout(coachTimer); coachTimer = null }
  if (cancel) safeCancelSpeech()
  coachSpeaking.value = true
  const done = () => {
    if (coachTimer) { clearTimeout(coachTimer); coachTimer = null }
    coachSpeaking.value = false
  }
  // 安全阀：音频或朗读卡住时也能自动收起说话动作
  coachTimer = setTimeout(done, Math.max(3500, text.length * 300 + 2500))
  const url = coachClipUrl(text)
  if (url) {
    const a = playClip(url, {
      onend: done,
      onerror: () => {
        if (!speakTts(text, { rate: 1.06, pitch: 1.42 }, done) && !coachTimer) coachTimer = setTimeout(done, 2200)
      }
    })
    if (a) return
  }
  if (!speakTts(text, { rate: 1.06, pitch: 1.42 }, done)) {
    if (coachTimer) { clearTimeout(coachTimer); coachTimer = null }
    coachTimer = setTimeout(done, 2200)
  }
}
/** 讲完自动把画笔交给用户：亮出引导虚线 + 小墨童发出邀请 */
function enterPractice(sayInvite = true) {
  practice.value = true
  cleared.value = false
  guideOn.value = true
  guideActive.value = false
  coachStage.value = '亲手试笔'
  const invite = PRACTICE_INVITES[props.profile?.id] || PRACTICE_INVITES.longline
  coachLine.value = invite
  if (sayInvite) speakCoach(invite)
}
function resetCoach() {
  narrToken += 1
  clearGuard()
  if (coachTimer) { clearTimeout(coachTimer); coachTimer = null }
  narrating.value = false
  coachSpeaking.value = false
  practice.value = false
  cleared.value = false
  guideOn.value = false
  guideActive.value = false
  coachLine.value = ''
  coachStage.value = ''
  resetDots()
  safeCancelSpeech()
}
function stopNarration() { resetCoach() }
function toggleNarration() {
  if (narrating.value) resetCoach()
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
    const cols = Math.max(2, Math.ceil((10 + density / 100 * 16) * (f === 1 ? 1.3 : 1)))
    const n = cols * (f === 1 ? 3 : 2)
    for (let i = 0; i < n; i++) {
      const col = i % cols
      const x = 46 + col * (380 / cols) + (rnd(i, 'x') - 0.5) * 22
      const y = f === 0 ? 138 - Math.sin(col / cols * Math.PI) * 24 + rnd(i, 'y') * 14
        : f === 1 ? 126 + (i % 3) * 34 + rnd(i, 'y') * 12
        : 126 + rnd(i, 'y') * 44
      const len = f === 0 ? 96 + rnd(i, 'len') * 46 : f === 1 ? 60 + rnd(i, 'len') * 42 : 74 + rnd(i, 'len') * 72
      const bend = f === 0 ? -20 + (rnd(i, 'b') - 0.5) * 16 : (rnd(i, 'b') - 0.35) * 46
      const alpha = f === 2 ? 0.16 + (i / n) * 0.68 : 0.3 + rnd(i, 'a') * 0.42
      push({ type: 'stroke', color: INK, alpha,
        pts: curve(x, y, x + bend, y + len * 0.55, x + bend * 0.6, y + len, 1.3 + rnd(i, 'w') * 1.8, 0.6 + rnd(i, 'w2') * 0.9, 22) }, i)
    }
    const dN = Math.round(5 + dots / 100 * 16)
    for (let i = 0; i < dN; i++) push({ type: 'dot', color: INK, alpha: 0.28 + rnd(i, 'da') * 0.4,
      x: 60 + rnd(i, 'dx') * 260, y: 235 + rnd(i, 'dy') * 38, r: 1.2 + rnd(i, 'dr') * 2.4 }, i)
  } else if (id === 'chop') {
    const n = Math.round((8 + density / 100 * 16) * (f === 2 ? .6 : f === 0 ? .7 : 1))
    for (let i = 0; i < n; i++) {
      const x = 58 + rnd(i, 'x') * 280, y = 142 + rnd(i, 'y') * 100
      const len = f === 0 ? 62 + rnd(i, 'len') * 58 : 34 + rnd(i, 'len') * 62
      const slant = f === 1 ? (i % 2 ? 1 : -1) * (24 + rnd(i, 's') * 28) : (rnd(i, 's') - 0.3) * 40
      push({ type: 'chop', color: INK, alpha: f === 2 ? 0.58 + rnd(i, 'a') * 0.36 : 0.24 + rnd(i, 'a') * 0.45,
        pts: [{ x, y, w: (7 + rnd(i, 'w') * 6) * (f === 0 ? 1.65 : 1) }, { x: x + slant * 0.6, y: y + len * 0.5, w: (5 + rnd(i, 'w') * 4) * (f === 0 ? 1.4 : 1) }, { x: x + slant, y: y + len * 0.72, w: 1.2 }] }, i)
    }
  } else if (id === 'dot') {
    if (f === 2) {
      push({ type: 'wash', color: '70,76,82', alpha: .12, x: 210, y: 212, r: 132 }, 0)
      push({ type: 'wash', color: '86,92,98', alpha: .1, x: 280, y: 190, r: 96 }, 1)
    }
    const n = Math.round(24 + dots / 100 * 70)
    for (let i = 0; i < n; i++) {
      const cluster = f === 0 ? i % 4 !== 0 : rnd(i, 'cl') > 0.32
      const cx = i % 2 ? 140 : 320
      const x = f === 0 ? (cluster ? cx + (rnd(i, 'x') - .5) * 84 : 45 + rnd(i, 'x') * 300)
        : cluster ? 180 + (rnd(i, 'x') - 0.5) * 130 : 45 + rnd(i, 'x') * 290
      const y = 150 + rnd(i, 'y') * 130
      push({ type: 'dot', color: INK,
        alpha: f === 1 ? 0.16 + rnd(i, 'a') * 0.74 : f === 2 ? 0.55 + rnd(i, 'a') * 0.4 : 0.24 + rnd(i, 'a') * 0.58,
        x, y, r: f === 1 ? 1.6 + rnd(i, 'r') * 6.8 : 2.4 + rnd(i, 'r') * (f === 2 ? 4.6 : 3.4), wide: true }, i)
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
    if (f === 0) {
      for (let i = 0; i < 5; i++) push({ type: 'wash', color: '44,48,54',
        alpha: .08 + i * .13, x: 80 + i * 76, y: 206, r: 42 }, i)
    } else if (f === 1) {
      for (let i = 0; i < 3; i++) push({ type: 'wash', color: '44,48,54',
        alpha: .14 + i * .12, x: 230, y: 206, r: 94 - i * 22 }, i)
    } else {
      push({ type: 'wash', color: '62,68,74', alpha: .24, x: 172, y: 202, r: 86 }, 0)
      push({ type: 'wash', color: '34,38,44', alpha: .52, x: 268, y: 210, r: 62 }, 1)
    }
    const dN = Math.round(6 + dots / 100 * 18)
    for (let i = 0; i < dN; i++) push({ type: 'dot', color: INK, alpha: 0.25 + rnd(i, 'a') * 0.4,
      x: 70 + rnd(i, 'x') * 220, y: 175 + rnd(i, 'y') * 90, r: 2 + rnd(i, 'r') * 4 }, i)
  } else if (id === 'line') {
    const n = f === 0 ? 1 : Math.round(5 + density / 100 * 9)
    for (let i = 0; i < n; i++) {
      const x = f === 0 ? 110 : 60 + i * (310 / n)
      const w0 = f === 1 ? 9 : f === 0 ? 5 : 3.6 + rnd(i, 'w') * 2
      const pts = f === 2
        ? Array.from({ length: 31 }, (_, k) => ({ x: 50 + k * 12, y: 190 + Math.sin(k / 4) * 34, w: w0 - (k / 30) * (w0 - .8) }))
        : curve(x, 138 + rnd(i, 'y') * 20, x + (rnd(i, 'b') - 0.5) * 80, 205 + rnd(i, 'b2') * 30,
          x + (rnd(i, 'e') - 0.5) * 90, 265 + rnd(i, 'e2') * 20, w0, 0.8, 30)
      push({ type: 'stroke', color: INK, alpha: 0.42 + rnd(i, 'a') * 0.35, pts }, i)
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

/** 底部右侧的「来历 → 起笔 → 行笔 → 收锋 → 落印」五讲进度条；讲解时高亮跟随当前讲次 */
function drawStageBar(ctx, loopT, activeStage = null) {
  const N = STAGE_NAMES.length
  const x = 198, y = 305, w = 270, seg = w / N
  const p = clamp(loopT / totalDur)
  const cur = activeStage == null
    ? Math.min(N - 1, Math.floor(p * 4) + 1)
    : Math.min(N - 1, Math.max(0, activeStage))
  ctx.save()
  for (let i = 0; i < N; i++) {
    const sx = x + i * seg
    const on = i <= cur
    const isCur = i === cur
    ctx.fillStyle = isCur ? 'rgba(140,75,62,.95)' : on ? 'rgba(140,75,62,.45)' : 'rgba(120,108,92,.2)'
    ctx.beginPath(); ctx.roundRect(sx, y, seg - 8, isCur ? 4 : 3, 2); ctx.fill()
    ctx.fillStyle = isCur ? '#8c4b3e' : on ? 'rgba(140,75,62,.7)' : 'rgba(100,90,78,.72)'
    ctx.font = isCur ? 'bold 10.5px sans-serif' : '10.5px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(`${i + 1} ${STAGE_NAMES[i]}`, sx + (seg - 8) / 2, y - 5)
  }
  ctx.restore()
}

/** 三个特点各自的「特写」提示：点一下，画面立刻换一处放大给你看 */
const FOCUS_TIPS = {
  longline: ['长线跟着山坡弯', '坡脚密、山脊疏', '一遍遍加墨，越叠越润'],
  chop: ['笔躺下来横扫过去', '转折见方，棱角分明', '一刀下去，黑白分明'],
  dot: ['几点挨一起、几点散开', '大点重、小点轻', '浓墨一点，整幅提神'],
  swirl: ['手腕转圈，线条圆转', '一笔接一笔不断气', '石头像裹在云里'],
  blank: ['不画水，白处就是水', '景挤一角，反而更开阔', '看得少，想得多'],
  ink: ['焦浓重淡清，加水调出来', '干一遍再染一遍', '湿墨撞浓墨，自己长边界'],
  line: ['不靠明暗，全看一根线', '按下去粗、提起来细', '线一飘，衣带就动了'],
  color: ['先立住墨骨再上色', '一层层薄薄地罩', '颜色透出底下的墨'],
  composite: ['把写字的笔势带进画里', '笔越少，味道越足', '题诗配朱印，才算齐活']
}

function drawCalloutArt(ctx, id, f, cx, cy, t) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  const sway = Math.sin(t / 700) * 2
  if (id === 'longline') {
    if (f === 0) {
      ctx.strokeStyle = 'rgba(140,75,62,.45)'; ctx.lineWidth = 1.2; ctx.setLineDash([3, 3])
      ctx.beginPath(); ctx.moveTo(-30, -16); ctx.quadraticCurveTo(0, -26, 30, -12); ctx.stroke(); ctx.setLineDash([])
      ctx.strokeStyle = 'rgba(44,48,54,.78)'; ctx.lineWidth = 2
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(i * 11, -16); ctx.quadraticCurveTo(i * 11 - 4, 2, i * 11 - 2, 22); ctx.stroke()
      }
    } else if (f === 1) {
      ctx.strokeStyle = 'rgba(44,48,54,.72)'; ctx.lineWidth = 1.3
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-24 + i * 16, -22); ctx.lineTo(-24 + i * 16, -6); ctx.stroke() }
      for (let i = 0; i < 11; i++) { ctx.beginPath(); ctx.moveTo(-27 + i * 5.4, 4); ctx.lineTo(-27 + i * 5.4, 24); ctx.stroke() }
      ctx.fillStyle = '#8c4b3e'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'
      ctx.fillText('疏', 0, -24); ctx.fillText('密', 0, 29)
    } else {
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = `rgba(44,48,54,${.22 + i * .28})`; ctx.lineWidth = 2.6 - i * .5
        ctx.beginPath(); ctx.moveTo(-24, -14 + i * 9); ctx.quadraticCurveTo(0, -20 + i * 9 + sway, 24, -12 + i * 9); ctx.stroke()
      }
      ctx.fillStyle = '#8c4b3e'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'
      ctx.fillText('淡 → 浓', 0, 26)
    }
  } else if (id === 'chop') {
    if (f === 0) {
      ctx.fillStyle = 'rgba(44,48,54,.78)'
      ctx.beginPath(); ctx.moveTo(-22, -20); ctx.lineTo(-8, -20); ctx.lineTo(8, 18); ctx.lineTo(1, 22); ctx.closePath(); ctx.fill()
      ctx.strokeStyle = '#b8402c'; ctx.lineWidth = 1.3; ctx.setLineDash([3, 2])
      ctx.beginPath(); ctx.moveTo(-30, -24); ctx.lineTo(14, 22); ctx.stroke(); ctx.setLineDash([])
    } else if (f === 1) {
      ctx.strokeStyle = 'rgba(44,48,54,.8)'; ctx.lineWidth = 2.4
      ctx.beginPath(); ctx.moveTo(-24, 20); ctx.lineTo(-6, -14); ctx.lineTo(10, 4); ctx.lineTo(26, -20); ctx.stroke()
      ctx.strokeStyle = '#b8402c'; ctx.lineWidth = 1.4
      ctx.beginPath(); ctx.arc(-6, -14, 6, 0, Math.PI * 2); ctx.stroke()
      ctx.beginPath(); ctx.arc(10, 4, 6, 0, Math.PI * 2); ctx.stroke()
    } else {
      ctx.fillStyle = 'rgba(44,48,54,.85)'
      ctx.beginPath(); ctx.moveTo(-26, -22); ctx.lineTo(-2, -22); ctx.lineTo(12, 20); ctx.lineTo(-10, 20); ctx.closePath(); ctx.fill()
      ctx.fillStyle = 'rgba(255,253,248,.9)'; ctx.fillRect(6, -24, 22, 46)
    }
  } else if (id === 'dot') {
    if (f === 0) {
      ctx.fillStyle = 'rgba(44,48,54,.75)'
      for (let i = 0; i < 7; i++) {
        ctx.beginPath()
        ctx.arc(-12 + (i % 3) * 7 + sway * .3, -6 + Math.floor(i / 3) * 7, 3.2, 0, Math.PI * 2)
        ctx.fill()
      }
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(16 + i * 7, 6 + (i % 2) * 9, 2.5, 0, Math.PI * 2); ctx.fill() }
      ctx.strokeStyle = '#b8402c'; ctx.lineWidth = 1; ctx.setLineDash([2, 2])
      ctx.beginPath(); ctx.arc(-8, 0, 15, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([])
    } else if (f === 1) {
      ctx.fillStyle = 'rgba(44,48,54,.85)'; ctx.beginPath(); ctx.ellipse(-12, -6, 8, 6, -.2, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = 'rgba(44,48,54,.35)'; ctx.beginPath(); ctx.ellipse(14, 8, 3, 2.4, -.2, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#8c4b3e'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'
      ctx.fillText('大·浓', -10, -20); ctx.fillText('小·淡', 14, 24)
    } else {
      ctx.fillStyle = 'rgba(60,66,72,.1)'; ctx.beginPath(); ctx.ellipse(0, 2, 28, 18, 0, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = 'rgba(38,42,48,.92)'
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(-10 + i * 11, -4 + (i % 2) * 8, 4, 3, -.2, 0, Math.PI * 2); ctx.fill() }
      ctx.strokeStyle = '#b8402c'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(0, 2, 20, 0, Math.PI * 2); ctx.stroke()
    }
  } else if (id === 'swirl') {
    if (f === 0) {
      ctx.strokeStyle = 'rgba(44,48,54,.8)'; ctx.lineWidth = 2
      ctx.beginPath(); ctx.arc(0, 0, 20, .4, Math.PI * 1.9 + sway * .02); ctx.stroke()
      ctx.strokeStyle = '#b8402c'; ctx.lineWidth = 1.2
      ctx.beginPath(); ctx.arc(20, -6, 4, .6, 2.4); ctx.stroke()
    } else if (f === 1) {
      ctx.strokeStyle = 'rgba(44,48,54,.78)'; ctx.lineWidth = 2
      ctx.beginPath()
      for (let k = 0; k <= 40; k++) { const a = k / 40 * Math.PI * 4.2; const r = 24 - k / 40 * 16; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) }
      ctx.stroke()
    } else {
      ctx.strokeStyle = 'rgba(120,130,140,.55)'; ctx.lineWidth = 2
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(-14 + i * 14, sway * .5, 12, .2, Math.PI * 1.5); ctx.stroke() }
      ctx.fillStyle = '#8c4b3e'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('云气流动', 0, 26)
    }
  } else if (id === 'blank') {
    if (f === 0) {
      ctx.strokeStyle = 'rgba(44,48,54,.2)'; ctx.lineWidth = 1
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-28, 12 + i * 6); ctx.lineTo(28, 12 + i * 6); ctx.stroke() }
      ctx.fillStyle = '#8c4b3e'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('空白 = 水', 0, -16)
    } else if (f === 1) {
      ctx.strokeStyle = 'rgba(44,48,54,.75)'; ctx.lineWidth = 1.8
      ctx.beginPath(); ctx.moveTo(-26, 20); ctx.quadraticCurveTo(-18, -18, -2, 6); ctx.stroke()
      ctx.strokeStyle = '#b8402c'; ctx.lineWidth = 1.2; ctx.setLineDash([3, 2]); ctx.strokeRect(-30, -24, 36, 48); ctx.setLineDash([])
    } else {
      ctx.strokeStyle = '#8c4b3e'; ctx.lineWidth = 1.2; ctx.setLineDash([3, 3])
      ctx.beginPath(); ctx.moveTo(-26, 16); ctx.quadraticCurveTo(0, -22, 26, 14); ctx.stroke(); ctx.setLineDash([])
      ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('想象出来的山', 0, 28)
    }
  } else if (id === 'ink') {
    if (f === 0) {
      for (let i = 0; i < 5; i++) { ctx.fillStyle = `rgba(38,42,48,${.12 + i * .2})`; ctx.fillRect(-24 + i * 10, -14, 9, 28) }
      ctx.fillStyle = '#8c4b3e'; ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('焦 浓 重 淡 清', 0, 26)
    } else if (f === 1) {
      for (let i = 0; i < 3; i++) { ctx.fillStyle = `rgba(44,48,54,${.14 + i * .14})`; ctx.beginPath(); ctx.arc(0, 0, 26 - i * 7, 0, Math.PI * 2); ctx.fill() }
      ctx.fillStyle = '#8c4b3e'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('叠三遍', 0, 30)
    } else {
      const g1 = ctx.createRadialGradient(-10, -2, 0, -10, -2, 22)
      g1.addColorStop(0, 'rgba(38,42,48,.5)'); g1.addColorStop(1, 'rgba(38,42,48,0)')
      ctx.fillStyle = g1; ctx.beginPath(); ctx.arc(-10, -2, 22, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = 'rgba(38,42,48,.85)'; ctx.beginPath(); ctx.arc(10, 4, 9 + sway * .5, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = '#b8402c'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.stroke()
    }
  } else if (id === 'line') {
    if (f === 0) {
      ctx.strokeStyle = 'rgba(44,48,54,.82)'; ctx.lineWidth = 2
      ctx.beginPath(); ctx.moveTo(-28, 20); ctx.bezierCurveTo(-12, -24, 10, 24, 28, -20); ctx.stroke()
    } else if (f === 1) {
      ctx.fillStyle = 'rgba(44,48,54,.85)'
      ctx.beginPath(); ctx.moveTo(-28, 20); ctx.quadraticCurveTo(-12, 0, 26, -20); ctx.quadraticCurveTo(-6, 6, -24, 23); ctx.closePath(); ctx.fill()
      ctx.fillStyle = '#8c4b3e'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('按 → 提', 0, 28)
    } else {
      ctx.strokeStyle = 'rgba(44,48,54,.8)'; ctx.lineWidth = 2.2
      ctx.beginPath()
      for (let x = -28; x <= 28; x += 4) ctx.lineTo(x, Math.sin(x / 11 + t / 500) * 13)
      ctx.stroke()
      ctx.strokeStyle = '#b8402c'; ctx.lineWidth = 1.1
      ctx.beginPath(); ctx.moveTo(-28, -24); ctx.lineTo(24, -24); ctx.lineTo(18, -28); ctx.stroke()
    }
  } else if (id === 'color') {
    if (f === 0) {
      ctx.strokeStyle = 'rgba(44,48,54,.82)'; ctx.lineWidth = 2
      ctx.beginPath(); ctx.moveTo(-24, 18); ctx.quadraticCurveTo(0, -18, 24, 14); ctx.stroke()
      ctx.fillStyle = '#8c4b3e'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('先立墨骨', 0, 28)
    } else if (f === 1) {
      const cols = ['176,108,72', '72,118,128', '108,132,96']
      cols.forEach((c, i) => {
        ctx.fillStyle = `rgba(${c},.3)`
        ctx.beginPath(); ctx.arc(-14 + i * 14, -4 + (i % 2) * 8, 12, 0, Math.PI * 2); ctx.fill()
      })
    } else {
      ctx.fillStyle = 'rgba(72,118,128,.32)'; ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = 'rgba(34,38,44,.92)'; ctx.lineWidth = 2.4
      ctx.beginPath(); ctx.moveTo(-24, 14); ctx.quadraticCurveTo(0, -16, 24, 12); ctx.stroke()
      ctx.fillStyle = '#8c4b3e'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('墨压住色', 0, 28)
    }
  } else {
    if (f === 0) {
      ctx.strokeStyle = 'rgba(44,48,54,.82)'; ctx.lineWidth = 3
      ctx.beginPath(); ctx.moveTo(-24, 16); ctx.bezierCurveTo(-10, -18, 6, 22, 24, -16); ctx.stroke()
      ctx.fillStyle = '#8c4b3e'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('写字笔势', 0, 28)
    } else if (f === 1) {
      ctx.strokeStyle = 'rgba(44,48,54,.8)'; ctx.lineWidth = 2
      ctx.beginPath(); ctx.moveTo(-16, 16); ctx.quadraticCurveTo(-2, -12, 14, 8); ctx.stroke()
      ctx.strokeStyle = '#b8402c'; ctx.lineWidth = 1; ctx.setLineDash([3, 2]); ctx.strokeRect(-28, -24, 56, 48); ctx.setLineDash([])
    } else {
      ctx.strokeStyle = 'rgba(44,48,54,.7)'; ctx.lineWidth = 1.8
      ctx.beginPath(); ctx.moveTo(-22, 16); ctx.quadraticCurveTo(-4, -10, 12, 12); ctx.stroke()
      ctx.fillStyle = 'rgba(44,48,54,.8)'; ctx.font = '10px serif'; ctx.textAlign = 'left'; ctx.fillText('诗', -24, -14)
      ctx.fillStyle = '#b8402c'; ctx.fillRect(10, -20, 12, 12)
      ctx.fillStyle = '#fff'; ctx.font = 'bold 8px serif'; ctx.textAlign = 'center'; ctx.fillText('印', 16, -11)
    }
  }
  ctx.restore()
}

/** 三个特点各自的主画面落点：点 01/02/03，圆圈就分别跳到不同的笔法位置 */
const FOCUS_SPOTS = {
  longline: [{ x: 112, y: 158 }, { x: 220, y: 206 }, { x: 326, y: 182 }],
  chop:     [{ x: 118, y: 166 }, { x: 224, y: 190 }, { x: 326, y: 200 }],
  dot:      [{ x: 124, y: 186 }, { x: 318, y: 194 }, { x: 222, y: 162 }],
  swirl:    [{ x: 116, y: 178 }, { x: 224, y: 204 }, { x: 324, y: 162 }],
  blank:    [{ x: 322, y: 194 }, { x: 116, y: 178 }, { x: 222, y: 150 }],
  ink:      [{ x: 118, y: 198 }, { x: 230, y: 198 }, { x: 324, y: 194 }],
  line:     [{ x: 118, y: 176 }, { x: 224, y: 198 }, { x: 326, y: 176 }],
  color:    [{ x: 118, y: 172 }, { x: 224, y: 196 }, { x: 324, y: 196 }],
  composite:[{ x: 118, y: 176 }, { x: 224, y: 198 }, { x: 354, y: 96 }]
}

/** 在画布上画「独立落点 + 局部着重笔法 + 特写窗」，让三个特点一眼看出各指哪里 */
function drawFocusOverlay(ctx, id, f, loopT) {
  if (practice.value) return // 跟练时让位给运笔引导虚线
  const fade = clamp((loopT - 220) / 480)
  if (fade <= 0) return
  const title = props.profile?.traits?.[f]?.title || ''
  const tip = (FOCUS_TIPS[id] || FOCUS_TIPS.longline)[f] || ''
  const pulse = 1 + Math.sin(loopT / 520) * .04
  const spots = FOCUS_SPOTS[id] || FOCUS_SPOTS.longline
  const spot = spots[f] || spots[0]
  const fx = spot.x, fy = spot.y
  // 落点靠右上时，特写窗自动翻到左上，避免挡住落点
  const cx = fx > 245 && fy < 145 ? 112 : 356
  const cy = 88, r = 42, ringR = 40 * pulse
  const dx = cx - fx, dy = cy - fy
  const dist = Math.hypot(dx, dy) || 1
  const ux = dx / dist, uy = dy / dist
  ctx.save()
  ctx.globalAlpha = fade * .92

  // 1) 落点暖光 + 半透明宣纸底，直接与主画面区别开
  const halo = ctx.createRadialGradient(fx, fy, 8, fx, fy, 58)
  halo.addColorStop(0, 'rgba(184,64,44,.18)')
  halo.addColorStop(1, 'rgba(184,64,44,0)')
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(fx, fy, 58, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = 'rgba(255,253,248,.62)'
  ctx.beginPath(); ctx.arc(fx, fy, 34, 0, Math.PI * 2); ctx.fill()

  // 2) 在落点处直接着重画出该特点对应的笔法示意（与右上特写呼应）
  drawCalloutArt(ctx, id, f, fx, fy, loopT)

  // 3) 落点虚线聚焦圈 + 与特点卡一致的 01/02/03 编号徽标
  ctx.strokeStyle = 'rgba(184,64,44,.85)'; ctx.lineWidth = 1.6; ctx.setLineDash([5, 4])
  ctx.beginPath(); ctx.arc(fx, fy, ringR, 0, Math.PI * 2); ctx.stroke()
  ctx.setLineDash([])
  const bx = fx - ringR * .72
  const by = fy - ringR * .72 < 24 ? fy + ringR * .72 : fy - ringR * .72
  ctx.fillStyle = '#b8402c'
  ctx.beginPath(); ctx.arc(bx, by, 11, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif'
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillText(`0${f + 1}`, bx, by + .5)

  // 4) 从落点边缘连到特写窗边缘的动态引线
  ctx.strokeStyle = 'rgba(184,64,44,.62)'; ctx.lineWidth = 1.3; ctx.setLineDash([4, 3])
  ctx.beginPath()
  ctx.moveTo(fx + ux * ringR, fy + uy * ringR)
  ctx.lineTo(cx - ux * (r + 2), cy - uy * (r + 2))
  ctx.stroke()
  ctx.setLineDash([])

  // 5) 特写圆窗
  ctx.save()
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip()
  const bg = ctx.createRadialGradient(cx, cy, 4, cx, cy, r)
  bg.addColorStop(0, '#fffdf8'); bg.addColorStop(1, '#f3ebdc')
  ctx.fillStyle = bg; ctx.fillRect(cx - r, cy - r, r * 2, r * 2)
  drawCalloutArt(ctx, id, f, cx, cy - 4, loopT)
  ctx.restore()
  ctx.strokeStyle = '#b8402c'; ctx.lineWidth = 1.8; ctx.setLineDash([4, 3])
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke()
  ctx.setLineDash([])
  // 特写标签
  const label = `特写 · ${title}`
  ctx.font = 'bold 11px sans-serif'
  const lw = Math.max(84, ctx.measureText(label).width + 16)
  ctx.fillStyle = 'rgba(140,75,62,.92)'
  ctx.beginPath(); ctx.roundRect(cx - lw / 2, cy + r - 6, lw, 19, 9); ctx.fill()
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillText(label, cx, cy + r + 4)
  // 一句动作提示：圆窗在左上时移到右侧，避免贴到画布顶边
  ctx.font = '11px sans-serif'
  const tw = ctx.measureText(tip).width + 16
  const leftMode = cx < 200
  const tx = leftMode ? cx + r + 10 : cx - tw / 2
  const ty = leftMode ? cy - 10 : cy - r - 25
  ctx.fillStyle = 'rgba(255,253,248,.94)'
  ctx.strokeStyle = 'rgba(140,75,62,.35)'; ctx.lineWidth = 1
  ctx.beginPath(); ctx.roundRect(tx, ty, tw, 20, 10); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#6d5b4c'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
  ctx.fillText(tip, tx + 8, ty + 10)
  ctx.restore()
}

function prand(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}
function denseStroke(st, maxSeg = 6) {
  const out = []
  for (let i = 0; i < st.length; i++) {
    const p = st[i]
    if (i === 0) { out.push({ x: p.x, y: p.y, t: p.t || 0 }); continue }
    const q = st[i - 1]
    const d = Math.hypot(p.x - q.x, p.y - q.y)
    const n = Math.max(1, Math.ceil(d / maxSeg))
    for (let k = 1; k <= n; k++) {
      const f = k / n
      out.push({
        x: q.x + (p.x - q.x) * f,
        y: q.y + (p.y - q.y) * f,
        t: (q.t || 0) + ((p.t || 0) - (q.t || 0)) * f
      })
    }
  }
  return out
}
function strokeLen(pts) {
  let len = 0
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)
  return len
}
function ribbonPath(ctx, pts, widths) {
  const left = [], right = []
  for (let i = 0; i < pts.length; i++) {
    const prev = pts[Math.max(0, i - 1)]
    const next = pts[Math.min(pts.length - 1, i + 1)]
    const dx = next.x - prev.x, dy = next.y - prev.y
    const l = Math.hypot(dx, dy) || 1
    const nx = -dy / l, ny = dx / l
    const w = (widths[i] ?? widths[widths.length - 1] ?? 2) / 2
    left.push([pts[i].x + nx * w, pts[i].y + ny * w])
    right.push([pts[i].x - nx * w, pts[i].y - ny * w])
  }
  ctx.beginPath()
  ctx.moveTo(left[0][0], left[0][1])
  for (let i = 1; i < left.length; i++) ctx.lineTo(left[i][0], left[i][1])
  for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1])
  ctx.closePath()
}
function fillRibbon(ctx, pts, widths, fill) {
  if (!pts.length) return
  if (pts.length === 1) {
    ctx.fillStyle = fill
    ctx.beginPath(); ctx.arc(pts[0].x, pts[0].y, Math.max(1.4, (widths[0] || 4) / 2), 0, Math.PI * 2); ctx.fill()
    return
  }
  ribbonPath(ctx, pts, widths)
  ctx.fillStyle = fill
  ctx.fill()
}
function softBlob(ctx, x, y, r, alpha, rgb = '36,40,46') {
  const g = ctx.createRadialGradient(x, y, 1, x, y, r)
  g.addColorStop(0, `rgba(${rgb},${alpha})`)
  g.addColorStop(.55, `rgba(${rgb},${alpha * .5})`)
  g.addColorStop(1, `rgba(${rgb},0)`)
  ctx.fillStyle = g
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill()
}
/** 不规则墨点：水晕外圈 + 参差墨团 + 中心浓墨 + 边缘墨星 */
function drawInkBlob(ctx, cx, cy, r, alpha) {
  softBlob(ctx, cx, cy, r * 2, alpha * .16)
  const n = 12
  const a0 = prand(cx * .07 + cy * .03) * Math.PI * 2
  ctx.beginPath()
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * Math.PI * 2
    const rr = r * (.76 + prand(cx * .13 + i * 1.7 + cy * .05) * .42)
    const x = cx + Math.cos(a) * rr
    const y = cy + Math.sin(a) * rr * .92
    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y)
  }
  ctx.closePath()
  ctx.fillStyle = `rgba(34,38,44,${alpha})`
  ctx.fill()
  ctx.fillStyle = `rgba(22,26,32,${alpha * .45})`
  ctx.beginPath(); ctx.ellipse(cx - r * .14, cy - r * .1, r * .5, r * .4, -.3, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = `rgba(34,38,44,${alpha * .55})`
  for (let i = 0; i < 5; i++) {
    const a = prand(cx * .05 + i * 2.3 + cy * .07) * Math.PI * 2
    const d = r * (1.3 + prand(cy * .03 + i * 1.1) * .75)
    ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d * .9, .7 + prand(i + cx * .02) * 1.1, 0, Math.PI * 2); ctx.fill()
  }
}
function paintUserStrokes(ctx) {
  const id = props.profile?.id || 'longline'
  userStrokes.forEach((st, idx) => {
    if (!st || !st.length) return
    ctx.save()
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'
    const p = denseStroke(st, id === 'ink' ? 9 : 5)
    if (id === 'dot') {
      const len = strokeLen(st)
      if (len >= 42) {
        p.forEach((q, i) => { if (i % 2 === 0) drawInkBlob(ctx, q.x, q.y, 3 + prand(i + q.x) * 2.6, .5) })
      } else {
        const p0 = st[0], p1 = st[st.length - 1]
        const dur = Math.max(0, (p1.t || 0) - (p0.t || 0))
        const r = 6.2 + Math.min(4, dur / 90) + Math.min(2.5, Math.hypot(p1.x - p0.x, p1.y - p0.y) * .25)
        drawInkBlob(ctx, p0.x, p0.y, r, .88)
      }
    } else if (id === 'chop') {
      const n = p.length
      if (n === 1) fillRibbon(ctx, p, [8], 'rgba(34,38,44,.6)')
      else {
        const w = p.map((_, i) => { const u = i / (n - 1); return Math.max(2.4, 14 * (1 - u * .7) + Math.sin(u * Math.PI) * 3) })
        fillRibbon(ctx, p, w, 'rgba(36,40,46,.64)')
        ctx.strokeStyle = 'rgba(250,244,232,.24)'; ctx.lineWidth = 1.2
        ctx.beginPath()
        for (let i = 2; i < n - 1; i++) {
          const prev = p[Math.max(0, i - 1)], next = p[Math.min(n - 1, i + 1)]
          const dx = next.x - prev.x, dy = next.y - prev.y, l = Math.hypot(dx, dy) || 1
          const off = w[i] * .22 * Math.sin(i * .5)
          const x = p[i].x - dy / l * off, y = p[i].y + dx / l * off
          if (i === 2) ctx.moveTo(x, y); else ctx.lineTo(x, y)
        }
        ctx.stroke()
        const e = p[n - 1]
        ctx.fillStyle = 'rgba(34,38,44,.5)'
        for (let i = 0; i < 3; i++) {
          const a = prand(e.x * .1 + i + e.y * .03) * Math.PI * 2
          ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * (5 + i * 2), e.y + Math.sin(a) * (5 + i * 2), 1.1 + i * .3, 0, Math.PI * 2); ctx.fill()
        }
      }
    } else if (id === 'longline') {
      const n = p.length
      if (n === 1) fillRibbon(ctx, p, [3.6], 'rgba(42,46,52,.55)')
      else {
        const w = p.map((_, i) => { const u = i / (n - 1); return 1.4 + Math.pow(Math.sin(Math.PI * u), .8) * 5.0 })
        fillRibbon(ctx, p, w, 'rgba(40,44,50,.55)')
        for (const base of [-1.7, 0.2, 1.8]) {
          ctx.strokeStyle = 'rgba(250,246,236,.32)'; ctx.lineWidth = .75
          ctx.beginPath()
          for (let i = 1; i < n; i++) {
            const prev = p[Math.max(0, i - 1)], next = p[Math.min(n - 1, i + 1)]
            const dx = next.x - prev.x, dy = next.y - prev.y, l = Math.hypot(dx, dy) || 1
            const off = base + Math.sin(i * .55 + base) * .6
            const x = p[i].x - dy / l * off, y = p[i].y + dx / l * off
            if (i === 1) ctx.moveTo(x, y); else ctx.lineTo(x, y)
          }
          ctx.stroke()
        }
        // 收尾散锋
        const e = p[n - 1], b = p[Math.max(0, n - 5)]
        const ang = Math.atan2(e.y - b.y, e.x - b.x)
        ctx.strokeStyle = 'rgba(40,44,50,.35)'; ctx.lineWidth = 1.2
        for (const d of [-.32, 0, .32]) {
          ctx.beginPath(); ctx.moveTo(e.x, e.y)
          ctx.lineTo(e.x + Math.cos(ang + d) * 9, e.y + Math.sin(ang + d) * 9); ctx.stroke()
        }
      }
    } else if (id === 'swirl') {
      const n = p.length
      if (n === 1) fillRibbon(ctx, p, [4], 'rgba(46,54,62,.55)')
      else {
        for (let i = 0; i < n; i += 4) softBlob(ctx, p[i].x, p[i].y, 20, .09, '72,86,96')
        const w = p.map((_, i) => { const u = i / (n - 1); return 2 + Math.pow(Math.sin(Math.PI * u), .6) * 4.4 })
        fillRibbon(ctx, p, w, 'rgba(46,54,62,.62)')
        const e = p[n - 1], b = p[Math.max(0, n - 4)]
        const ang = Math.atan2(e.y - b.y, e.x - b.x)
        ctx.strokeStyle = 'rgba(46,54,62,.58)'; ctx.lineWidth = 2.2
        ctx.beginPath()
        for (let i = 0; i <= 30; i++) {
          const t = i / 30
          const a = ang + t * Math.PI * 2.1
          const r = 8 * (1 - t * .82)
          const x = e.x + Math.cos(a) * r
          const y = e.y + Math.sin(a) * r
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y)
        }
        ctx.stroke()
      }
    } else if (id === 'blank') {
      const n = p.length
      if (n === 1) fillRibbon(ctx, p, [3], 'rgba(40,44,50,.7)')
      else {
        const w = p.map((_, i) => 2.1 + Math.sin((i / (n - 1)) * Math.PI) * .9)
        fillRibbon(ctx, p, w, 'rgba(40,44,50,.8)')
        ctx.strokeStyle = 'rgba(40,44,50,.3)'; ctx.lineWidth = 1
        ctx.beginPath()
        p.forEach((q, i) => {
          const off = Math.sin(i * .4) * 1.2
          if (i) ctx.lineTo(q.x, q.y + off); else ctx.moveTo(q.x, q.y + off)
        })
        ctx.stroke()
      }
    } else if (id === 'ink') {
      const n = p.length
      if (n === 1) {
        softBlob(ctx, p[0].x, p[0].y, 26, .2)
        drawInkBlob(ctx, p[0].x, p[0].y, 7, .5)
      } else {
        for (let i = 0; i < n; i += 2) softBlob(ctx, p[i].x, p[i].y, 24 + prand(i) * 12, .085)
        const w = p.map((_, i) => 9 + Math.pow(Math.sin((i / (n - 1)) * Math.PI), .5) * 8)
        fillRibbon(ctx, p, w, 'rgba(32,36,42,.13)')
        for (let i = 3; i < n; i += 7) {
          softBlob(ctx, p[i].x + (prand(i) - .5) * 14, p[i].y + (prand(i + 2) - .5) * 14, 15 + prand(i + 5) * 9, .2)
        }
        // 偶尔一颗浓墨核，像墨没化开的墨疙瘩
        for (let i = 6; i < n; i += 13) {
          softBlob(ctx, p[i].x + (prand(i) - .5) * 8, p[i].y + (prand(i + 3) - .5) * 8, 5 + prand(i + 1) * 4, .32)
        }
      }
    } else if (id === 'line') {
      const n = p.length
      if (n === 1) fillRibbon(ctx, p, [3.4], 'rgba(36,40,46,.8)')
      else {
        const w = p.map((q, i) => {
          const prev = p[Math.max(0, i - 1)], next = p[Math.min(n - 1, i + 1)]
          const d = Math.hypot(next.x - prev.x, next.y - prev.y)
          const dt = Math.max(10, Math.abs((next.t || 0) - (prev.t || 0)))
          const sp = d / dt
          const u = i / (n - 1)
          const taper = Math.min(1, Math.pow(Math.sin(Math.min(1, u * 1.06 + .03) * Math.PI), .35))
          return Math.max(1.1, (5.4 - Math.min(3.8, sp * 3.4)) * taper)
        })
        fillRibbon(ctx, p, w, 'rgba(36,40,46,.86)')
        ctx.strokeStyle = 'rgba(255,252,244,.2)'; ctx.lineWidth = .8
        ctx.beginPath(); p.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.stroke()
      }
    } else if (id === 'color') {
      const cols = ['176,108,72', '72,118,128', '108,132,96']
      const c = cols[idx % cols.length]
      const n = p.length
      const base = p.map((_, i) => { const u = n > 1 ? i / (n - 1) : .5; return 14 + Math.pow(Math.sin(Math.PI * u), .6) * 9 })
      fillRibbon(ctx, p, base.map((w) => w * 1.3), `rgba(${c},.09)`)
      fillRibbon(ctx, p, base, `rgba(${c},.19)`)
      fillRibbon(ctx, p, base.map((w) => w * .62), `rgba(${c},.12)`)
    } else if (id === 'composite') {
      const n = p.length
      if (n === 1) fillRibbon(ctx, p, [6], 'rgba(32,36,42,.75)')
      else {
        const w = p.map((_, i) => {
          const u = i / (n - 1)
          if (u < .14) return 5.5 + Math.sin((u / .14) * Math.PI) * 3
          if (u < .8) return 3.2 + Math.sin(((u - .14) / .66) * Math.PI) * 1.8
          return Math.max(1, 4.8 - ((u - .8) / .2) * 3.8)
        })
        fillRibbon(ctx, p, w, 'rgba(32,36,42,.84)')
        ctx.fillStyle = 'rgba(32,36,42,.8)'
        ctx.beginPath(); ctx.ellipse(p[0].x, p[0].y, 4.4, 3.6, .5, 0, Math.PI * 2); ctx.fill()
        const e = p[n - 1]
        ctx.save(); ctx.translate(e.x + 12, e.y - 12); ctx.rotate(-.08)
        ctx.fillStyle = 'rgba(184,64,44,.82)'; ctx.fillRect(-6, -6, 12, 12)
        ctx.fillStyle = 'rgba(255,250,240,.92)'; ctx.font = 'bold 7px serif'
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('印', 0, .5)
        ctx.restore()
      }
    }
    ctx.restore()
  })
}

function sampleTrackPoints(track, n = 12) {
  const pts = track.pts || []
  if (!pts.length) return []
  const segs = []
  let total = 0
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
    segs.push(d)
    total += d
  }
  const out = []
  for (let k = 0; k <= n; k++) {
    const target = total * k / n
    let acc = 0, j = 0
    while (j < segs.length - 1 && acc + segs[j] < target) { acc += segs[j]; j++ }
    const f = segs[j] ? Math.max(0, Math.min(1, (target - acc) / segs[j])) : 0
    const a = pts[j], b = pts[j + 1] || a
    out.push({ x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f })
  }
  return out
}

/** 引导层的「笔法预览影」：先让你看见这一笔会画成什么形状（长线 / 斧劈面 / 卷云 / 留白框 / 墨晕 / 线描 / 色带 / 题字印） */
function drawGhostTarget(ctx, id, track, now) {
  if (!track || track.kind === 'dots' || !track.pts?.length) return
  const pts = track.pts.map(([x, y]) => ({ x, y }))
  const pulse = .82 + Math.sin(now / 520) * .18
  ctx.save()
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  if (id === 'longline') {
    for (const off of [-9, -3, 3, 9]) {
      ctx.strokeStyle = `rgba(54,62,68,${.09 + .04 * pulse})`
      ctx.lineWidth = 3.2
      ctx.beginPath()
      pts.forEach((q, i) => {
        const x = q.x + Math.sin(i * 1.3 + off) * 1.5
        const y = q.y + off
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y)
      })
      ctx.stroke()
    }
  } else if (id === 'chop') {
    const sp = sampleTrackPoints(track, 10)
    const w = sp.map((_, i) => 26 - (i / 10) * 15)
    fillRibbon(ctx, sp, w, `rgba(54,60,66,${.10 + .04 * pulse})`)
    const e = sp[sp.length - 1], b = sp[sp.length - 3]
    const ang = Math.atan2(e.y - b.y, e.x - b.x)
    ctx.strokeStyle = `rgba(140,75,62,${.35 + .15 * pulse})`
    ctx.lineWidth = 2
    for (const d of [-.42, 0, .42]) {
      ctx.beginPath(); ctx.moveTo(e.x, e.y)
      ctx.lineTo(e.x + Math.cos(ang + d) * 22, e.y + Math.sin(ang + d) * 22); ctx.stroke()
    }
    ctx.strokeStyle = 'rgba(54,60,66,.16)'; ctx.lineWidth = 1.2
    for (let i = 1; i < sp.length - 1; i += 2) {
      const q = sp[i]
      ctx.beginPath(); ctx.moveTo(q.x - 14, q.y + 16); ctx.lineTo(q.x + 10, q.y - 14); ctx.stroke()
    }
  } else if (id === 'swirl') {
    const sp = sampleTrackPoints(track, 26)
    for (let i = 0; i < sp.length; i += 3) softBlob(ctx, sp[i].x, sp[i].y, 24, .07 * pulse, '72,86,96')
    const w = sp.map((_, i) => 4 + Math.sin((i / 26) * Math.PI) * 3)
    fillRibbon(ctx, sp, w, `rgba(72,86,96,${.13 + .04 * pulse})`)
    ctx.strokeStyle = `rgba(140,75,62,${.3 + .15 * pulse})`; ctx.lineWidth = 1.4
    for (const k of [0.18, 0.45, 0.72]) {
      const q = sp[Math.floor(k * 26)]
      ctx.beginPath(); ctx.arc(q.x, q.y, 12, .4, Math.PI * 1.7); ctx.stroke()
    }
  } else if (id === 'blank') {
    ctx.strokeStyle = `rgba(44,48,54,${.2 + .08 * pulse})`; ctx.lineWidth = 3
    ctx.beginPath()
    pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)))
    ctx.stroke()
    // 留白区虚线框：提醒这里一笔都不用画
    ctx.strokeStyle = `rgba(140,120,100,${.26 + .1 * pulse})`; ctx.lineWidth = 1.2
    ctx.setLineDash([5, 5])
    ctx.beginPath(); ctx.roundRect(282, 108, 154, 122, 10); ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle = `rgba(140,120,100,${.5 + .15 * pulse})`
    ctx.font = 'bold 12px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText('留白区 · 不用画', 359, 168)
    ctx.strokeStyle = `rgba(140,120,100,${.28 + .1 * pulse})`; ctx.lineWidth = 1.2
    for (let i = 0; i < 3; i++) {
      ctx.beginPath()
      ctx.moveTo(314, 190 + i * 10)
      ctx.quadraticCurveTo(340, 184 + i * 10, 366, 190 + i * 10)
      ctx.quadraticCurveTo(392, 196 + i * 10, 408, 190 + i * 10)
      ctx.stroke()
    }
  } else if (id === 'ink') {
    const sp = sampleTrackPoints(track, 20)
    for (let i = 0; i < sp.length; i += 2) softBlob(ctx, sp[i].x, sp[i].y, 30 + (i % 3) * 4, .085 * pulse, '44,50,58')
    const w = sp.map((_, i) => 14 + Math.sin((i / 20) * Math.PI) * 8)
    fillRibbon(ctx, sp, w, `rgba(44,50,58,${.10 + .04 * pulse})`)
    for (let i = 2; i < sp.length; i += 5) {
      const q = sp[i]
      ctx.fillStyle = `rgba(44,50,58,${.22 + .1 * pulse})`
      ctx.beginPath(); ctx.ellipse(q.x + 6, q.y - 12 - (i % 2) * 4, 2.2, 3, 0, 0, Math.PI * 2); ctx.fill()
    }
  } else if (id === 'line') {
    const sp = sampleTrackPoints(track, 24)
    const w = sp.map((_, i) => 2.2 + Math.abs(Math.sin((i / 24) * Math.PI * 2.5)) * 4.4)
    fillRibbon(ctx, sp, w, `rgba(44,48,54,${.14 + .04 * pulse})`)
    for (const k of [0.16, 0.52, 0.82]) {
      const q = sp[Math.floor(k * 24)]
      ctx.strokeStyle = `rgba(140,75,62,${.32 + .16 * pulse})`; ctx.lineWidth = 1.2
      ctx.setLineDash([3, 3])
      ctx.beginPath(); ctx.arc(q.x, q.y, 7, 0, Math.PI * 2); ctx.stroke()
      ctx.setLineDash([])
    }
  } else if (id === 'color') {
    const sp = sampleTrackPoints(track, 18)
    const w = sp.map((_, i) => 18 + Math.sin((i / 18) * Math.PI) * 10)
    fillRibbon(ctx, sp, w.map((x) => x * 1.25), 'rgba(108,132,96,.09)')
    fillRibbon(ctx, sp, w, 'rgba(72,118,128,.10)')
    fillRibbon(ctx, sp, w.map((x) => x * .7), 'rgba(176,108,72,.08)')
    const cols = ['176,108,72', '72,118,128', '108,132,96']
    cols.forEach((c, i) => {
      ctx.fillStyle = `rgba(${c},.75)`
      ctx.beginPath(); ctx.arc(sp[0].x + 8 + i * 14, sp[0].y - 32, 5, 0, Math.PI * 2); ctx.fill()
    })
  } else if (id === 'composite') {
    const sp = sampleTrackPoints(track, 16)
    const w = sp.map((_, i) => {
      const u = i / 16
      if (u < .15) return 6 + Math.sin((u / .15) * Math.PI) * 3
      if (u < .8) return 3.4 + Math.sin(((u - .15) / .65) * Math.PI) * 2
      return 4.5 - ((u - .8) / .2) * 3.5
    })
    fillRibbon(ctx, sp, w, `rgba(44,48,54,${.14 + .05 * pulse})`)
    const e = sp[sp.length - 1]
    ctx.save(); ctx.translate(e.x + 10, e.y - 10); ctx.rotate(-.08)
    ctx.fillStyle = `rgba(184,64,44,${.3 + .2 * pulse})`; ctx.fillRect(-5, -5, 10, 10)
    ctx.restore()
  }
  // 方法小标签
  const label = PRACTICE_WORDS[id] || ''
  if (label) {
    const p0 = pts[0]
    ctx.font = 'bold 10px sans-serif'
    const tw = ctx.measureText(label).width + 16
    const lx = Math.max(8, Math.min(480 - tw - 8, p0.x - 6))
    const ly = Math.max(8, p0.y - 42)
    ctx.fillStyle = 'rgba(255,253,248,.88)'
    ctx.strokeStyle = `rgba(140,75,62,${.25 + .15 * pulse})`; ctx.lineWidth = 1
    ctx.beginPath(); ctx.roundRect(lx, ly, tw, 18, 9); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#8c4b3e'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText(label, lx + tw / 2, ly + 9)
  }
  ctx.restore()
}

/** 画布上的运笔引导：按笔法显示不同的目标影 + 流动虚线；点苔则是三个要亲手点亮的亮圈 */
function drawGuideTrack(ctx, now) {
  if (!guideOn.value) return
  const id = props.profile?.id || 'longline'
  const track = guideTrack.value
  const fade = guideActive.value ? 0.3 : 1
  ctx.save()
  ctx.globalAlpha = fade
  drawGhostTarget(ctx, id, track, now)
  if (track.kind === 'dots') {
    track.dots.forEach(([x, y], i) => {
      const lit = !!dotLit.value[i]
      const beat = (Math.sin(now / 430 + i * 1.15) + 1) / 2
      if (lit) {
        drawInkBlob(ctx, x, y, 8.8, .9)
        ctx.strokeStyle = 'rgba(184,64,44,.9)'; ctx.lineWidth = 1.8
        ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.stroke()
        // 小勾角标：这一点已点亮
        ctx.fillStyle = '#b8402c'
        ctx.beginPath(); ctx.arc(x + 13, y - 11, 6, 0, Math.PI * 2); ctx.fill()
        ctx.fillStyle = '#fff'; ctx.font = 'bold 8px sans-serif'
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✓', x + 13, y - 10.5)
        const age = now - dotTimes[i]
        if (age >= 0 && age < 520) {
          const sp = age / 520
          ctx.strokeStyle = `rgba(184,64,44,${(1 - sp) * .7})`; ctx.lineWidth = 2.2
          ctx.beginPath(); ctx.arc(x, y, 14 + sp * 22, 0, Math.PI * 2); ctx.stroke()
        }
        return
      }
      const rr = 13 + beat * 5
      ctx.strokeStyle = 'rgba(184,64,44,.62)'; ctx.lineWidth = 1.8
      ctx.setLineDash([4, 4]); ctx.lineDashOffset = -now / 42
      ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.stroke()
      ctx.setLineDash([])
      ctx.fillStyle = `rgba(184,64,44,${.14 + beat * .16})`
      ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = `rgba(60,64,70,${.2 + beat * .12})`
      ctx.beginPath(); ctx.ellipse(x, y, 4.4, 3.6, -.3, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#fff'; ctx.font = 'bold 9px sans-serif'
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillText(String(i + 1), x, y + .5)
    })
  } else {
    const pts = track.pts
    ctx.strokeStyle = 'rgba(184,64,44,.56)'; ctx.lineWidth = 2.6
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'
    ctx.setLineDash([2, 10]); ctx.lineDashOffset = -now / 26
    ctx.beginPath()
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    ctx.stroke()
    ctx.setLineDash([])
    // 起笔红圈，轻轻呼吸
    const pulse = 1 + Math.sin(now / 320) * .16
    ctx.fillStyle = 'rgba(184,64,44,.16)'
    ctx.beginPath(); ctx.arc(pts[0][0], pts[0][1], 13 * pulse, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = 'rgba(184,64,44,.88)'; ctx.lineWidth = 2
    ctx.beginPath(); ctx.arc(pts[0][0], pts[0][1], 13 * pulse, 0, Math.PI * 2); ctx.stroke()
    ctx.fillStyle = '#8c4b3e'; ctx.font = 'bold 10px sans-serif'
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText('起', pts[0][0], pts[0][1] + .5)
    // 顺路游动的小笔尖，告诉用户从哪走、往哪走
    const [px, py] = pointOnTrack(track, (now / 2400) % 1)
    ctx.fillStyle = 'rgba(184,64,44,.22)'
    ctx.beginPath(); ctx.arc(px, py, 13, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#b8402c'
    ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = 'rgba(255,253,248,.92)'
    ctx.beginPath(); ctx.arc(px - 1.5, py - 1.5, 1.7, 0, Math.PI * 2); ctx.fill()
  }
  ctx.restore()
}

/** 用户抬起笔后，在笔尾「啪」地盖一枚小印：妙 / 好 / 再试，并带一点朱红墨点飞溅 */
function drawRewards(ctx, now) {
  if (!rewards.length) return
  for (let i = rewards.length - 1; i >= 0; i--) {
    const r = rewards[i]
    const age = (now - r.t0) / 1000
    if (age > 2.8) { rewards.splice(i, 1); continue }
    const enter = Math.min(1, age / .3)
    const scale = enter < .7 ? 1.7 - (enter / .7) * .7 : 1 - (age > 2.0 ? ((age - 2.0) / .8) * .25 : 0)
    const alpha = age > 2.0 ? Math.max(0, 1 - (age - 2.0) / .8) : 1
    const x = clamp(r.x, 48, 430)
    const y = clamp(r.y - 30 - (age > 1.6 ? (age - 1.6) * 16 : 0), 34, 286)
    if (age < .7) {
      const sp = age / .7
      ctx.save(); ctx.globalAlpha = (1 - sp) * .8; ctx.fillStyle = '#b8402c'
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI * 2 * k) / 6 + .4
        const d = 13 + sp * 30
        ctx.beginPath()
        ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 2.6 * (1 - sp * .6), 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    }
    ctx.save()
    ctx.translate(x, y); ctx.rotate(-0.1); ctx.scale(scale, scale); ctx.globalAlpha = alpha
    ctx.fillStyle = r.tier === 'good' ? '#b8402c' : r.tier === 'ok' ? '#8c4b3e' : '#7c7063'
    ctx.beginPath(); ctx.roundRect(-16, -16, 32, 32, 4); ctx.fill()
    ctx.strokeStyle = 'rgba(255,253,248,.82)'; ctx.lineWidth = 1.3
    ctx.strokeRect(-11.5, -11.5, 23, 23)
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    if (r.label.length >= 2) { ctx.font = 'bold 10px serif'; ctx.fillText(r.label, 0, 1) }
    else { ctx.font = 'bold 17px serif'; ctx.fillText(r.label, 0, 1) }
    ctx.restore()
  }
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
  drawStageBar(ctx, loopT, narrating.value ? lineIndex.value : null)
  drawFocusOverlay(ctx, props.profile?.id, props.focus, loopT)
  drawGuideTrack(ctx, now)
  paintUserStrokes(ctx)
  drawRewards(ctx, now)
  if (playing.value || guideOn.value || rewards.length) raf = requestAnimationFrame(render)
}

function kickRender() {
  if (raf) cancelAnimationFrame(raf)
  raf = requestAnimationFrame(render)
}
function restart() {
  if (raf) cancelAnimationFrame(raf)
  strokes = buildStrokes()
  startTime = performance.now(); pausedAt = 0
  playing.value = true
  raf = requestAnimationFrame(render)
}
function togglePlay() {
  if (playing.value) {
    pausedAt = performance.now() - startTime
    playing.value = false
    if (raf) cancelAnimationFrame(raf)
    if (guideOn.value || rewards.length) kickRender()
  } else {
    startTime = performance.now() - pausedAt
    playing.value = true
    kickRender()
  }
}
function clearUser() {
  resetCoach()
  userStrokes = []; tried.value = 0; rewards.length = 0
}
function posOf(e) {
  const r = canvas.value.getBoundingClientRect()
  return { x: (e.clientX - r.left) / r.width * 480, y: (e.clientY - r.top) / r.height * 320 }
}
function onDown(e) {
  const p = posOf(e)
  // 点画布底部的五讲进度条也能直接跳讲
  if (p.y >= 282 && p.x >= 198 && p.x <= 468) {
    const idx = Math.floor((p.x - 198) / 54)
    jumpToStage(Math.max(0, Math.min(STAGE_NAMES.length - 1, idx)))
    return
  }
  // 点苔三个圈全亮后再落笔：重开一轮
  if (guideTrack.value.kind === 'dots' && dotLit.value.every(Boolean)) {
    resetDots()
    guideOn.value = true
  }
  canvas.value?.setPointerCapture?.(e.pointerId)
  drawing = true
  curUser = [{ ...p, t: performance.now() }]
  userStrokes.push(curUser)
  if (guideOn.value) guideActive.value = true
  cleared.value = false
  // 用户一落笔，小墨童先噤声，把画布让给这只手
  if (narrating.value) {
    narrToken += 1
    clearGuard()
    narrating.value = false
    safeCancelSpeech()
    practice.value = true
    guideOn.value = true
    coachStage.value = '试笔中'
    coachLine.value = guideTrack.value.tip
  }
  if (coachSpeaking.value) {
    coachSpeaking.value = false
    if (coachTimer) { clearTimeout(coachTimer); coachTimer = null }
    safeCancelSpeech()
  }
}
function onMove(e) {
  if (drawing && curUser) curUser.push({ ...posOf(e), t: performance.now() })
}
function onUp() {
  if (!drawing) return
  drawing = false
  guideActive.value = false
  const stroke = curUser
  curUser = null
  if (!stroke || !stroke.length) return
  if (guideTrack.value.kind === 'dots') {
    finishDotTap(stroke)
    return
  }
  if (stroke.length < 2) return
  const pts = stroke.map(({ x, y, t }) => ({ x, y, t }))
  const dur = (stroke[stroke.length - 1].t || 0) - (stroke[0].t || 0)
  tried.value += 1
  emit('try-stroke', tried.value)
  // 小墨童当场点评：妙 / 好 / 再试，并在笔尾盖一枚小印
  const res = evaluateStroke(props.profile?.id, pts, dur, tried.value - 1)
  const end = pts[pts.length - 1]
  rewards.push({ x: end.x, y: end.y, label: res.mark, tier: res.tier, t0: performance.now() })
  if (rewards.length > 4) rewards.shift()
  practice.value = true
  cleared.value = res.tier === 'good'
  coachStage.value = res.tier === 'good' ? '试笔有成' : '试笔点评'
  coachLine.value = res.line
  guideOn.value = res.tier !== 'good'
  speakCoach(res.line)
  if (!playing.value) kickRender()
}
/** 点苔：每一颗都要点进亮圈，三颗全亮才算画到位；拖成线或点偏都会给出专属提示 */
function finishDotTap(stroke) {
  const len = strokeLen(stroke)
  const start = stroke[0], end = stroke[stroke.length - 1]
  const now = performance.now()
  tried.value += 1
  emit('try-stroke', tried.value)
  const showRes = (tier, mark, line, x, y) => {
    rewards.push({ x, y, label: mark, tier, t0: now })
    if (rewards.length > 4) rewards.shift()
    practice.value = true
    cleared.value = tier === 'good'
    coachStage.value = tier === 'good' ? '试笔有成' : '试笔点评'
    coachLine.value = line
    speakCoach(line)
    if (!playing.value) kickRender()
  }
  if (len >= 42) {
    guideOn.value = true
    showRes('retry', '再试', '哈哈，你把墨点拖成线啦～点苔要轻轻点一下就好，盯住那三个亮圈！', end.x, end.y)
    return
  }
  const dots = guideTrack.value.dots || []
  let hit = -1, best = 999
  dots.forEach(([x, y], i) => {
    if (dotLit.value[i]) return
    const d = Math.hypot(start.x - x, start.y - y)
    if (d < best) { best = d; hit = i }
  })
  if (hit >= 0 && best <= 44) {
    dotLit.value[hit] = true
    dotTimes[hit] = now
    const litCount = dotLit.value.filter(Boolean).length
    const all = dots.length > 0 && litCount >= dots.length
    if (all) {
      guideOn.value = false
      const line = tried.value % 2
        ? '咚！三个墨点全被你点亮啦——聚散有致，整座山一下提神了，试笔有成！'
        : '啪、啪、啪！聚散苔点全亮，这一手真精神，徽章到手～'
      showRes('good', '妙', line, start.x, start.y)
    } else {
      guideOn.value = true
      const line = litCount === 1
        ? '咚！第一个点亮啦～还有两个亮圈等着你点！'
        : '咚！第二个点亮啦～还有一个亮圈等着你点！'
      showRes('ok', '咚', line, start.x, start.y)
    }
    return
  }
  guideOn.value = true
  let nearLit = false
  dots.forEach(([x, y], i) => { if (dotLit.value[i] && Math.hypot(start.x - x, start.y - y) <= 36) nearLit = true })
  if (nearLit) {
    showRes('retry', '再试', '这一点已经亮过啦～去点还没亮的那几个圈，一个个来！', start.x, start.y)
  } else if (best <= 70) {
    showRes('retry', '再试', '就偏了一点点～瞄准朱红亮圈中心，轻轻点下去！', start.x, start.y)
  } else {
    showRes('retry', '再试', '哎哟，点到圈外啦～轻轻点进朱红亮圈里，啪一下就行！', start.x, start.y)
  }
}
function replayDemo() {
  resetCoach()
  rewards.length = 0
  restart()
}
function setupCanvas() {
  const c = canvas.value
  if (!c) return
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  c.width = 480 * dpr; c.height = 320 * dpr
  c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0)
}
defineExpose({ restart, startNarration })
onMounted(() => { setupCanvas(); restart() })
onBeforeUnmount(() => {
  resetCoach()
  if (typeTimer) { clearInterval(typeTimer); typeTimer = null }
  if (raf) cancelAnimationFrame(raf)
})
watch(() => [props.profile?.id, props.density, props.dots, props.whitespace, props.focus, props.name], () => {
  resetCoach()
  rewards.length = 0
  tried.value = 0
  cleared.value = false
  userStrokes = []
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
          {{ narrating ? '⏹ 停止讲解' : practice ? '🔁 再听一遍' : speechSupported ? '🎧 听小墨童讲笔法' : '📖 看笔法讲解' }}
        </button>
        <button type="button" @click="togglePlay">{{ playing ? '⏸ 暂停' : '▶ 继续' }}</button>
        <button type="button" @click="replayDemo">↻ 重看演示</button>
        <button v-if="tried" type="button" @click="clearUser">清空试笔</button>
      </div>
    </div>

    <!-- 笔法五讲进度条：第1讲讲来历，第2~5讲学四步，讲完进亲手试笔 -->
    <div class="quest-bar" :class="{ live: narrating, trial: practice, cleared }">
      <template v-if="narrating">
        <span class="qb-step">第 {{ lineIndex + 1 }} / {{ STAGE_NAMES.length }} 讲</span>
        <span class="qb-title">{{ quest.titles[lineIndex] }}</span>
        <span class="qb-pips" role="group" aria-label="跳到指定讲次">
          <button v-for="(s, i) in STAGE_NAMES" :key="s" type="button" class="qb-pip"
            :class="{ done: i < lineIndex, on: i === lineIndex }"
            :title="`跳到第 ${i + 1} 讲：${STAGE_NAMES[i]}`"
            @click="jumpToStage(i)">{{ i < lineIndex ? '✓' : i + 1 }}</button>
        </span>
        <span class="qb-xp">+{{ (lineIndex + 1) * 20 }} 经验</span>
      </template>
      <template v-else-if="practice">
        <span class="qb-step boss">{{ cleared ? '试笔有成' : '亲手试笔' }}</span>
        <span class="qb-title">{{ cleared ? `徽章到手：${quest.reward.badge}` : guideTrack.tip }}</span>
        <span class="qb-pips" role="group" aria-label="回到某一讲再听">
          <button v-for="(s, i) in STAGE_NAMES" :key="s" type="button" class="qb-pip done"
            :title="`回到第 ${i + 1} 讲：${STAGE_NAMES[i]}`"
            @click="jumpToStage(i)">✓</button>
          <i class="qb-pip boss-pip" :class="{ on: !cleared }">{{ cleared ? '★' : '试笔' }}</i>
        </span>
        <span v-if="cleared" class="qb-xp reward">🎉 {{ quest.reward.work }}</span>
      </template>
      <template v-else>
        <span class="qb-step">笔法五讲</span>
        <span class="qb-title">{{ STAGE_NAMES.length }} 讲：来历 → 起笔 · 行笔 · 收锋 · 落印 → 亲手试笔</span>
        <span class="qb-pips" role="group" aria-label="从某一讲开始听">
          <button v-for="(s, i) in STAGE_NAMES" :key="s" type="button" class="qb-pip"
            :title="`直接从第 ${i + 1} 讲开始：${STAGE_NAMES[i]}`"
            @click="jumpToStage(i)">{{ i + 1 }}</button>
        </span>
        <span class="qb-tip">点数字可跳讲</span>
      </template>
    </div>

    <div class="canvas-wrap">
      <canvas ref="canvas" class="show-canvas"
        @pointerdown="onDown" @pointermove="onMove" @pointerup="onUp" @pointercancel="onUp" />
      <!-- 小墨童：点「听小墨童讲笔法」后才开口，讲完自动进入亲手试笔；未开始时只安静站着 -->
      <InkScholarGuide :line="displayLine" :stage-label="stageLabel"
        :speaking="guideTalking" :show-speech="narrating || practice" @toggle="toggleNarration" />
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

/* 笔法五讲进度条 */
.quest-bar {
  display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
  min-height: 38px; padding: 7px 14px;
  border-bottom: 1px solid #ece4d7;
  background: linear-gradient(90deg, #fbf5ea, #f8efe1 60%, #fbf5ea);
  font-size: 12px; color: #5c4e42;
}
.quest-bar.live { background: linear-gradient(90deg, #fbf3e7, #f7ecd9 55%, #fbf3e7); }
.quest-bar.cleared { background: linear-gradient(90deg, #f9e9dc, #f5e0cf 55%, #f9e9dc); }
.qb-step {
  flex: none; padding: 2px 9px; border-radius: 999px; font-size: 11px; letter-spacing: .5px;
  color: #fff; background: #8c4b3e; box-shadow: 0 1px 0 rgba(140, 75, 62, .25);
}
.qb-step.boss { background: #b8402c; }
.qb-title {
  flex: 1 1 150px; min-width: 0; font-family: var(--font-serif); font-size: 13px; color: #4a3f36;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.qb-pips { display: inline-flex; align-items: center; gap: 4px; flex: none; }
.qb-pip {
  display: inline-grid; place-items: center; min-width: 19px; height: 19px; padding: 0 4px;
  border-radius: 999px; font-style: normal; font-family: inherit; font-size: 10px; line-height: 1;
  color: #9a8b7c; background: #f3ebde; border: 1px solid #e2d7c5;
  transition: all .25s;
}
button.qb-pip { cursor: pointer; }
button.qb-pip:hover { color: #8c4b3e; border-color: #b8402c; transform: translateY(-1px); }
button.qb-pip.on:hover { color: #fff; }
button.qb-pip:focus-visible { outline: 2px solid rgba(184, 64, 44, .45); outline-offset: 1px; }
.qb-tip { flex: none; font-size: 10px; color: #a08f7d; }
.qb-pip.done { color: #8c4b3e; background: #f3e3d6; border-color: rgba(140, 75, 62, .35); }
.qb-pip.on {
  color: #fff; background: #b8402c; border-color: #b8402c; transform: scale(1.14);
  animation: pipPulse 1s ease-in-out infinite;
}
.qb-pip.boss-pip { min-width: 30px; padding: 0 6px; font-weight: 700; letter-spacing: .5px; }
.qb-xp { flex: none; font-size: 11px; font-weight: 600; color: #8c4b3e; font-variant-numeric: tabular-nums; }
.qb-xp.reward {
  color: #fff; background: #b8402c; padding: 2px 9px; border-radius: 999px;
  animation: rewardPop .4s cubic-bezier(.2, 1.5, .4, 1) both;
}
@keyframes pipPulse {
  0%, 100% { box-shadow: 0 0 0 2px rgba(184, 64, 44, .14); }
  50% { box-shadow: 0 0 0 5px rgba(184, 64, 44, .22); }
}
@keyframes rewardPop { from { opacity: 0; transform: scale(.7); } to { opacity: 1; transform: scale(1); } }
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
@media (max-width: 600px) {
  .qb-xp, .qb-tip { display: none; }
  .quest-bar { gap: 6px; padding: 7px 10px; }
}
@media (prefers-reduced-motion: reduce) {
  .qb-pip.on, .qb-xp.reward { animation: none !important; }
}
</style>

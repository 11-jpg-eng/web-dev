<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { QUEST_ACTS, buildBrushQuest, brushNameById, ACT_CHEERS } from '@/data/brushQuest'
import { evaluateStroke, pointOnTrack, trackLength } from '@/data/brushCoach'
import BrushMiniDemo from '@/components/BrushMiniDemo.vue'
import { sfx, isSfxMuted, setSfxMuted } from '@/utils/sfx'

/**
 * 闯关第二段 · 「笔法四幕 · 墨趣版」
 * ------------------------------------------------------------------
 * 完全取材于「笔墨图式交互赏析」的九种笔法，四种小玩法串成一局：
 *   ① 溯源：启封三枚故事封签，再翻四张灵感卡（选对 +20 墨韵）
 *   ② 辨法：火眼金睛（四幅动态小画挑出本关笔法）+ 特点连连看（三对配对）
 *   ③ 试笔：宣纸画布亲手落一笔，按笔法专属标准盖「妙 / 好 / 再试」，可重画冲妙
 *   ④ 入画：选对那一笔补进画面，再盖章落款，领取笔法印
 * 全程有墨韵值进度条与连击提示；判分数据交给关卡页进入现有成绩体系。
 */
const props = defineProps({
  lesson: { type: Object, default: null },
  stageNo: { type: Number, default: 0 }
})
const emit = defineEmits(['complete', 'progress'])

const quest = computed(() => buildBrushQuest(props.lesson))

/* ---------- 关卡入场幕布：进关时亮一下「第 N 关 · 名作」 ---------- */
const intro = ref(null)
let introTimer = null
function playIntro() {
  const title = props.lesson?.title || ''
  if (!title) return
  intro.value = {
    key: Date.now(),
    no: props.stageNo || 0,
    title,
    brush: quest.value.name
  }
  if (introTimer) clearTimeout(introTimer)
  introTimer = setTimeout(() => { intro.value = null }, 1550)
}

/* ---------- 游戏音效开关 ---------- */
const sfxMuted = ref(isSfxMuted())
function toggleSfx() {
  sfxMuted.value = !sfxMuted.value
  setSfxMuted(sfxMuted.value)
  if (!sfxMuted.value) sfx.tap()
}

/* ---------- 成就徽章：达成即弹出，多条自动排队 ---------- */
const ACHIEVEMENTS = {
  story: { icon: '📜', title: '读尽来历', desc: '把三枚封签各点一遍，重温三段来历' },
  insight: { icon: '💡', title: '灵感如泉', desc: '第一幕灵感卡一次就选对' },
  sharp: { icon: '👁️', title: '火眼金睛', desc: '第一幅小画就认出本关笔法' },
  combo: { icon: '⚡', title: '一气呵成', desc: '三对特点全部一次配对成功' },
  master: { icon: '🖌️', title: '妙笔生花', desc: '亲手试笔拿到「妙」' },
  full: { icon: '🌟', title: '墨韵圆满', desc: '四幕走完，墨韵值攒满 100' },
  seal: { icon: '🔖', title: '朱印落定', desc: '为这幅小画盖章落款' }
}
const unlockedAchv = ref([])
const achvToast = ref(null)
const achvQueue = []
let achvTimer = null
function pumpAchv() {
  if (achvToast.value) return
  const next = achvQueue.shift()
  if (!next) return
  achvToast.value = next
  sfx.achv()
  achvTimer = setTimeout(() => {
    achvToast.value = null
    achvTimer = setTimeout(pumpAchv, 200)
  }, 2300)
}
function unlockAchv(id) {
  const def = ACHIEVEMENTS[id]
  if (!def || unlockedAchv.value.includes(id)) return
  unlockedAchv.value = [...unlockedAchv.value, id]
  achvQueue.push({ ...def, id, k: Date.now() })
  pumpAchv()
}

/* ---------- 四幕总状态 ---------- */
const act = ref('origin')

/* ---------- 切幕过场：闪一下「第 N 幕」 ---------- */
const actBanner = ref(null)
let actBannerTimer = null
watch(act, (key) => {
  const i = QUEST_ACTS.findIndex((a) => a.key === key)
  if (i < 0) return
  actBanner.value = { key, no: i + 1, name: QUEST_ACTS[i].name, hint: QUEST_ACTS[i].hint, stamp: Date.now() }
  if (actBannerTimer) clearTimeout(actBannerTimer)
  actBannerTimer = setTimeout(() => { actBanner.value = null }, 1150)
})

/* ---------- 墨韵值 & 连击 ---------- */
const combo = ref(0)
const comboKick = ref(0)
const cheerText = ref('')
let cheerTimer = null
function cheer(text) {
  cheerText.value = text
  if (cheerTimer) clearTimeout(cheerTimer)
  cheerTimer = setTimeout(() => { cheerText.value = '' }, 1900)
}
function bumpCombo() {
  combo.value += 1
  comboKick.value += 1
}
function breakCombo() {
  combo.value = 0
}

/* ---------- 第一幕 · 溯源：三段来历直接摊开，封签可反复点读 ---------- */
const STORY_HINTS = ['画家看见了什么？', '这一笔怎么来的？', '画出来什么味道？']
const originPicked = ref(-1)
const storyTouched = ref([]) // 点过哪几枚封签（三枚都点过解锁「读尽来历」）
const storyPulse = ref(-1) // 正在高亮的段落
let storyPulseTimer = null
const originCorrect = computed(() => originPicked.value >= 0 && originPicked.value === quest.value.origin.answer)

/** 点封签：高亮对应那段来历，可反复点、每次都能重看 */
function flipStory(i) {
  sfx.flip()
  storyPulse.value = -1
  if (storyPulseTimer) clearTimeout(storyPulseTimer)
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      storyPulse.value = i
      storyPulseTimer = setTimeout(() => { storyPulse.value = -1 }, 1800)
      const el = document.querySelector(`.story-scroll .story-seg[data-i="${i}"]`)
      el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    })
  })
  if (!storyTouched.value.includes(i)) {
    const next = [...storyTouched.value, i]
    storyTouched.value = next
    if (next.length >= 3) unlockAchv('story')
  }
}
function pickOrigin(i) {
  if (originPicked.value >= 0) return
  originPicked.value = i
  if (i === quest.value.origin.answer) {
    bumpCombo()
    cheer(ACT_CHEERS.origin)
    unlockAchv('insight')
    sfx.correct()
    if (combo.value >= 2) sfx.combo(combo.value)
  } else {
    breakCombo()
    sfx.wrong()
  }
}

/* ---------- 第二幕 · 辨法：火眼金睛 + 连连看 ---------- */
const SENSE_TOTAL = 4
const senseStage = ref('spy') // 'spy' | 'match'

// 火眼金睛
const spyWrong = ref([])
const spyFound = ref(false)
const spyFirst = ref(null) // 第一次点是否就选中了本关笔法
const spyShake = ref(-1)
let spyTimer = null
const spyAnswerIdx = computed(() => quest.value.spy.order.indexOf(quest.value.id))

function pickSpy(i) {
  if (spyFound.value || spyWrong.value.includes(i)) return
  if (spyFirst.value === null) spyFirst.value = i === spyAnswerIdx.value
  if (i === spyAnswerIdx.value) {
    spyFound.value = true
    sfx.correct()
    if (spyFirst.value) {
      bumpCombo()
      cheer(ACT_CHEERS.spy)
      unlockAchv('sharp')
      if (combo.value >= 2) sfx.combo(combo.value)
    } else {
      breakCombo()
    }
  } else {
    spyFirst.value = false
    spyWrong.value = [...spyWrong.value, i]
    spyShake.value = i
    breakCombo()
    sfx.wrong()
    if (spyTimer) clearTimeout(spyTimer)
    spyTimer = setTimeout(() => { spyShake.value = -1 }, 430)
  }
}

// 连连看
const matchSel = ref(-1)
const matchDone = ref([false, false, false])
const matchScored = ref([true, true, true])
const matchShake = ref(-1)
let matchTimer = null
const matchRightOrder = computed(() => quest.value.matchOrder)
const matchDoneCount = computed(() => matchDone.value.filter(Boolean).length)
const matchScoredCount = computed(() => matchDone.value.filter((d, i) => d && matchScored.value[i]).length)
const matchAllDone = computed(() => matchDone.value.every(Boolean))
const matchMsg = ref('')
const matchMsgBad = ref(false)

function pickLeft(i) {
  if (matchDone.value[i]) return
  matchSel.value = i
  matchMsgBad.value = false
  matchMsg.value = `已选「${quest.value.traits[i].title}」，去右边找它的大白话～`
}
function pickRight(j) {
  const li = matchRightOrder.value[j]
  if (matchDone.value[li]) return
  if (matchSel.value < 0) {
    matchMsgBad.value = true
    matchMsg.value = '先点左边的一张特点卡，再点右边的大白话哦。'
    return
  }
  if (matchSel.value === li) {
    const next = [...matchDone.value]
    next[li] = true
    matchDone.value = next
    const firstTry = matchScored.value[li]
    if (firstTry) {
      bumpCombo()
      matchMsgBad.value = false
      matchMsg.value = `配对成功：「${quest.value.traits[li].title}」——${quest.value.traits[li].note}`
      sfx.correct()
      if (combo.value >= 2) sfx.combo(combo.value)
    } else {
      breakCombo()
      matchMsgBad.value = false
      matchMsg.value = `这次对上了：「${quest.value.traits[li].title}」——${quest.value.traits[li].note}（这一对第一次配错，不计分）`
      sfx.correct()
    }
    matchSel.value = -1
    if (next.every(Boolean)) {
      cheer(ACT_CHEERS.match)
      if (matchScored.value.every(Boolean)) unlockAchv('combo')
    }
  } else {
    const sel = matchSel.value
    matchScored.value = matchScored.value.map((v, idx) => (idx === sel ? false : v))
    matchShake.value = j
    breakCombo()
    matchMsgBad.value = true
    matchMsg.value = '这两个对不上，再想想～'
    matchSel.value = -1
    sfx.wrong()
    if (matchTimer) clearTimeout(matchTimer)
    matchTimer = setTimeout(() => { matchShake.value = -1 }, 430)
  }
}

/* ---------- 连连看连线：配成一对就牵一条金线 ---------- */
const matchBoardEl = ref(null)
const matchLines = ref([])
const matchBox = ref({ w: 0, h: 0 })
let matchRO = null

function layoutMatchLines() {
  const board = matchBoardEl.value
  if (!board) { matchLines.value = []; return }
  const box = board.getBoundingClientRect()
  if (!box.width) return
  const leftEls = board.querySelectorAll('.left-item')
  const rightEls = board.querySelectorAll('.right-item')
  const lines = []
  matchDone.value.forEach((done, li) => {
    if (!done) return
    const j = matchRightOrder.value.indexOf(li)
    const le = leftEls[li]
    const re = rightEls[j]
    if (!le || !re) return
    const a = le.getBoundingClientRect()
    const b = re.getBoundingClientRect()
    const x1 = a.right - box.left
    const y1 = a.top + a.height / 2 - box.top
    const x2 = b.left - box.left
    const y2 = b.top + b.height / 2 - box.top
    const dx = Math.max(26, Math.abs(x2 - x1) * 0.5)
    lines.push({
      key: li,
      d: `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${(x1 + dx).toFixed(1)} ${y1.toFixed(1)}, ${(x2 - dx).toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`
    })
  })
  matchBox.value = { w: Math.round(box.width), h: Math.round(box.height) }
  matchLines.value = lines
}

function dropMatchObserver() {
  if (matchRO) { matchRO.disconnect(); matchRO = null }
}
function syncMatchLines() {
  nextTick(() => {
    layoutMatchLines()
    if (matchBoardEl.value && !matchRO && typeof ResizeObserver !== 'undefined') {
      matchRO = new ResizeObserver(() => layoutMatchLines())
      matchRO.observe(matchBoardEl.value)
    }
  })
}
watch([act, senseStage, matchDone], ([a, stage]) => {
  if (a === 'sense' && stage === 'match') syncMatchLines()
  else { dropMatchObserver(); matchLines.value = [] }
}, { deep: true })

const spyScored = computed(() => (spyFirst.value === true ? 1 : 0))
const senseCorrect = computed(() => spyScored.value + matchScoredCount.value)
const senseDone = computed(() => spyFound.value && matchAllDone.value)

/* ---------- 第四幕 · 入画 ---------- */
const applyPicked = ref(-1)
const sealed = ref(false)
const applyCorrect = computed(() => applyPicked.value >= 0 && applyPicked.value === quest.value.apply.answer)

function pickApply(i) {
  if (applyPicked.value >= 0) return
  applyPicked.value = i
  if (i === quest.value.apply.answer) {
    bumpCombo()
    cheer(ACT_CHEERS.apply)
    sfx.correct()
    if (combo.value >= 2) sfx.combo(combo.value)
  } else {
    breakCombo()
    sfx.wrong()
  }
}
function stampSeal() {
  if (!applyCorrect.value || sealed.value) return
  sealed.value = true
  sfx.stamp()
  unlockAchv('seal')
  cheer('啪！朱印落定，四幕闯关完成')
}

/* ---------- 进度 ---------- */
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
const actsDoneCount = computed(() => QUEST_ACTS.filter((a) => actDone.value[a.key]).length)
const walked = computed(() =>
  originPicked.value >= 0 && senseDone.value && strokePassed.value && applyPicked.value >= 0 && sealed.value
)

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
  if (act.value !== key) sfx.tap()
  act.value = key
  if (key === 'paint') nextTick(startPaint)
}
function finish() {
  if (!sealed.value) return
  sfx.fanfare()
  emit('complete', {
    originCorrect: originCorrect.value,
    senseCorrect: senseCorrect.value,
    senseTotal: SENSE_TOTAL,
    strokeTier: bestTier.value,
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
const bestTier = ref('')
const bestLine = ref('')
const strokePassed = computed(() => bestTier.value === 'good' || bestTier.value === 'ok')
const strokeScore = computed(() => (bestTier.value === 'good' ? 30 : bestTier.value === 'ok' ? 22 : 0))
const dotLit = ref([false, false, false])
const dotTimes = [0, 0, 0]

const practiced = computed(() => strokeTried.value > 0)

const liveScore = computed(() => {
  const o = originCorrect.value ? 20 : 0
  const s = Math.round((30 * senseCorrect.value) / SENSE_TOTAL)
  const a = (applyCorrect.value ? 15 : 0) + (sealed.value ? 5 : 0)
  return Math.min(100, o + s + strokeScore.value + a)
})
const scoreLabel = computed(() => {
  const v = liveScore.value
  if (v >= 100) return '墨韵满满'
  if (v >= 85) return '渐入佳境'
  if (v >= 55) return '墨已落纸'
  if (v > 0) return '刚起笔'
  return '待落第一笔'
})

/* ---------- 墨童陪练：跟着当前一幕给一句提示 ---------- */
const coachLine = computed(() => {
  const q = quest.value
  if (act.value === 'origin') {
    if (originPicked.value >= 0) {
      return originCorrect.value
        ? '灵感对上了！去下一幕，辨一辨它的笔法特点～'
        : '没关系，记住这段画法口诀，去下一幕接着闯。'
    }
    return '三段来历都摊开啦；点封签还能把对应那段再读一遍，读完就挑一张灵感卡。'
  }
  if (act.value === 'sense') {
    if (senseStage.value === 'spy') {
      if (spyFound.value) {
        return spyFirst.value
          ? '好眼力！一眼就认出本关笔法，去玩连连看吧～'
          : '找到啦！下次争取第一眼就认出来，接着玩连连看～'
      }
      return `仔细看四幅小画的落笔样子，哪一幅是「${q.name}」？`
    }
    if (matchAllDone.value) return '三对都配上了！下一幕，该你亲手落一笔。'
    return matchMsg.value || '先点左边一张特点卡，再找右边对应的大白话。'
  }
  if (act.value === 'paint') {
    if (strokeTier.value === 'good') return '妙！这一笔成了，去入画把它补进名作里～'
    if (strokeTier.value === 'ok') return '有味道了！想拿满 30 墨韵，可以重画一笔冲「妙」。'
    if (strokeTier.value === 'retry') return '别急，顺着朱红虚线再落一笔，中锋走稳。'
    return '按住毛笔，顺着朱红虚线落一笔，抬笔就会盖印点评。'
  }
  if (sealed.value) return '朱印落定！点右边按钮，收下你的笔法印吧。'
  if (applyCorrect.value) return '补对啦！快盖上朱印，为这幅小画落款。'
  if (applyPicked.value >= 0) return '差一点～看看反馈里的解释，记住这一招。'
  return `看右边的情境，挑出最合适的那一招，把「${q.name}」补进画里。`
})

function rankOf(t) {
  return t === 'good' ? 3 : t === 'ok' ? 2 : t === 'retry' ? 1 : 0
}

/* ---------- 得分反馈：飘分 / 满值礼花 ---------- */
const scoreDelta = ref(null)
const fullBurst = ref(0)
let deltaTimer = null
let burstTimer = null
watch(liveScore, (nv, ov) => {
  if (nv <= ov) return
  scoreDelta.value = { v: nv - ov, k: Date.now() }
  if (deltaTimer) clearTimeout(deltaTimer)
  deltaTimer = setTimeout(() => { scoreDelta.value = null }, 900)
  if (nv >= 100 && ov < 100) {
    fullBurst.value = Date.now()
    cheer('墨韵满满 · 妙笔生花！')
    unlockAchv('full')
    if (burstTimer) clearTimeout(burstTimer)
    burstTimer = setTimeout(() => { fullBurst.value = 0 }, 1700)
  }
})
function applyResult(tier, mark, line) {
  strokeTier.value = tier
  strokeMark.value = mark
  strokeLine.value = line
  if (rankOf(tier) > rankOf(bestTier.value)) {
    bestTier.value = tier
    bestLine.value = line
  }
  sfx.paint(tier === 'good' || tier === 'ok')
  if (tier === 'good') {
    bumpCombo()
    cheer(ACT_CHEERS.paint)
    unlockAchv('master')
    if (combo.value >= 2) sfx.combo(combo.value)
  } else if (tier === 'retry') {
    breakCombo()
  }
}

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
  storyTouched.value = []
  storyPulse.value = -1
  if (storyPulseTimer) clearTimeout(storyPulseTimer)
  originPicked.value = -1
  senseStage.value = 'spy'
  spyWrong.value = []
  spyFound.value = false
  spyFirst.value = null
  spyShake.value = -1
  matchSel.value = -1
  matchDone.value = [false, false, false]
  matchScored.value = [true, true, true]
  matchShake.value = -1
  matchMsg.value = ''
  matchMsgBad.value = false
  applyPicked.value = -1
  sealed.value = false
  strokeTried.value = 0
  strokeTier.value = ''
  strokeMark.value = ''
  strokeLine.value = ''
  bestTier.value = ''
  bestLine.value = ''
  combo.value = 0
  cheerText.value = ''
  unlockedAchv.value = []
  achvQueue.length = 0
  achvToast.value = null
  if (achvTimer) clearTimeout(achvTimer)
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
      if (p > i / dots.length) softBlob(g, x, y, 16, 0.85, '38,42,48')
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
      const petals = r.tier === 'good' ? 9 : 6
      for (let k = 0; k < petals; k++) {
        const a = (Math.PI * 2 * k) / petals + 0.4
        const d = 13 + sp * (r.tier === 'good' ? 36 : 28)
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
  g.strokeStyle = 'rgba(140,120,95,.06)'
  g.lineWidth = 1
  for (let y = 26; y < H; y += 34) {
    g.beginPath()
    g.moveTo(0, y)
    g.lineTo(W, y)
    g.stroke()
  }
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
  applyResult(res.tier, res.mark, res.line)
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
    applyResult(tier, mark, line)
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
  playIntro()
  nextTick(() => { if (act.value === 'paint') startPaint() })
})
watch([act, walked, practiced, originPicked, senseDone, spyFirst, matchDone, strokePassed, sealed], () => {
  emit('progress', {
    act: act.value,
    total: QUEST_ACTS.length,
    originDone: originPicked.value >= 0,
    senseDone: senseDone.value,
    applyDone: applyPicked.value >= 0 && sealed.value,
    reachedLast: walked.value,
    practiced: practiced.value
  })
}, { immediate: true, deep: true })

onMounted(() => {
  playIntro()
  if (act.value === 'paint') nextTick(startPaint)
})
onBeforeUnmount(() => {
  stopPaint()
  dropMatchObserver()
  if (cheerTimer) clearTimeout(cheerTimer)
  if (spyTimer) clearTimeout(spyTimer)
  if (matchTimer) clearTimeout(matchTimer)
  if (actBannerTimer) clearTimeout(actBannerTimer)
  if (deltaTimer) clearTimeout(deltaTimer)
  if (burstTimer) clearTimeout(burstTimer)
  if (introTimer) clearTimeout(introTimer)
  if (achvTimer) clearTimeout(achvTimer)
  if (storyPulseTimer) clearTimeout(storyPulseTimer)
})

defineExpose({
  goAct,
  reset,
  setTab: (key) => goAct(key, true)
})
</script>

<template>
  <div class="bq">
    <!-- 关卡入场幕布：进关时亮一下「第 N 关 · 名作」，不挡操作，自动淡出 -->
    <div v-if="intro" :key="intro.key" class="level-intro" aria-hidden="true">
      <div class="li-inner">
        <span v-if="intro.no" class="li-no">第 {{ intro.no }} 关</span>
        <b class="li-title">{{ intro.title }}</b>
        <span class="li-sub">本关笔法 · {{ intro.brush }}</span>
        <span class="li-go">开 闯 ▸</span>
      </div>
    </div>

    <!-- 成就解锁：达成即从右侧滑出，多条自动排队 -->
    <transition name="achv">
      <div v-if="achvToast" :key="achvToast.k" class="achv-toast" role="status">
        <span class="achv-icon" aria-hidden="true">{{ achvToast.icon }}</span>
        <div class="achv-copy">
          <small>成就解锁 · ACHIEVEMENT</small>
          <b>{{ achvToast.title }}</b>
          <span>{{ achvToast.desc }}</span>
        </div>
        <i class="achv-shine" aria-hidden="true"></i>
      </div>
    </transition>

    <!-- 满值礼花：墨韵攒到 100 时撒一把金屑 -->
    <div v-if="fullBurst" :key="fullBurst" class="score-burst" aria-hidden="true">
      <i v-for="n in 18" :key="n" :style="{ '--i': n }"></i>
    </div>

    <!-- 幕间过场：切幕时闪一下「第 N 幕 · 幕名」，不挡操作 -->
    <div v-if="actBanner" :key="actBanner.stamp" class="act-cut" aria-hidden="true">
      <span class="ac-no">第 {{ actBanner.no }} 幕</span>
      <b>{{ actBanner.name }}</b>
      <small>{{ actBanner.hint }}</small>
    </div>

    <!-- 本关笔法名片 -->
    <header class="bq-head">
      <div class="bq-id">
        <span class="bq-crest" aria-hidden="true"><b>{{ quest.name.slice(0, 1) }}</b><small>笔法</small></span>
        <div class="bq-id-copy">
          <span class="bq-kicker"><i></i> 本关笔法 · {{ quest.groupLabel }}</span>
          <h2>{{ quest.name }}<span class="bq-short">{{ quest.short }}</span></h2>
          <p class="bq-analogy">「{{ quest.analogy }}」</p>
          <p class="bq-lesson">闯关名作：{{ lesson?.title || '本关图式' }}</p>
        </div>
      </div>
      <div class="bq-dims" role="list" aria-label="笔法四维">
        <div v-for="d in quest.dims" :key="d.k" class="dim" role="listitem">
          <span>{{ d.k }}</span><b>{{ d.v }}</b>
        </div>
      </div>
    </header>

    <!-- 墨韵值：一路攒分，连击有奖励 -->
    <div class="ink-meter" :class="{ full: liveScore >= 100, hot: combo >= 3 }">
      <div class="im-head">
        <span class="im-badge" aria-hidden="true">墨</span>
        <span class="im-title"><i></i> 墨韵值</span>
        <span class="im-score"><b>{{ liveScore }}</b> / 100 · {{ scoreLabel }}</span>
        <transition name="delta">
          <span v-if="scoreDelta" :key="scoreDelta.k" class="im-delta">+{{ scoreDelta.v }}</span>
        </transition>
        <transition name="fade">
          <span v-if="cheerText" :key="cheerText" class="im-cheer">{{ cheerText }}</span>
        </transition>
        <span v-if="combo >= 2" :key="comboKick" class="im-combo" :class="{ hot: combo >= 3 }">
          <i aria-hidden="true">🔥</i> 连击 ×{{ combo }}
        </span>
      </div>
      <div class="im-track">
        <i :style="{ width: liveScore + '%' }"><span class="im-spark"></span></i>
      </div>
      <p v-if="liveScore >= 100" class="im-full-note">四幕圆满 · 墨韵满满，这一笔成了！</p>
    </div>

    <!-- 四幕进度 -->
    <div class="bq-track-head">
      <span><i></i> 本关进程</span>
      <div class="bq-track-right">
        <em>已过 {{ actsDoneCount }} / {{ QUEST_ACTS.length }} 幕</em>
        <button
          type="button" class="sfx-toggle" :class="{ off: sfxMuted }"
          :aria-pressed="!sfxMuted" :title="sfxMuted ? '打开游戏音效' : '关掉游戏音效'"
          @click="toggleSfx"
        >
          <span aria-hidden="true">{{ sfxMuted ? '🔇' : '🔊' }}</span>{{ sfxMuted ? '音效关' : '音效开' }}
        </button>
      </div>
    </div>

    <!-- 四幕导航：一章一关，逐幕解锁 -->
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

    <!-- 墨童陪练：跟着当前一幕给一句提示 -->
    <div class="bq-coach" aria-live="polite">
      <span class="coach-face" aria-hidden="true"><i></i><i></i><b></b></span>
      <transition name="coach" mode="out-in">
        <p :key="coachLine"><b>墨童陪练</b>{{ coachLine }}</p>
      </transition>
    </div>

    <div class="bq-body">
      <!-- 第一幕 · 溯源：启封签读来历 + 翻灵感卡 -->
      <section v-if="act === 'origin'" class="act-panel origin-panel">
        <div class="story-scroll">
          <span class="scroll-seal">来历卷轴</span>
          <h3>三段来历都摊开啦，点封签能再读一遍</h3>
          <div class="story-picks">
            <button
              v-for="(seg, i) in quest.storySegments" :key="i" type="button"
              class="story-pick open" :class="{ on: storyPulse === i, read: storyTouched.includes(i) }"
              :title="`再读一遍：${STORY_HINTS[i]}`" @click="flipStory(i)"
            >
              <span class="sp-seal">{{ '一二三'[i] }}</span>
              <span class="sp-text">{{ STORY_HINTS[i] }}</span>
            </button>
          </div>
          <div class="story-paras">
            <p
              v-for="(text, i) in quest.storySegments" :key="i"
              class="story-seg" :class="{ pulsing: storyPulse === i }" :data-i="i"
            >{{ text }}</p>
          </div>
          <div class="story-foot">
            <span class="sf-tag">画法口诀</span>
            <p>{{ quest.action }}</p>
          </div>
        </div>

        <div class="q-card">
          <div class="q-head"><span>第一幕 · 溯源</span><em>灵感卡 · 4 选 1</em></div>
          <h3>{{ quest.origin.q }}</h3>
          <div class="idea-grid">
            <button
              v-for="(opt, i) in quest.origin.options" :key="i" type="button" class="idea-card"
              :class="optClass(originPicked, quest.origin.answer, i)"
              :disabled="originPicked >= 0" @click="pickOrigin(i)"
            >
              <span class="idea-icon">{{ quest.origin.icons[i] }}</span>
              <span class="idea-txt">{{ opt }}</span>
              <span class="idea-mark">{{ optMark(originPicked, quest.origin.answer, i) }}</span>
            </button>
          </div>
          <transition name="fade">
            <div v-if="originPicked >= 0" class="q-feedback" :class="{ ok: originCorrect }">
              <b>{{ originCorrect ? '灵感对上了！' : '差一点：' }}</b>{{ quest.origin.explain }}
            </div>
          </transition>
          <div class="q-foot">
            <span class="q-score">{{ originCorrect ? '+20 墨韵' : '选对 +20 墨韵' }}</span>
            <button type="button" class="btn main" :disabled="originPicked < 0" @click="goAct('sense')">下一幕 · 辨法 →</button>
          </div>
        </div>
      </section>

      <!-- 第二幕 · 辨法：火眼金睛 + 特点连连看 -->
      <section v-else-if="act === 'sense'" class="act-panel sense-panel">
        <div class="sense-main">
          <div class="mini-tabs">
            <span :class="{ on: senseStage === 'spy', done: spyFound }"><b>①</b> 火眼金睛</span>
            <i>→</i>
            <span :class="{ on: senseStage === 'match', done: matchAllDone }"><b>②</b> 特点连连看</span>
          </div>

          <!-- 小游戏 ①：四幅动态小画挑本关笔法 -->
          <div v-if="senseStage === 'spy'" class="q-card">
            <div class="q-head"><span>第二幕 · 辨法</span><em>小游戏 ① 火眼金睛</em></div>
            <h3>四幅小画正在现场落笔，哪一幅是「{{ quest.name }}」？</h3>
            <div class="spy-grid">
              <button
                v-for="(pid, i) in quest.spy.order" :key="pid" type="button" class="spy-item"
                :class="{
                  right: spyFound && pid === quest.id,
                  out: spyWrong.includes(i),
                  dim: spyFound && pid !== quest.id,
                  shake: spyShake === i
                }"
                :disabled="spyFound || spyWrong.includes(i)" @click="pickSpy(i)"
              >
                <span class="spy-art"><BrushMiniDemo :profile-id="pid" :seed="i + 3" /></span>
                <span class="spy-tag">
                  {{ spyFound
                    ? (pid === quest.id ? `正是它 · ${quest.name}` : `这是${brushNameById(pid)}`)
                    : (spyWrong.includes(i) ? `这是${brushNameById(pid)}，不是它` : `第 ${i + 1} 幅`) }}
                </span>
                <span v-if="spyFound && pid === quest.id" class="spy-hit">✓</span>
              </button>
            </div>
            <transition name="fade">
              <div v-if="spyFound" class="q-feedback" :class="{ ok: spyFirst }">
                <b>{{ spyFirst ? '好眼力！' : '找到啦：' }}</b>{{ quest.spy.explain }}
                <em v-if="!spyFirst" class="fb-note">第一次没点中不要紧，只是这一项少了 1 点墨韵～</em>
              </div>
            </transition>
            <div class="q-foot">
              <span class="q-score">{{ spyFirst ? '眼力 +1' : spyFirst === false ? '眼力 0 / 1' : '看准了再点，第一次就点中有加分' }}</span>
              <button type="button" class="btn main" :disabled="!spyFound" @click="senseStage = 'match'">接着玩 · 连连看 →</button>
            </div>
          </div>

          <!-- 小游戏 ②：三个特点连连看 -->
          <div v-else class="q-card">
            <div class="q-head"><span>第二幕 · 辨法</span><em>小游戏 ② 特点连连看</em></div>
            <h3>帮「{{ quest.name }}」的三个特点，各找到它的大白话解释</h3>
            <p class="match-tip">先点左边一张特点卡，再点右边的大白话；一次配对成功才计分。</p>
            <div ref="matchBoardEl" class="match-board" :class="{ linking: matchSel >= 0 }">
              <!-- 配对成功的金线 -->
              <svg
                v-if="matchLines.length" class="match-lines" aria-hidden="true"
                :viewBox="`0 0 ${matchBox.w} ${matchBox.h}`" preserveAspectRatio="none"
              >
                <path v-for="l in matchLines" :key="l.key" :d="l.d" pathLength="1" />
              </svg>
              <div class="match-col">
                <button
                  v-for="(t, i) in quest.traits" :key="i" type="button" class="match-item left-item"
                  :class="{ sel: matchSel === i, done: matchDone[i] }"
                  :disabled="matchDone[i]" @click="pickLeft(i)"
                >
                  <span class="mi-tag">{{ 'ABC'[i] }}</span><b>{{ t.title }}</b>
                </button>
              </div>
              <div class="match-col right-col">
                <button
                  v-for="(li, j) in matchRightOrder" :key="j" type="button" class="match-item right-item"
                  :class="{ done: matchDone[li], shake: matchShake === j, target: matchSel >= 0 }"
                  :disabled="matchDone[li]" @click="pickRight(j)"
                >
                  <span>{{ quest.traits[li].note }}</span>
                  <span v-if="matchDone[li]" class="mi-ok">✓ {{ 'ABC'[li] }}</span>
                </button>
              </div>
            </div>
            <transition name="fade">
              <div v-if="matchMsg" class="match-msg" :class="{ bad: matchMsgBad }">{{ matchMsg }}</div>
            </transition>
            <div class="q-foot">
              <span class="q-score">配对 {{ matchDoneCount }} / 3 · 一次配对 {{ matchScoredCount }} / 3 · 眼力 {{ spyScored }} / 1</span>
              <button type="button" class="btn main" :disabled="!matchAllDone" @click="goAct('paint')">下一幕 · 试笔 →</button>
            </div>
          </div>
        </div>
      </section>

      <!-- 第三幕 · 试笔 -->
      <section v-else-if="act === 'paint'" class="act-panel paint-panel">
        <div class="paint-left">
          <div class="paint-top">
            <span class="p-tag">{{ quest.name }} · 试笔</span>
            <span class="p-tip">{{ quest.track.tip }}</span>
            <span v-if="strokeTried" class="paint-tries">已落 {{ strokeTried }} 笔</span>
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
            <span v-if="bestTier" class="paint-best" :class="bestTier">
              已达成：{{ bestTier === 'good' ? '妙 ★★★' : '好 ★★' }}
            </span>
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
          <div class="paint-result" :class="strokeTier || 'idle'" :key="strokeTried + '-' + strokeTier">
            <span class="pr-mark">{{ strokeTier ? strokeMark : '墨' }}</span>
            <div>
              <b v-if="strokeTier">{{ strokeTier === 'good' ? '妙！这一笔成了' : strokeTier === 'ok' ? '有味道了，还能更妙' : '再试一次' }}</b>
              <b v-else>按住毛笔，在纸上落一笔</b>
              <p>{{ strokeTier ? strokeLine : (strokeTried ? '抬笔后会盖印点评' : '顺着朱红虚线走，别怕画歪') }}</p>
            </div>
          </div>
          <p v-if="bestTier === 'ok' && strokeTier !== 'good'" class="paint-urge">已经过关啦；不服气可以重画一笔，冲「妙」拿满 30 墨韵！</p>
          <div class="q-foot">
            <span class="q-score">试笔可得 +{{ strokeScore }} 墨韵</span>
            <button type="button" class="btn main" :disabled="!strokePassed" @click="goAct('apply')">下一幕 · 入画 →</button>
          </div>
        </div>
      </section>

      <!-- 第四幕 · 入画：补画 + 盖章落款 -->
      <section v-else class="act-panel apply-panel">
        <div class="restore-stage">
          <div class="restore-paper" :class="{ done: applyCorrect }">
            <span class="rp-tag">补画台</span>
            <div class="rp-art">
              <BrushMiniDemo v-if="applyCorrect" class="rp-live" :profile-id="quest.id" :seed="5" />
              <div v-else class="rp-empty">
                <span class="rp-blot" aria-hidden="true"></span>
                <p>这里还缺「{{ quest.name }}」的一笔</p>
              </div>
            </div>
            <div class="rp-caption">
              <b>{{ lesson?.title || quest.name }}</b>
              <span>{{ applyCorrect ? `补上${quest.name}，画面一下就活了！` : '答对右边的题，把这一笔补进画里' }}</span>
            </div>
          </div>
          <p class="restore-hint">{{ applyCorrect ? '补画成功！去右边盖印落款，收下你的笔法印。' : '看情境，挑出最合适的那一招。' }}</p>
        </div>

        <div class="q-card">
          <div class="q-head"><span>第四幕 · 入画</span><em>补画选择</em></div>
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
              <b>{{ applyCorrect ? '补对啦！' : '差一点：' }}</b>{{ quest.apply.explain }}
            </div>
          </transition>

          <div v-if="applyCorrect" class="seal-row">
            <div class="mini-scroll">
              <span class="ms-title">{{ lesson?.title || quest.name }}</span>
              <span class="ms-line"></span>
              <span class="ms-sub">本关笔法 · {{ quest.name }} — {{ quest.work }}</span>
              <button
                type="button" class="big-seal" :class="{ stamped: sealed }"
                :disabled="sealed" :title="sealed ? '已盖章' : '点一下盖章落款'" @click="stampSeal"
              >
                <span>{{ sealed ? '印' : '盖印' }}</span>
              </button>
            </div>
            <p class="seal-hint">{{ sealed ? '啪！朱印落定，四幕闯关完成。' : '点一下朱印，为这幅小画落款。' }}</p>
            <div class="q-foot">
              <span class="q-score">{{ sealed ? '+5 墨韵' : '盖章 +5 墨韵' }}</span>
              <button type="button" class="btn main finish" :disabled="!sealed" @click="finish">
                领取「{{ quest.badge }}」· 完成本关 →
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.bq { max-width: 1180px; margin: 0 auto; position: relative; }

/* 幕间过场 & 满值礼花 */
.act-cut {
  position: absolute; left: 50%; top: 44%; z-index: 30; pointer-events: none;
  display: flex; flex-direction: column; align-items: center; gap: 4px;
  padding: 16px 40px 15px; border-radius: 16px;
  background: linear-gradient(120deg, rgba(255, 253, 248, .97), rgba(246, 238, 224, .97));
  border: 1px solid rgba(184, 64, 44, .3);
  box-shadow: 0 18px 44px rgba(30, 20, 10, .22);
  animation: actCut 1.15s cubic-bezier(.2, .8, .25, 1) both;
}
.ac-no {
  font-family: var(--font-serif); font-size: 12px; letter-spacing: 3px; color: #fff;
  background: #b8402c; border-radius: 999px; padding: 2px 12px;
}
.act-cut b { font-family: var(--font-serif); font-size: 30px; letter-spacing: 5px; color: #5a3b32; line-height: 1.2; }
.act-cut small { font-size: 12px; letter-spacing: 1px; color: #8c7a68; }
@keyframes actCut {
  0% { opacity: 0; transform: translate(-50%, -50%) scale(.86) translateY(16px); }
  16% { opacity: 1; transform: translate(-50%, -50%) scale(1) translateY(0); }
  76% { opacity: 1; transform: translate(-50%, -50%) scale(1) translateY(0); }
  100% { opacity: 0; transform: translate(-50%, -50%) scale(1.04) translateY(-12px); }
}
.score-burst { position: absolute; left: 0; right: 0; top: 128px; height: 0; pointer-events: none; z-index: 25; overflow: visible; }
.score-burst i {
  position: absolute; left: 50%; top: 0; width: 7px; height: 7px; border-radius: 2px;
  background: #b8402c; opacity: 0;
  animation: burstOut 1.5s cubic-bezier(.2, .7, .3, 1) both;
  animation-delay: calc((var(--i) - 1) * 18ms);
}
.score-burst i:nth-child(3n) { background: #c8912a; }
.score-burst i:nth-child(4n) { background: #7a9a6a; border-radius: 50%; }
@keyframes burstOut {
  0% { opacity: 0; transform: rotate(calc(var(--i) * 20deg)) translateY(0) scale(.4); }
  18% { opacity: 1; }
  100% { opacity: 0; transform: rotate(calc(var(--i) * 20deg)) translateY(-120px) scale(1); }
}

/* 本关笔法名片 */
.bq-head {
  display: flex; align-items: center; justify-content: space-between; gap: 20px; flex-wrap: wrap;
  background: linear-gradient(120deg, #fffdf8, #f7f0e4);
  border: 1px solid #e2d7c5; border-left: 4px solid var(--color-accent);
  border-radius: 12px; padding: 16px 22px; margin-bottom: 12px;
}
.bq-id { display: flex; align-items: center; gap: 14px; min-width: 0; }
.bq-crest {
  flex: none; width: 58px; height: 58px; border-radius: 14px; display: flex; flex-direction: column;
  align-items: center; justify-content: center; gap: 1px;
  background: linear-gradient(160deg, #b8402c, #8c4b3e); color: #fff;
  box-shadow: 0 6px 16px rgba(140, 75, 62, .28), inset 0 0 0 2px rgba(255, 255, 255, .3);
  transform: rotate(-3deg);
}
.bq-crest b { font-family: var(--font-serif); font-size: 24px; line-height: 1; }
.bq-crest small { font-size: 9px; letter-spacing: 2px; opacity: .85; }
.bq-id-copy { min-width: 0; }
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

/* 墨韵值 */
.ink-meter {
  position: relative; background: linear-gradient(120deg, #fffdf8, #f6efe2);
  border: 1px solid #e5d9c5; border-radius: 12px; padding: 10px 18px 12px; margin-bottom: 14px;
}
.im-head { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 7px; font-size: 12.5px; color: #7a6856; }
.im-title { display: inline-flex; align-items: center; gap: 6px; font-family: var(--font-serif); font-size: 14px; color: var(--color-accent); letter-spacing: 1px; }
.im-title i { width: 7px; height: 7px; border-radius: 50%; background: #b8402c; box-shadow: 0 0 0 3px rgba(184, 64, 44, .14); }
.im-score { font-variant-numeric: tabular-nums; }
.im-score b { font-family: var(--font-serif); font-size: 18px; color: #b8402c; margin-right: 2px; }
.im-cheer {
  font-family: var(--font-serif); font-size: 12px; color: #fff; background: #b8402c;
  border-radius: 999px; padding: 3px 12px; box-shadow: 0 3px 10px rgba(184, 64, 44, .28);
  animation: cheerPop .32s cubic-bezier(.2, 1.5, .4, 1) both;
}
.im-combo {
  margin-left: auto; font-size: 12px; font-weight: 700; color: #b8402c;
  background: #fbe9e2; border: 1px solid rgba(184, 64, 44, .28); border-radius: 999px; padding: 3px 11px;
  animation: comboPop .38s cubic-bezier(.2, 1.6, .4, 1) both;
}
@keyframes cheerPop { from { opacity: 0; transform: translateY(6px) scale(.88); } to { opacity: 1; transform: translateY(0) scale(1); } }
@keyframes comboPop { from { transform: scale(.55) rotate(-6deg); opacity: 0; } to { transform: scale(1) rotate(0); opacity: 1; } }
.im-track { height: 9px; border-radius: 999px; background: #efe4d2; overflow: hidden; box-shadow: inset 0 1px 2px rgba(120, 90, 50, .12); }
.im-track i {
  display: block; height: 100%; border-radius: 999px;
  background: linear-gradient(90deg, #d7a15a, #b8402c);
  transition: width .55s cubic-bezier(.2, .8, .3, 1);
  box-shadow: 0 0 10px rgba(184, 64, 44, .35);
}
.ink-meter.full .im-track i { background: linear-gradient(90deg, #e0b25e, #b8402c, #8c3b2a); }
.ink-meter.full { border-color: rgba(184, 64, 44, .35); box-shadow: 0 4px 16px rgba(184, 64, 44, .1); }
.im-badge {
  flex: none; width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center;
  font-family: var(--font-serif); font-size: 12px; color: #fff; background: #b8402c;
  box-shadow: 0 2px 8px rgba(184, 64, 44, .3);
}
.im-delta {
  display: inline-block; font-family: var(--font-serif); font-size: 14px; font-weight: 700; color: #b8402c;
  animation: deltaFloat .9s cubic-bezier(.2, 1.2, .3, 1) both;
}
@keyframes deltaFloat {
  0% { opacity: 0; transform: translateY(6px) scale(.7); }
  25% { opacity: 1; transform: translateY(-2px) scale(1.08); }
  75% { opacity: 1; transform: translateY(-8px) scale(1); }
  100% { opacity: 0; transform: translateY(-16px) scale(.95); }
}
.delta-enter-active, .delta-leave-active { transition: none; }
.im-combo i { font-style: normal; margin-right: 2px; }
.im-combo.hot { color: #fff; background: linear-gradient(120deg, #d2513a, #b8402c); border-color: #b8402c; box-shadow: 0 3px 12px rgba(184, 64, 44, .35); }
.im-track { position: relative; }
.im-track i { position: relative; overflow: hidden; }
.im-spark {
  position: absolute; top: 0; bottom: 0; left: 0; width: 34%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, .5), transparent);
  animation: trackSpark 2.1s linear infinite;
}
@keyframes trackSpark { from { transform: translateX(-120%); } to { transform: translateX(320%); } }
.im-full-note {
  margin: 7px 0 0; font-family: var(--font-serif); font-size: 12px; color: #b8402c;
  letter-spacing: 1px; animation: cheerPop .4s ease both;
}

/* 本关进程标题 */
.bq-track-head {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  margin: 0 2px 7px; font-size: 12px; color: #8c7a68;
}
.bq-track-head span { display: inline-flex; align-items: center; gap: 6px; font-family: var(--font-serif); letter-spacing: 1px; color: #7a6856; }
.bq-track-head span i { width: 6px; height: 6px; border-radius: 50%; background: #b8402c; display: inline-block; }
.bq-track-head em { font-style: normal; font-weight: 600; color: #b8402c; }

/* 四幕导航 */
.bq-acts { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 16px; }
.act-tab {
  position: relative;
  display: flex; align-items: center; gap: 10px; text-align: left;
  background: var(--color-card); border: 1px solid var(--color-line); border-radius: 10px;
  padding: 10px 14px; cursor: pointer; color: var(--color-muted); transition: all .2s;
}
.act-tab:not(:last-child)::after {
  content: '›'; position: absolute; right: -10px; top: 50%; transform: translateY(-50%);
  width: 10px; text-align: center; font-size: 15px; color: #c9a88f; z-index: 2; pointer-events: none;
}
.act-tab:hover:not(:disabled) { border-color: #c9a88f; transform: translateY(-1px); }
.act-tab.locked { opacity: .5; cursor: not-allowed; }
.act-tab.on { border-color: var(--color-accent); background: #fff8f2; box-shadow: 0 0 0 3px rgba(140, 75, 62, .1); animation: tabPulse 1.6s ease-in-out infinite; }
.act-tab.done .act-no { background: #b8402c; color: #fff; border-color: #b8402c; }
@keyframes tabPulse {
  0%, 100% { box-shadow: 0 0 0 3px rgba(140, 75, 62, .1); }
  50% { box-shadow: 0 0 0 6px rgba(140, 75, 62, .04); }
}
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
.act-panel { display: grid; gap: 18px; align-items: start; animation: panelIn .34s cubic-bezier(.2, .8, .25, 1) both; }
@keyframes panelIn {
  0% { opacity: 0; transform: translateY(10px); }
  100% { opacity: 1; transform: translateY(0); }
}
.origin-panel { grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); }
.sense-panel { grid-template-columns: 1fr; }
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
.story-scroll h3 { font-family: var(--font-serif); font-size: 20px; margin: 10px 0 12px; color: var(--color-ink); }
.story-picks { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
.story-pick {
  display: inline-flex; align-items: center; gap: 7px; padding: 6px 12px 6px 7px;
  border-radius: 999px; border: 1.5px dashed #c9a98f; background: #fff9f1; color: #8c4b3e;
  cursor: pointer; font-size: 12.5px; transition: transform .2s, border-color .2s, box-shadow .2s, background .2s;
}
.story-pick:hover:not(:disabled) { transform: translateY(-2px); border-color: #b8402c; box-shadow: 0 4px 10px rgba(140, 75, 62, .16); }
.story-pick:disabled { cursor: default; }
.story-pick.open { border-style: solid; border-color: #e2d7c5; background: #fff9f1; color: #8c4b3e; }
.story-pick.on {
  border-color: #b8402c; color: #8c2f20; background: #fff3e6;
  box-shadow: 0 0 0 3px rgba(184, 64, 44, .12), 0 4px 12px rgba(140, 75, 62, .18);
}
.story-pick.on .sp-seal { background: #b8402c; color: #fff; }
.story-pick.read .sp-text::after { content: ' ·已读'; opacity: .55; font-size: 10.5px; }
.sp-seal {
  flex: none; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center;
  background: #b8402c; color: #fff; font-family: var(--font-serif); font-size: 12px;
}
.story-pick.open .sp-seal { background: #b8402c; }
.story-paras { display: grid; gap: 6px; margin-bottom: 12px; }
.story-seg {
  margin: 0 -8px; padding: 4px 8px; border-radius: 8px; font-size: 14.5px; line-height: 2;
  color: #4b4037; text-indent: 2em;
}
.story-seg.pulsing { animation: storySegGlow 1.8s ease both; }
@keyframes storySegGlow {
  0% { background: rgba(184, 64, 44, 0); box-shadow: 0 0 0 1px rgba(184, 64, 44, 0); }
  18% { background: rgba(184, 64, 44, .1); box-shadow: 0 0 0 1px rgba(184, 64, 44, .28), 0 6px 16px rgba(140, 75, 62, .12); }
  65% { background: rgba(184, 64, 44, .07); }
  100% { background: rgba(184, 64, 44, 0); box-shadow: none; }
}
.ink-seg-enter-active { transition: opacity .5s ease, transform .5s ease, filter .5s ease; }
.ink-seg-enter-from { opacity: 0; transform: translateY(-10px); filter: blur(3px); }
.ink-seg-move { transition: transform .35s ease; }
.story-foot { display: flex; gap: 10px; align-items: flex-start; padding-top: 12px; border-top: 1px dashed #e0d2bd; }
.sf-tag { flex: none; font-size: 11px; color: var(--color-accent); border: 1px solid rgba(140, 75, 62, .35); border-radius: 999px; padding: 2px 9px; margin-top: 2px; }
.story-foot p { margin: 0; font-size: 13.5px; line-height: 1.8; color: #5a4a3e; }
.story-foot p::before { content: '“'; color: #b8402c; }
.story-foot p::after { content: '”'; color: #b8402c; }
.story-hint { margin: 6px 0 0; font-size: 12px; color: #a08f7d; }

/* 题卡 */
.q-card { background: var(--color-card); border: 1px solid var(--color-line); border-radius: 12px; padding: 20px 22px; min-width: 0; }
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
.q-opt.wrong { border-color: #b8402c; background: #fbeeee; animation: cardShake .4s ease; }
.q-opt.wrong .opt-key { background: #b8402c; border-color: #b8402c; color: #fff; }
.q-opt.wrong .opt-mark { color: #b8402c; }
.q-feedback {
  margin-top: 12px; font-size: 13px; line-height: 1.75; color: var(--color-ink-light);
  background: #fbeeee; border-radius: 8px; padding: 10px 13px; border-left: 3px solid #c8837a;
}
.q-feedback.ok { background: #eef5ee; border-left-color: #6f9a6f; }
.q-feedback b { color: var(--color-ink); margin-right: 6px; }
.fb-note { display: block; margin-top: 4px; font-style: normal; font-size: 12px; color: #8c7a68; }
.q-foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 16px; flex-wrap: wrap; }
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

/* 溯源 · 灵感卡 */
.idea-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; }
.idea-card {
  position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 6px;
  text-align: left; padding: 12px 12px 11px; border-radius: 10px; min-height: 96px;
  border: 1.5px solid var(--color-line); background: #fffdf8; color: var(--color-ink); cursor: pointer;
  transition: transform .18s, border-color .18s, box-shadow .18s, background .18s;
}
.idea-card:hover:not(:disabled) { transform: translateY(-3px); border-color: #c9a88f; box-shadow: 0 6px 16px rgba(120, 90, 60, .12); }
.idea-card:disabled { cursor: default; }
.idea-icon { font-size: 22px; line-height: 1; }
.idea-txt { font-size: 13px; line-height: 1.55; }
.idea-mark { position: absolute; right: 8px; top: 8px; font-weight: 700; }
.idea-card.picked { border-color: var(--color-accent); background: #fbf5f0; }
.idea-card.right { border-color: #4a7a4a; background: #eef5ee; }
.idea-card.right .idea-mark { color: #4a7a4a; }
.idea-card.wrong { border-color: #b8402c; background: #fbeeee; animation: cardShake .4s ease; }
.idea-card.wrong .idea-mark { color: #b8402c; }
@keyframes cardShake {
  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-5px); }
  40% { transform: translateX(5px); }
  60% { transform: translateX(-3px); }
  80% { transform: translateX(3px); }
}

/* 辨法 · 小游戏 */
.sense-main { display: grid; gap: 12px; min-width: 0; }
.mini-tabs { display: flex; align-items: center; gap: 10px; font-size: 12.5px; color: #a08f7d; flex-wrap: wrap; }
.mini-tabs span {
  display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px;
  border-radius: 999px; border: 1px solid #e6dac6; background: #fffdf8;
}
.mini-tabs span b { font-family: var(--font-serif); }
.mini-tabs span.on { color: var(--color-accent); border-color: var(--color-accent); background: #fff7f0; box-shadow: 0 0 0 3px rgba(140, 75, 62, .08); }
.mini-tabs span.done { color: #fff; background: #b8402c; border-color: #b8402c; }
.mini-tabs i { font-style: normal; color: #c9bda6; }

.spy-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-bottom: 6px; }
.spy-item {
  position: relative; padding: 8px 8px 9px; border-radius: 12px; border: 2px solid #e6dac6;
  background: #fffdf7; cursor: pointer; text-align: center;
  transition: transform .18s, border-color .18s, box-shadow .18s, opacity .3s;
}
.spy-item:hover:not(:disabled) { transform: translateY(-4px) rotate(-.6deg); border-color: #c9a88f; box-shadow: 0 8px 18px rgba(100, 70, 40, .14); }
.spy-item:disabled { cursor: default; }
.spy-art { display: block; border-radius: 8px; overflow: hidden; background: #f6efe2; }
.spy-art :deep(canvas) { display: block; width: 100%; height: auto; aspect-ratio: 168 / 96; }
.spy-tag { display: block; margin-top: 6px; font-size: 11.5px; color: #8c7a68; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.spy-item.right { border-color: #4a7a4a; background: #f2f8f1; box-shadow: 0 0 0 4px rgba(74, 122, 74, .12); animation: rightPop .6s cubic-bezier(.2, 1.4, .4, 1) both; }
.spy-item.right::after {
  content: ''; position: absolute; inset: -5px; border-radius: 15px; pointer-events: none;
  border: 2px solid rgba(255, 209, 102, .9);
  animation: ringOut .9s ease-out both;
}
@keyframes rightPop {
  0% { transform: scale(.94); }
  60% { transform: scale(1.04); }
  100% { transform: scale(1); }
}
@keyframes ringOut {
  0% { opacity: .9; transform: scale(.92); }
  100% { opacity: 0; transform: scale(1.14); }
}
.spy-item.right .spy-tag { color: #3f6b3f; font-weight: 700; }
.spy-item.out { opacity: .45; border-style: dashed; }
.spy-item.dim { opacity: .5; }
.spy-item.shake { animation: cardShake .4s ease; border-color: #b8402c; }
.spy-hit {
  position: absolute; right: -6px; top: -8px; width: 26px; height: 26px; border-radius: 50%;
  background: #4a7a4a; color: #fff; display: grid; place-items: center; font-size: 14px;
  box-shadow: 0 3px 8px rgba(0, 0, 0, .18); animation: sealPop .35s cubic-bezier(.2, 1.5, .4, 1) both;
}
@keyframes sealPop { from { opacity: 0; transform: scale(1.8) rotate(-14deg); } to { opacity: 1; transform: scale(1) rotate(0); } }

.match-tip { margin: -6px 0 12px; font-size: 12.5px; color: #8c7a68; }
.match-board { position: relative; display: grid; grid-template-columns: minmax(0, .85fr) minmax(0, 1.15fr); gap: 14px; }
.match-lines {
  position: absolute; inset: 0; width: 100%; height: 100%; z-index: 3;
  pointer-events: none; overflow: visible;
}
.match-lines path {
  fill: none; stroke: #b8402c; stroke-width: 2.4; stroke-linecap: round;
  stroke-dasharray: 1; stroke-dashoffset: 1;
  animation: matchDraw .5s cubic-bezier(.2, .8, .3, 1) forwards;
  filter: drop-shadow(0 0 3px rgba(184, 64, 44, .35));
}
@keyframes matchDraw { to { stroke-dashoffset: 0; } }
.match-col { display: grid; gap: 9px; align-content: start; }
.match-item {
  position: relative; z-index: 2;
  display: flex; align-items: center; gap: 8px; text-align: left; width: 100%;
  padding: 11px 12px; border-radius: 10px; border: 1.5px solid var(--color-line);
  background: #fffdf8; color: var(--color-ink); font-size: 13px; line-height: 1.55; cursor: pointer;
  transition: border-color .18s, background .18s, transform .18s, box-shadow .18s;
}
.match-item:hover:not(:disabled) { border-color: #c9a88f; transform: translateX(2px); }
.match-item:disabled { cursor: default; }
.left-item { min-height: 54px; }
.left-item b { font-family: var(--font-serif); font-size: 14.5px; }
.mi-tag {
  flex: none; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center;
  font-size: 11px; color: #fff; background: #c9b8a0;
}
.left-item.sel { border-color: var(--color-accent); background: #fff7f0; box-shadow: 0 0 0 3px rgba(140, 75, 62, .1); transform: translateX(4px); }
.left-item.sel .mi-tag { background: #b8402c; }
.left-item.done, .right-item.done { border-color: #cddccb; background: #f2f8f1; color: #5f7a5f; }
.left-item.done .mi-tag { background: #6f9a6f; }
.right-item.target { border-style: dashed; border-color: #d8bfa8; }
.right-item.done { border-style: solid; }
.mi-ok { flex: none; margin-left: auto; font-size: 11.5px; font-weight: 700; color: #4a7a4a; }
.match-item.shake { animation: cardShake .4s ease; border-color: #b8402c; background: #fbeeee; }
.match-msg {
  margin-top: 10px; font-size: 12.5px; line-height: 1.7; color: #4a7a4a;
  background: #eef5ee; border-radius: 8px; padding: 8px 12px; border-left: 3px solid #6f9a6f;
}
.match-msg.bad { color: #8c3b2a; background: #fbeeee; border-left-color: #c8837a; }

/* 试笔 */
.paint-left { min-width: 0; }
.paint-top { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; flex-wrap: wrap; }
.p-tag { font-family: var(--font-serif); font-size: 12px; color: #fff; background: var(--color-accent); border-radius: 4px; padding: 3px 10px; }
.p-tip { font-size: 12.5px; color: var(--color-ink-light); }
.paint-tries {
  margin-left: auto; font-size: 11.5px; font-weight: 600; color: #8c4b3e;
  border: 1px solid #e0cdb8; border-radius: 999px; padding: 2px 10px; background: #fffaf3;
}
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
.paint-ctrls { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.paint-ctrls .btn { padding: 7px 14px; font-size: 12.5px; }
.paint-best { font-size: 12px; font-weight: 700; margin-left: auto; border-radius: 999px; padding: 3px 11px; }
.paint-best.good { color: #fff; background: #b8402c; }
.paint-best.ok { color: #8c4b3e; background: #fbf0dd; border: 1px solid #e6d2ad; }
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
.paint-result.good, .paint-result.ok, .paint-result.retry { animation: resultIn .32s cubic-bezier(.2, 1.2, .3, 1) both; }
.paint-result.good .pr-mark, .paint-result.ok .pr-mark, .paint-result.retry .pr-mark {
  animation: stampDrop .42s cubic-bezier(.2, 1.5, .4, 1) both;
}
@keyframes resultIn {
  from { opacity: .4; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes stampDrop {
  0% { opacity: 0; transform: scale(1.9) rotate(-18deg); }
  65% { opacity: 1; transform: scale(.9) rotate(-2deg); }
  100% { opacity: 1; transform: scale(1) rotate(-5deg); }
}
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
.paint-urge { margin: 0; font-size: 12px; line-height: 1.7; color: #8c4b3e; background: #fbf0dd; border-radius: 8px; padding: 8px 11px; }

/* 入画 · 补画台 & 落款 */
.restore-stage { display: grid; gap: 10px; align-content: start; min-width: 0; }
.restore-paper {
  position: relative; background: linear-gradient(160deg, #fffdf8, #f4ecdd);
  border: 1px solid #e2d7c5; border-radius: 12px; padding: 20px 16px 14px;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .6);
}
.rp-tag {
  position: absolute; left: 14px; top: -11px; font-family: var(--font-serif); font-size: 12px; color: #fff;
  background: #b8402c; border-radius: 4px; padding: 2px 10px; box-shadow: 0 2px 8px rgba(184, 64, 44, .25);
}
.rp-art {
  border-radius: 8px; overflow: hidden; background: #f7f0e3; border: 1.5px dashed #dbcbb2;
  min-height: 150px; display: grid; place-items: center; transition: border-color .3s, background .3s;
}
.restore-paper.done .rp-art { border-style: solid; border-color: #d6c2a6; background: #fbf6ec; animation: paperGlow .8s ease both; }
.rp-art :deep(canvas) { display: block; width: 100%; height: auto; aspect-ratio: 168 / 96; }
.rp-live { animation: rpReveal .65s cubic-bezier(.2, .8, .25, 1) both; }
@keyframes rpReveal {
  0% { opacity: 0; transform: scale(.92); filter: blur(4px); }
  60% { opacity: 1; transform: scale(1.02); filter: blur(0); }
  100% { opacity: 1; transform: scale(1); }
}
@keyframes paperGlow { 0% { box-shadow: 0 0 0 0 rgba(184, 64, 44, .35); } 100% { box-shadow: 0 0 0 12px rgba(184, 64, 44, 0); } }
.rp-empty { text-align: center; color: #b3a08a; padding: 24px 10px; }
.rp-empty p { margin: 10px 0 0; font-size: 12.5px; }
.rp-blot {
  display: inline-block; width: 46px; height: 46px; border-radius: 50%; border: 2px dashed #cbb89f;
  position: relative; animation: blotPulse 1.8s ease-in-out infinite;
}
.rp-blot::after { content: '+'; position: absolute; inset: 0; display: grid; place-items: center; font-size: 22px; color: #c0ab90; }
@keyframes blotPulse { 0%, 100% { transform: scale(1); opacity: .8; } 50% { transform: scale(1.08); opacity: 1; } }
.rp-caption { margin-top: 10px; text-align: center; display: grid; gap: 2px; }
.rp-caption b { font-family: var(--font-serif); font-size: 17px; color: var(--color-ink); letter-spacing: 2px; }
.rp-caption span { font-size: 12px; color: var(--color-muted); }
.restore-hint { margin: 0; font-size: 12.5px; color: var(--color-ink-light); text-align: center; }
.seal-row { margin-top: 14px; padding-top: 14px; border-top: 1px dashed #e0d2bd; }
.mini-scroll {
  position: relative; background: #fffdf7; border: 1px solid #e6dac5; border-radius: 8px;
  padding: 16px 18px 14px; margin-bottom: 10px; box-shadow: 0 3px 12px rgba(120, 95, 60, .06);
  display: flex; flex-direction: column; align-items: center; gap: 7px;
}
.ms-title { font-family: var(--font-serif); font-size: 20px; color: var(--color-ink); letter-spacing: 3px; }
.ms-line { width: 120px; height: 1px; background: linear-gradient(90deg, transparent, #cbbc9f, transparent); }
.ms-sub { font-size: 12px; color: var(--color-muted); letter-spacing: 1px; }
.big-seal {
  position: relative; width: 62px; height: 62px; border-radius: 8px; margin-top: 4px;
  border: 2px solid #b8402c; background: #fff8f2; color: #b8402c;
  font-family: var(--font-serif); font-size: 17px; letter-spacing: 1px; cursor: pointer;
  transition: transform .2s, box-shadow .2s, opacity .2s;
}
.big-seal:hover:not(:disabled) { transform: scale(1.06) rotate(-3deg); box-shadow: 0 4px 14px rgba(184, 64, 44, .25); }
.big-seal:disabled { opacity: .55; cursor: not-allowed; }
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
.big-seal.stamped::after {
  content: ''; position: absolute; inset: -5px; border-radius: 12px; pointer-events: none;
  border: 2px solid rgba(184, 64, 44, .7);
  animation: ringOut .85s ease-out both;
}
.btn.finish:not(:disabled) { animation: finishPulse 1.8s ease-in-out infinite; }
@keyframes finishPulse {
  0%, 100% { box-shadow: 0 4px 12px rgba(210, 81, 58, .28); }
  50% { box-shadow: 0 6px 22px rgba(210, 81, 58, .55); }
}
.seal-hint { font-size: 12.5px; color: var(--color-ink-light); margin: 0; line-height: 1.7; text-align: center; }

.fade-enter-active, .fade-leave-active { transition: opacity .22s ease, transform .22s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; transform: translateY(5px); }

/* ============================ 游戏化增强：入场幕布 / 成就 / 音效 / 墨童陪练 ============================ */
/* 关卡入场幕布 */
.level-intro {
  position: absolute; inset: -8px; z-index: 36; pointer-events: none;
  display: grid; place-items: center; border-radius: 18px;
  background: radial-gradient(ellipse at 50% 46%, rgba(14, 32, 64, .72), rgba(5, 12, 28, .9));
  backdrop-filter: blur(5px);
  animation: introCut 1.55s cubic-bezier(.2, .8, .25, 1) both;
}
.li-inner { display: flex; flex-direction: column; align-items: center; gap: 7px; text-align: center; padding: 0 20px; }
.li-no {
  font-size: 12px; letter-spacing: 4px; color: #241705; font-weight: 700;
  background: linear-gradient(180deg, #ffe39a, #ffd166); border-radius: 999px; padding: 3px 16px;
  box-shadow: 0 4px 16px rgba(255, 190, 70, .35);
}
.li-title {
  font-family: var(--font-serif); font-size: 40px; letter-spacing: 4px; line-height: 1.15;
  background: linear-gradient(180deg, #fff8e3 10%, #ffd166 60%, #e8ae44);
  -webkit-background-clip: text; background-clip: text; color: transparent;
  filter: drop-shadow(0 4px 18px rgba(255, 190, 70, .35));
}
.li-sub { font-size: 13px; letter-spacing: 2px; color: #c5d4ea; }
.li-go {
  margin-top: 6px; font-family: var(--font-serif); font-size: 13px; letter-spacing: 6px; color: #ffd166;
  border: 1px solid rgba(255, 209, 102, .55); border-radius: 999px; padding: 5px 18px 5px 22px;
  animation: introGo 1s ease-in-out infinite;
}
@keyframes introCut {
  0% { opacity: 0; transform: scale(1.04); }
  12% { opacity: 1; transform: scale(1); }
  72% { opacity: 1; transform: scale(1); }
  100% { opacity: 0; transform: scale(1.05); visibility: hidden; }
}
@keyframes introGo { 0%, 100% { opacity: .7; } 50% { opacity: 1; } }

/* 成就解锁 toast */
.achv-toast {
  position: fixed; right: 22px; top: 86px; z-index: 900;
  display: flex; align-items: center; gap: 12px; overflow: hidden;
  padding: 11px 18px 11px 12px; border-radius: 14px;
  background: linear-gradient(120deg, rgba(26, 48, 88, .97), rgba(12, 26, 54, .97));
  border: 1px solid rgba(255, 209, 102, .55);
  box-shadow: 0 14px 36px rgba(0, 0, 0, .45), 0 0 24px rgba(255, 190, 70, .22);
}
.achv-icon {
  flex: none; width: 42px; height: 42px; border-radius: 12px; display: grid; place-items: center;
  font-size: 22px; background: linear-gradient(160deg, #ffe39a, #ffd166 60%, #eab54a);
  box-shadow: inset 0 0 0 2px rgba(36, 23, 5, .16);
  animation: achvIcon .6s cubic-bezier(.2, 1.6, .4, 1) both;
}
.achv-copy { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.achv-copy small { font-size: 9.5px; letter-spacing: 1.5px; color: #ffd166; }
.achv-copy b { font-family: var(--font-serif); font-size: 16px; color: #fff6de; letter-spacing: 1px; }
.achv-copy span { font-size: 11.5px; color: #b9c9e3; }
.achv-shine {
  position: absolute; inset: 0; width: 46%; pointer-events: none;
  background: linear-gradient(105deg, transparent, rgba(255, 230, 160, .22), transparent);
  animation: achvShine 1.5s ease .2s both;
}
@keyframes achvIcon { 0% { transform: scale(.3) rotate(-18deg); opacity: 0; } 100% { transform: scale(1) rotate(0); opacity: 1; } }
@keyframes achvShine { 0% { transform: translateX(-140%); } 100% { transform: translateX(320%); } }
.achv-enter-active { transition: transform .38s cubic-bezier(.2, 1.3, .4, 1), opacity .3s ease; }
.achv-leave-active { transition: transform .3s ease, opacity .25s ease; }
.achv-enter-from, .achv-leave-to { opacity: 0; transform: translateX(36px) scale(.96); }

/* 音效开关 */
.bq-track-right { display: inline-flex; align-items: center; gap: 10px; }
.sfx-toggle {
  display: inline-flex; align-items: center; gap: 5px; cursor: pointer;
  border: 1px solid rgba(255, 209, 102, .38); background: rgba(255, 209, 102, .1);
  color: #ffe2a0; font-size: 11px; line-height: 1; border-radius: 999px; padding: 5px 10px;
  transition: background .18s, border-color .18s, color .18s;
}
.sfx-toggle span { font-size: 12px; }
.sfx-toggle:hover { border-color: #ffd166; background: rgba(255, 209, 102, .2); }
.sfx-toggle.off { color: #93a8c8; border-color: rgba(160, 192, 232, .28); background: rgba(255, 255, 255, .05); }

/* 墨童陪练 */
.bq-coach {
  display: flex; align-items: center; gap: 10px; margin: -6px 0 14px;
  padding: 8px 14px 8px 10px; border-radius: 999px;
  background: rgba(255, 255, 255, .05); border: 1px solid rgba(160, 192, 232, .2);
}
.coach-face {
  position: relative; flex: none; width: 34px; height: 34px; border-radius: 50% 50% 50% 46%;
  background: radial-gradient(circle at 34% 28%, #fff8e3, #ffd166 55%, #d99a34);
  box-shadow: inset 0 -3px 6px rgba(120, 70, 10, .25), 0 2px 8px rgba(255, 190, 70, .3);
}
.coach-face::before {
  content: ''; position: absolute; left: 50%; top: -5px; width: 10px; height: 9px; transform: translateX(-50%);
  background: #1a2740; border-radius: 50% 50% 40% 40%;
}
.coach-face i { position: absolute; top: 13px; width: 4px; height: 5px; border-radius: 50%; background: #241705; }
.coach-face i:nth-child(1) { left: 9px; }
.coach-face i:nth-child(2) { right: 9px; }
.coach-face b {
  position: absolute; left: 50%; bottom: 8px; width: 9px; height: 5px; transform: translateX(-50%);
  border-bottom: 2px solid #241705; border-radius: 0 0 50% 50%;
}
.bq-coach p { margin: 0; font-size: 12.5px; line-height: 1.55; color: #c5d4ea; }
.bq-coach p b { color: #ffd166; font-family: var(--font-serif); letter-spacing: 1px; margin-right: 8px; }
.coach-enter-active, .coach-leave-active { transition: opacity .18s ease, transform .18s ease; }
.coach-enter-from { opacity: 0; transform: translateY(4px); }
.coach-leave-to { opacity: 0; transform: translateY(-4px); }

@media (max-width: 620px) {
  .li-title { font-size: 28px; }
  .achv-toast { left: 12px; right: 12px; top: 76px; padding: 9px 12px 9px 10px; }
  .achv-icon { width: 36px; height: 36px; font-size: 19px; }
  .bq-coach { border-radius: 14px; align-items: flex-start; padding: 8px 12px 8px 9px; }
  .coach-face { margin-top: 1px; }
  .bq-track-head { flex-wrap: wrap; row-gap: 6px; }
}

@media (max-width: 980px) {
  .origin-panel, .paint-panel, .apply-panel { grid-template-columns: 1fr; }
  .bq-dims { grid-template-columns: repeat(4, minmax(56px, 1fr)); width: 100%; }
  .spy-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 620px) {
  .bq-head { padding: 14px 16px; }
  .bq-crest { width: 48px; height: 48px; border-radius: 12px; }
  .bq-crest b { font-size: 20px; }
  .bq-id { align-items: flex-start; gap: 10px; }
  .bq-id h2 { font-size: 22px; }
  .bq-acts { grid-template-columns: repeat(2, 1fr); }
  .act-tab:not(:last-child)::after { display: none; }
  .act-copy small { white-space: normal; }
  .q-card { padding: 16px; }
  .btn { padding: 8px 14px; font-size: 13px; }
  .idea-grid { grid-template-columns: 1fr; }
  .match-board { grid-template-columns: 1fr; }
  .match-lines { display: none; }
  .im-combo { margin-left: 0; }
  .im-badge { display: none; }
  .act-cut { padding: 12px 24px; }
  .act-cut b { font-size: 24px; }
  .score-burst { top: 180px; }
}
</style>

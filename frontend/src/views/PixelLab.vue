<script setup>
/**
 * PixelLab —— 像素拼豆临摹工坊（引导版）
 * 新流程：先看示例学会怎么拼 → 搜索框 + 画作下拉选项 → 选一幅开始拼 → 随时可看教程
 * 保留：临摹/自由创作、墨阶+笔刷逐格点涂、底稿提示、评分、localStorage 最高分
 */
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PixelGrid from '@/components/PixelGrid.vue'
import PaletteBar from '@/components/PaletteBar.vue'
import StepGuide from '@/components/StepGuide.vue'
import ScoreRing from '@/components/ScoreRing.vue'
import OpeningTheater from '@/components/OpeningTheater.vue'
import { WORKS, INKS, BRUSHES, targetOf, sizeOf, scoreCells, brushTypeOf } from '@/data/pixelWorks'
import { knowledgeFor } from '@/data/brushKnowledge'
import { coachStroke, portraitOfWork } from '@/data/painterCoach'
import {
  playCoachCorrect, playCoachWrong, playTheaterClick,
  setTheaterAudioEnabled, unlockTheaterAudio
} from '@/utils/theaterAudio.js'

const route = useRoute()
const router = useRouter()

// ===== 阶段流转：example(示例) → search(搜索选画) → lab(绘制) =====
const stage = ref('example') // example | search | lab
const searchQuery = ref('')
const selectedId = ref(WORKS[0].id)
const workId = ref(WORKS[0].id) // 当前正在绘制/评分的作品 id
const showTutorial = ref(false)

function openTutorial() { showTutorial.value = true }
function closeTutorial() { showTutorial.value = false }

/** 示例成品：把第一幅画拼好的样子，作为"怎么拼"的直观演示 */
const exampleCells = computed(() => {
  const t = targetOf(WORKS[0].id)
  return t.map((row) => row.map((ink) => (ink ? { ink, brush: 'cun' } : null)))
})

/** 搜索框：按画名 / 作者 / 朝代 / 图式 / 难度 / 简介过滤 */
const filteredWorks = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return WORKS
  return WORKS.filter((w) =>
    [w.name, w.author, w.dynasty, w.brush, w.level, w.desc].some((v) =>
      String(v).toLowerCase().includes(q)
    )
  )
})
const pickedWork = computed(() => WORKS.find((w) => w.id === selectedId.value) || WORKS[0])

/** 输入联想：输入任意字即提示匹配到的画作（名称/作者/朝代/图式/难度/简介） */
const suggestions = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return []
  return filteredWorks.value.slice(0, 6)
})
/** 输入即提示的文案：告诉用户有哪些画 */
const hintText = computed(() => {
  const q = searchQuery.value.trim()
  if (!q) return ''
  const n = filteredWorks.value.length
  if (!n) return `没有找到和「${q}」相关的画，换个字试试`
  const names = suggestions.value.map((w) => w.name).join('、')
  return `找到 ${n} 幅：${names}${n > suggestions.value.length ? ' 等' : ''}`
})

function pickWork(id) {
  selectedId.value = id
  searchQuery.value = ''
}
function pickSuggestion(id) {
  pickWork(id)
}
function goSearch() {
  stage.value = 'search'
}
function rewatchExample() {
  stage.value = 'example'
}
function startChosenWork() {
  workId.value = selectedId.value || WORKS[0].id
  mode.value = 'copy'
  stage.value = 'lab'
  router.replace({ path: '/pixel-lab', query: { work: workId.value } })
  resetCanvas()
}

// ===== 全屏真人讲解剧场数据 =====
const theaterTarget = computed(() => targetOf(WORKS[0].id))
const theaterWorkName = computed(() => WORKS[0].name)

// ===== 原有绘制状态 =====
const mode = ref('copy') // copy | free
const ink = ref('3')
const brush = ref('cun')
const showGuide = ref(true)
const stepIndex = ref(0)
const evaluated = ref(false)
const cells = ref([])

// ===== 作者逐笔陪练状态 =====
const coachFeedback = ref(null)
const coachVoiceOn = ref(true)
const coachSfxOn = ref(true)
let coachSpeakToken = 0
let lastCoachAt = 0
let lastCellKey = ''

const work = computed(() => WORKS.find((w) => w.id === workId.value) || WORKS[0])
const knowledge = computed(() => knowledgeFor(work.value.brush))
const target = computed(() => (mode.value === 'copy' ? targetOf(workId.value) : []))
const gridSize = computed(() => (mode.value === 'copy' ? sizeOf(work.value) : { rows: 12, cols: 12 }))
const authorPortrait = computed(() => portraitOfWork(work.value))
const welcomeLine = computed(() =>
  `我是${work.value.dynasty}代${work.value.author}。这幅《${work.value.name}》以「${work.value.brush}」立骨，你落一笔，我便替你看一笔对不对。`
)
const defaultBrushTip = computed(() =>
  `本画主图式「${work.value.brush}」：${knowledge.value?.points?.[0] || '墨分五色，皴点染留白各有其用。'}`
)

function stopCoachSpeech() {
  coachSpeakToken++
  try { window.speechSynthesis?.cancel?.() } catch { /* 忽略浏览器差异 */ }
}
function speakCoach(fb) {
  if (!coachVoiceOn.value || typeof window === 'undefined' || !('speechSynthesis' in window)) return
  const token = ++coachSpeakToken
  try {
    window.speechSynthesis.cancel()
    const body = fb.ok
      ? fb.say
      : `${fb.say} ${fb.advice || ''} ${fb.brushTip ? '画笔用法：' + fb.brushTip : ''}`
    const text = [fb.title, body].filter(Boolean).join('。')
    const u = new SpeechSynthesisUtterance(text.trim())
    u.lang = 'zh-CN'
    u.rate = 1.04
    u.pitch = 0.96
    u.volume = 0.95
    const voices = window.speechSynthesis.getVoices?.() || []
    const zh = voices.filter((v) => /zh|cmn/i.test(v.lang))
    const calm = zh.find((v) => /yunxi|yunjian|kangkang|男|male|成人/i.test(v.name))
    if (calm || zh[0]) u.voice = calm || zh[0]
    u.onerror = () => { if (token === coachSpeakToken) { /* 保持文字点评可见 */ } }
    window.speechSynthesis.speak(u)
  } catch { /* 语音不可用时仍有文字与音效 */ }
}
function toggleCoachVoice() {
  unlockTheaterAudio()
  coachVoiceOn.value = !coachVoiceOn.value
  playTheaterClick()
  if (!coachVoiceOn.value) {
    stopCoachSpeech()
  } else {
    // 打开开关时立刻朗读作者当前这句话，确认已生效
    replayCoachVoice()
  }
}
function replayCoachVoice() {
  unlockTheaterAudio()
  if (!coachVoiceOn.value) {
    coachVoiceOn.value = true
    playTheaterClick()
  }
  const fb = coachFeedback.value
  if (fb) {
    speakCoach(fb)
  } else {
    speakCoach({ title: '', ok: true, say: welcomeLine.value })
  }
}
function toggleCoachSfx() {
  unlockTheaterAudio()
  coachSfxOn.value = !coachSfxOn.value
  setTheaterAudioEnabled(coachSfxOn.value)
  if (coachSfxOn.value) playTheaterClick()
}
function goMainHub() {
  stopCoachSpeech()
  try { window.speechSynthesis?.cancel?.() } catch { /* 忽略浏览器差异 */ }
  window.location.href = '../#hub'
}

/** 当前步骤建议的墨色/笔刷（点击步骤时同步到调色板） */
const activeStep = computed(() => work.value.steps?.[stepIndex.value] || null)
function applyStepHint() {
  const s = activeStep.value
  if (!s) return
  if (s.ink) ink.value = s.ink
  if (s.brush) brush.value = s.brush
}
function chooseStep(i) {
  stepIndex.value = i
  applyStepHint()
}

function blankCells(rows, cols) {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => null))
}
function resetCanvas() {
  const { rows, cols } = gridSize.value
  cells.value = blankCells(rows, cols)
  stepIndex.value = 0
  evaluated.value = false
  coachFeedback.value = null
  lastCellKey = ''
  stopCoachSpeech()
  if (mode.value === 'copy' && work.value.steps?.[0]) {
    const s = work.value.steps[0]
    if (s.ink) ink.value = s.ink
    if (s.brush) brush.value = s.brush
  }
}

function switchMode(m) {
  if (mode.value === m) return
  mode.value = m
  resetCanvas()
}
function selectWork(id) {
  workId.value = id
  selectedId.value = id
  mode.value = 'copy'
  stage.value = 'lab'
  router.replace({ path: '/pixel-lab', query: { work: id } })
  resetCanvas()
}

/** 上色：blank 笔刷=擦除，其余写入墨阶+笔刷；临摹模式下由作者逐笔点评 */
function paint(r, c) {
  if (!cells.value[r]) return
  evaluated.value = false
  const isErase = brush.value === 'blank'
  if (isErase) {
    cells.value[r][c] = null
  } else {
    cells.value[r][c] = { ink: Number(ink.value), brush: brush.value }
  }
  if (mode.value !== 'copy') return

  const now = Date.now()
  const key = `${r},${c},${ink.value},${brush.value}`
  if (key === lastCellKey && now - lastCoachAt < 600) return
  if (now - lastCoachAt < 130) return
  lastCellKey = key
  lastCoachAt = now
  unlockTheaterAudio()
  const fb = coachStroke({
    work: work.value, r, c, ink: ink.value, brush: brush.value,
    stepIndex: stepIndex.value, target: target.value, isErase
  })
  coachFeedback.value = fb
  if (coachSfxOn.value) {
    if (fb.ok) playCoachCorrect()
    else playCoachWrong()
  }
  speakCoach(fb)
}

/** 一键照作者说的改这一格 */
function applyCoachFix() {
  const fb = coachFeedback.value
  if (!fb || fb.ok) return
  const targetInk = fb.correctInk
  ink.value = targetInk || '3'
  brush.value = fb.correctBrush
  cells.value[fb.r][fb.c] = targetInk
    ? { ink: Number(targetInk), brush: fb.correctBrush }
    : null
  const inkLabel = INKS.find((i) => String(i.key) === String(targetInk))?.name || '留白'
  const brushLabel = BRUSHES.find((b) => b.key === fb.correctBrush)?.name || '留白'
  coachFeedback.value = {
    ...fb,
    ok: true,
    tone: 'good',
    title: '改对了，就是这个分寸',
    say: `好，这回用「${inkLabel}」配「${brushLabel}」，正合《${work.value.name}》的笔意。记住这个手感，下一笔自己试试。`
  }
  if (coachSfxOn.value) playCoachCorrect()
  speakCoach(coachFeedback.value)
}

function clearAll() {
  cells.value = blankCells(gridSize.value.rows, gridSize.value.cols)
  evaluated.value = false
  coachFeedback.value = null
  lastCellKey = ''
  stopCoachSpeech()
}

const result = computed(() => scoreCells(cells.value, workId.value, brushTypeOf(work.value)))
const filledCount = computed(() => result.value.filled)

/** 成绩持久化：每个作品保存最高分 */
const BEST_KEY = 'pixel-lab:best'
const bestMap = ref(readBest())
function readBest() {
  try { return JSON.parse(localStorage.getItem(BEST_KEY) || '{}') } catch { return {} }
}
function submit() {
  if (filledCount.value === 0) return
  evaluated.value = true
  const prev = bestMap.value[workId.value] || 0
  if (result.value.total > prev) {
    bestMap.value = { ...bestMap.value, [workId.value]: result.value.total }
    try { localStorage.setItem(BEST_KEY, JSON.stringify(bestMap.value)) } catch { /* 隐私模式忽略 */ }
  }
}
const isNewBest = computed(() => evaluated.value && result.value.total >= (bestMap.value[workId.value] || 0) && result.value.total > 0)

// 初始化：根据路由 query 指定作品与模式；带参数进入时跳过引导直接绘制
function initFromRoute() {
  const q = route.query
  if (q.mode === 'free') mode.value = 'free'
  if (q.work && WORKS.some((w) => w.id === q.work)) workId.value = q.work
  if (q.work || q.mode === 'free') {
    stage.value = 'lab'
    selectedId.value = workId.value
  }
}
initFromRoute()
watch(() => route.query, (q) => {
  if (q.mode === 'free' && mode.value !== 'free') {
    mode.value = 'free'
    stage.value = 'lab'
    resetCanvas()
  }
  if (q.work && WORKS.some((w) => w.id === q.work) && q.work !== workId.value) {
    workId.value = q.work
    selectedId.value = q.work
    mode.value = 'copy'
    stage.value = 'lab'
    resetCanvas()
  }
})
resetCanvas()
</script>

<template>
  <div class="page">
    <!-- 阶段二：绚烂全屏搜索选画 —— 搜索框 + 即时提示 + 画作下拉选项 -->
    <section v-if="stage === 'search'" class="lab-theater finder-theater">
      <div class="lab-bg" aria-hidden="true">
        <div class="lb-glow g1"></div>
        <div class="lb-glow g2"></div>
        <div class="lb-glow g3"></div>
        <div class="lb-mountains">
          <svg viewBox="0 0 1440 320" preserveAspectRatio="none">
            <path d="M0 260 Q160 170 320 225 T640 200 T960 230 T1280 185 T1440 220 L1440 320 L0 320 Z" fill="rgba(212,175,110,.06)" />
            <path d="M0 285 Q220 215 440 258 T880 245 T1440 265 L1440 320 L0 320 Z" fill="rgba(196,164,102,.09)" />
          </svg>
        </div>
        <span v-for="i in 16" :key="i" class="lb-sparkle" :style="{ '--x': ((i * 41) % 96) + '%', '--y': ((i * 59) % 90) + '%', '--d': (i % 5) + 's' }"></span>
      </div>

      <div class="lab-inner">
        <header class="lab-topbar">
          <div class="lt-brand">
            <span class="lt-seal">拼</span>
            <div>
              <b>像素拼豆 · 笔墨临摹工坊</b>
              <small>第二步 · 搜一幅你想拼的画，选好后由本画作者陪你逐笔拼</small>
            </div>
          </div>
          <div class="lt-actions">
            <button type="button" class="lt-btn lt-home-btn" @click="goMainHub" title="返回主关卡（主界面）">🏯 返回主关卡</button>
            <button type="button" class="lt-btn" @click="rewatchExample">重看开场教学</button>
            <button type="button" class="lt-btn" @click="openTutorial">不会拼？看教程</button>
          </div>
        </header>

        <div class="finder-hero">
          <div class="intro-eyebrow">✦ 第二步 · 搜一幅你想拼的画</div>
          <h2 class="intro-title">想拼什么？搜一搜，或下拉选一幅</h2>
          <p class="finder-lead">输入一个字即有提示 · 22 幅名画全部可拼 · 选好即进作者陪练课堂</p>
        </div>

        <div class="finder-card">
          <div class="search-row">
            <span class="search-icon" aria-hidden="true">⌕</span>
            <input
              v-model="searchQuery"
              type="text"
              class="search-input"
              placeholder="输入一个字试试，如：山、竹、倪瓒、米点皴"
              aria-label="搜索画作"
              autocomplete="off"
            />
            <button v-if="searchQuery" type="button" class="search-clear" @click="searchQuery = ''">清除</button>
          </div>

          <!-- 输入即提示：告诉用户有哪些画 -->
          <div v-if="searchQuery" class="search-hint" :class="{ 'is-empty': !filteredWorks.length }">
            <span class="hint-label">提示</span>
            <span>{{ hintText }}</span>
          </div>
          <div v-if="suggestions.length" class="suggest-chips">
            <button
              v-for="s in suggestions"
              :key="s.id"
              type="button"
              class="suggest-chip"
              @click="pickSuggestion(s.id)"
            >{{ s.name }} <em>{{ s.author }}</em></button>
          </div>

          <div class="picker-head">
            <span>可选画作（{{ filteredWorks.length }}）</span>
            <span class="picker-hint">点选一幅，再点开始拼</span>
          </div>

          <!-- 画作下拉选项列表 -->
          <div class="work-options" role="listbox" aria-label="画作选项">
            <button
              v-for="w in filteredWorks"
              :key="w.id"
              type="button"
              role="option"
              :aria-selected="w.id === selectedId"
              class="work-option"
              :class="{ active: w.id === selectedId }"
              @click="pickWork(w.id)"
            >
              <span class="wo-check">{{ w.id === selectedId ? '✓' : '' }}</span>
              <span class="wo-main">
                <b class="wo-name">{{ w.name }}</b>
                <span class="wo-meta">{{ w.dynasty }} · {{ w.author }} · {{ w.brush }}</span>
              </span>
              <span class="wo-level">{{ w.level }}</span>
              <span v-if="bestMap[w.id]" class="wo-score">{{ bestMap[w.id] }}分</span>
            </button>
            <p v-if="!filteredWorks.length" class="no-result">没找到这幅画，换个关键词试试，或点下方按钮看教程。</p>
          </div>

          <div class="finder-footer">
            <button type="button" class="primary-btn" :disabled="!filteredWorks.length" @click="startChosenWork">
              就用《{{ pickedWork.name }}》，开始拼 →
            </button>
            <button type="button" class="text-btn" @click="openTutorial">不会拼？看教程</button>
            <button type="button" class="text-btn" @click="rewatchExample">返回看示例</button>
          </div>
        </div>
      </div>
    </section>

    <!-- 阶段三：绚烂全屏绘制舞台 + 左侧画作作者逐笔陪练 -->
    <div v-else-if="stage === 'lab'" class="lab lab-theater" :class="{ 'free-mode': mode === 'free' }" @pointerdown="unlockTheaterAudio">
      <div class="lab-bg" aria-hidden="true">
        <div class="lb-glow g1"></div>
        <div class="lb-glow g2"></div>
        <div class="lb-glow g3"></div>
        <div class="lb-mountains">
          <svg viewBox="0 0 1440 320" preserveAspectRatio="none">
            <path d="M0 260 Q160 170 320 225 T640 200 T960 230 T1280 185 T1440 220 L1440 320 L0 320 Z" fill="rgba(212,175,110,.06)" />
            <path d="M0 285 Q220 215 440 258 T880 245 T1440 265 L1440 320 L0 320 Z" fill="rgba(196,164,102,.09)" />
          </svg>
        </div>
        <span v-for="i in 16" :key="i" class="lb-sparkle" :style="{ '--x': ((i * 41) % 96) + '%', '--y': ((i * 59) % 90) + '%', '--d': (i % 5) + 's' }"></span>
      </div>

      <div class="lab-inner">
        <header class="lab-topbar">
          <div class="lt-brand">
            <span class="lt-seal">拼</span>
            <div>
              <b>{{ mode === 'copy' ? `临摹 · ${work.name}` : '自由创作 · 拼豆工坊' }}</b>
              <small>{{ mode === 'copy' ? `${work.dynasty} · ${work.author} · 主图式 ${work.brush} · 你落一笔，作者点评一笔` : '随心落笔，不计对错' }}</small>
            </div>
          </div>
          <div class="lt-actions">
            <button type="button" class="lt-btn lt-home-btn" @click="goMainHub" title="返回主关卡（主界面）">🏯 返回主关卡</button>
            <button type="button" class="lt-btn" @click="rewatchExample">重看示例</button>
            <button type="button" class="lt-btn" @click="openTutorial">不会拼？看教程</button>
            <button type="button" class="lt-btn" :title="coachVoiceOn ? '关闭作者语音朗读' : '开启作者语音朗读'" @click="toggleCoachVoice">
              {{ coachVoiceOn ? '🗣 作者语音朗读 开' : '🔇 作者语音朗读 关' }}
            </button>
            <button type="button" class="lt-btn" :title="coachSfxOn ? '关闭音效' : '开启音效'" @click="toggleCoachSfx">
              {{ coachSfxOn ? '🎵 音效开' : '🔕 音效关' }}
            </button>
          </div>
        </header>

        <div class="lab-navrow">
          <div class="mode-switch" role="tablist" aria-label="模式切换">
            <button type="button" role="tab" :aria-selected="mode === 'copy'" :class="{ active: mode === 'copy' }" @click="switchMode('copy')">临摹名画</button>
            <button type="button" role="tab" :aria-selected="mode === 'free'" :class="{ active: mode === 'free' }" @click="switchMode('free')">自由创作</button>
          </div>

          <!-- 作品选择（临摹模式） -->
          <div v-if="mode === 'copy'" class="work-picker" role="group" aria-label="切换临摹作品">
            <button
              v-for="w in WORKS"
              :key="w.id"
              type="button"
              class="work-chip"
              :class="{ active: w.id === workId }"
              @click="selectWork(w.id)"
            >
              <span class="wc-name">{{ w.name }}</span>
              <span class="wc-meta">{{ w.author }} · {{ w.brush }}</span>
              <span v-if="bestMap[w.id]" class="wc-score">{{ bestMap[w.id] }}分</span>
            </button>
            <button type="button" class="gallery-link" @click="goSearch">换一幅画 →</button>
          </div>
        </div>

        <div class="lab-grid">
          <!-- 左：这幅画的作者，逐笔陪练 -->
          <aside class="coach-col">
            <div class="coach-card">
              <div class="coach-head">
                <span class="ch-live"></span>
                <b>作者亲自陪练</b>
                <button
                  type="button"
                  class="ch-voice-btn"
                  :class="{ on: coachVoiceOn }"
                  :aria-pressed="coachVoiceOn"
                  :title="coachVoiceOn ? '关闭作者语音朗读' : '开启作者语音朗读'"
                  @click="toggleCoachVoice"
                >{{ coachVoiceOn ? '🔊 语音朗读 开' : '🔇 语音朗读 关' }}</button>
              </div>
              <div class="coach-portrait" :class="{ reacting: !!coachFeedback }">
                <div class="cp-halo"></div>
                <img :src="authorPortrait" :alt="work.author + '肖像'" />
                <div class="cp-nameplate">
                  <b>{{ work.author }}</b>
                  <span>{{ work.dynasty }}代 · 本画作者</span>
                </div>
              </div>

              <div v-if="mode === 'copy'" class="coach-bubble" :class="'tone-' + (coachFeedback?.tone || 'idle')">
                <div class="cb-head">
                  <span class="cb-status">{{ coachFeedback ? (coachFeedback.ok ? '✓ 这一笔对了' : '✗ 这一笔需改') : '等你落第一笔' }}</span>
                  <b>{{ coachFeedback?.title || `我是${work.author}` }}</b>
                </div>
                <p class="cb-say">{{ coachFeedback?.say || welcomeLine }}</p>

                <div v-if="coachFeedback && !coachFeedback.ok" class="cb-advice">
                  <b>✓ 正确画法</b>
                  <p>{{ coachFeedback.advice }}</p>
                </div>
                <div class="cb-brush">
                  <b>✎ 这些画笔怎么用</b>
                  <p>{{ coachFeedback?.brushTip || defaultBrushTip }}</p>
                </div>
                <div class="cb-actions">
                  <button v-if="coachFeedback && !coachFeedback.ok" type="button" class="cb-fix" @click="applyCoachFix">
                    按作者说的改这一格 →
                  </button>
                  <button type="button" class="cb-replay" @click="replayCoachVoice">↻ 重听作者这句话</button>
                </div>
              </div>
              <div v-else class="coach-bubble tone-idle">
                <div class="cb-head"><b>自由创作</b></div>
                <p class="cb-say">不设底稿、不计对错。试试用「皴」写山石、「点」作苔痕、「染」分层次、「留白」作云雾流水。</p>
                <div class="cb-brush"><b>✎ 画笔用法</b><p>{{ defaultBrushTip }}</p></div>
                <div class="cb-actions">
                  <button type="button" class="cb-replay" @click="replayCoachVoice">↻ 重听作者这句话</button>
                </div>
              </div>
            </div>
          </aside>

          <!-- 中：宣纸大画板 + 调色板 -->
          <section class="canvas-col">
            <div class="canvas-card">
              <div class="canvas-title">
                <h2>{{ mode === 'copy' ? work.name : '我的创作' }}</h2>
                <span class="canvas-tag">{{ mode === 'copy' ? `${work.author} · ${work.dynasty} · 主图式 ${work.brush}` : '随心落笔，不计对错' }}</span>
              </div>

              <PixelGrid
                :cells="cells"
                :target="target"
                :ink="ink"
                :brush="brush"
                :show-guide="showGuide && mode === 'copy'"
                @paint="paint"
              />

              <div class="canvas-tools">
                <label v-if="mode === 'copy'" class="toggle">
                  <input type="checkbox" v-model="showGuide" /> 显示底稿提示（不会拼就开着）
                </label>
                <span v-else class="toggle-note">自由模式无底稿</span>
                <button type="button" class="tool-btn" @click="clearAll">清空画布</button>
              </div>
            </div>

            <PaletteBar v-model:ink="ink" v-model:brush="brush" class="palette-slot" />
          </section>

          <!-- 右：步骤 + 评分 + 知识 -->
          <aside class="side-col">
            <template v-if="mode === 'copy'">
              <section class="panel">
                <h3 class="panel-title">临摹步骤 <span>点击可切换并取用笔墨</span></h3>
                <StepGuide :steps="work.steps" :current="stepIndex" @update:current="chooseStep" />
              </section>

              <section class="panel">
                <div class="score-head">
                  <h3 class="panel-title">匹配度评分</h3>
                  <button type="button" class="submit-btn" :disabled="filledCount === 0" @click="submit">
                    {{ evaluated ? '重新评分' : '完成临摹 · 评分' }}
                  </button>
                </div>
                <ScoreRing
                  :total="evaluated ? result.total : 0"
                  :shape="evaluated ? result.shape : 0"
                  :brush="evaluated ? result.brush : 0"
                  :filled="filledCount"
                />
                <p v-if="evaluated && isNewBest" class="best-tip">🏆 刷新了这幅画的最高分！</p>
                <p v-else-if="evaluated" class="best-tip muted">历史最佳 {{ bestMap[workId] || 0 }} 分，再接再厉</p>
              </section>

              <section class="panel tip-panel">
                <h3 class="panel-title">不会拼？看这里</h3>
                <p>跟着上面的「临摹步骤」一步步来，并勾选「显示底稿提示」，照着淡色底稿点涂即可。</p>
                <button type="button" class="text-btn" @click="openTutorial">打开完整教程 →</button>
              </section>
            </template>

            <section v-else class="panel intro-panel">
              <h3 class="panel-title">自由创作说明</h3>
              <p>不设底稿、不计对错。选墨色与图式笔刷，在网格上自由落笔，拼出你心中的山水意境。</p>
              <p>试试用「皴」表现山石、「点」作苔痕、「染」分层次、「留白」作云雾流水。</p>
              <div class="free-stat">已落笔 <b>{{ filledCount }}</b> 格</div>
            </section>

            <!-- 图式知识（两模式通用） -->
            <section v-if="mode === 'copy'" class="panel knowledge-panel">
              <h3 class="panel-title">图式知识 · {{ knowledge.type }}</h3>
              <p class="k-line"><b>代表画家：</b>{{ knowledge.masters }}</p>
              <p class="k-line"><b>典型作品：</b>{{ knowledge.works }}</p>
              <p class="k-line"><b>源流：</b>{{ knowledge.origin }}</p>
              <ul class="k-points"><li v-for="(pt, i) in knowledge.points" :key="i">{{ pt }}</li></ul>
            </section>
          </aside>
        </div>
      </div>
    </div>

    <!-- 全屏真人讲解开场教学（第一眼就是大页面） -->
    <OpeningTheater
      v-if="stage === 'example' && !showTutorial"
      variant="intro"
      :cells="exampleCells"
      :target="theaterTarget"
      :work-name="theaterWorkName"
      @finish="goSearch"
      @close="goSearch"
    />

    <!-- 全屏真人讲解教学（点「不会拼？看教程」，同样是大页面） -->
    <OpeningTheater
      v-if="showTutorial"
      variant="tutorial"
      :cells="exampleCells"
      :target="theaterTarget"
      :work-name="theaterWorkName"
      @finish="closeTutorial"
      @close="closeTutorial"
    />
  </div>
</template>

<style scoped>
.page { max-width: var(--page-max); margin: 0 auto; padding: 0 20px 60px; }
.page-head {
  display: flex; align-items: flex-end; justify-content: space-between;
  gap: 16px; flex-wrap: wrap; margin: 28px 0 20px;
}
.page-title { font-family: var(--font-serif); font-size: 30px; margin: 0 0 8px; }
.page-subtitle { margin: 0; font-size: 14px; color: var(--color-muted); }
.head-actions { display: flex; gap: 10px; align-items: center; }
.help-btn {
  padding: 8px 16px; font-size: 13px; color: #fff; background: var(--color-accent);
  border: none; border-radius: 999px; cursor: pointer; font-weight: 600;
}
.ghost-btn {
  padding: 7px 14px; font-size: 13px; color: var(--color-accent); background: transparent;
  border: 1px solid var(--color-accent); border-radius: 999px; cursor: pointer;
}

/* ===== 通用引导卡片 ===== */
.intro-card, .finder-card {
  border: 1px solid var(--color-line); border-radius: var(--radius-lg);
  background: var(--color-paper); padding: 28px 30px;
}
.intro-eyebrow { font-size: 12px; letter-spacing: 2px; color: var(--color-accent); font-weight: 600; }
.intro-title { font-family: var(--font-serif); font-size: 24px; margin: 8px 0 6px; }
.intro-lead { font-size: 14px; color: var(--color-muted); margin: 0 0 22px; }

/* 搜索选画 */
.search-row { display: flex; align-items: center; gap: 8px; margin: 16px 0 20px; position: relative; }
.search-icon { position: absolute; left: 14px; font-size: 20px; color: var(--color-muted); }
.search-input {
  flex: 1; padding: 12px 14px 12px 42px; font-size: 14px; color: var(--color-ink);
  background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md);
  outline: none;
}
.search-input:focus { border-color: var(--color-accent); box-shadow: 0 0 0 2px rgba(140, 75, 62, 0.12); }
.search-clear {
  padding: 8px 12px; font-size: 12px; color: var(--color-muted); background: transparent;
  border: 1px solid var(--color-line); border-radius: var(--radius-sm); cursor: pointer;
}
.search-hint { display: flex; align-items: center; gap: 8px; margin: -8px 0 12px; padding: 9px 12px; font-size: 13px; line-height: 1.6; color: var(--color-ink-light); background: #f4efe4; border: 1px solid var(--color-line); border-radius: var(--radius-sm); }
.search-hint .hint-label { flex: 0 0 auto; font-size: 11px; font-weight: 700; color: #fff; background: var(--color-accent); padding: 2px 7px; border-radius: 999px; }
.search-hint.is-empty { color: #9c4b3e; background: #f9ece9; }
.suggest-chips { display: flex; flex-wrap: wrap; gap: 7px; margin: 0 0 14px; }
.suggest-chip { font-size: 12px; padding: 5px 11px; border: 1px solid var(--color-accent); color: var(--color-accent); background: #fff; border-radius: 999px; cursor: pointer; transition: background .15s ease; }
.suggest-chip:hover { background: var(--color-accent); color: #fff; }
.suggest-chip em { font-style: normal; opacity: .7; margin-left: 3px; }

.picker-head {
  display: flex; justify-content: space-between; font-size: 13px; font-weight: 600;
  color: var(--color-ink); margin-bottom: 10px;
}
.picker-hint { font-weight: 400; color: var(--color-muted); }
.work-options { display: flex; flex-direction: column; gap: 8px; max-height: 340px; overflow-y: auto; }
.work-option {
  display: flex; align-items: center; gap: 12px; width: 100%; text-align: left;
  padding: 11px 14px; background: var(--color-card); border: 1px solid var(--color-line);
  border-radius: var(--radius-md); cursor: pointer;
}
.work-option:hover { border-color: var(--color-accent); }
.work-option.active { border-color: var(--color-accent); box-shadow: 0 0 0 1px var(--color-accent) inset; }
.wo-check { width: 18px; color: var(--color-accent); font-weight: 700; flex: 0 0 18px; }
.wo-main { display: flex; flex-direction: column; gap: 2px; flex: 1; min-width: 0; }
.wo-name { font-family: var(--font-serif); font-size: 15px; }
.wo-meta { font-size: 11px; color: var(--color-muted); }
.wo-level { font-size: 11px; color: var(--color-ink-light); border: 1px solid var(--color-line); border-radius: 999px; padding: 2px 9px; }
.wo-score { font-size: 11px; color: #fff; background: var(--color-accent); border-radius: 999px; padding: 2px 9px; }
.no-result { font-size: 13px; color: var(--color-muted); padding: 12px 0; }
.finder-footer { display: flex; align-items: center; gap: 18px; margin-top: 22px; flex-wrap: wrap; }

/* 按钮 */
.primary-btn {
  padding: 11px 22px; font-size: 14px; color: #fff; background: var(--color-accent);
  border: none; border-radius: var(--radius-sm); cursor: pointer; font-weight: 600;
}
.primary-btn:hover { filter: brightness(1.06); }
.primary-btn:disabled { background: var(--color-line); color: var(--color-muted); cursor: not-allowed; }
.text-btn { padding: 6px 4px; font-size: 13px; color: var(--color-accent); background: transparent; border: none; cursor: pointer; }
.text-btn:hover { text-decoration: underline; }

/* ===== 绘制区 ===== */
.mode-switch {
  display: flex; border: 1px solid var(--color-line); border-radius: 999px;
  padding: 3px; background: var(--color-card); width: fit-content; margin-bottom: 18px;
}
.mode-switch button {
  padding: 7px 18px; border: none; border-radius: 999px; background: transparent;
  cursor: pointer; font-size: 13px; color: var(--color-ink-light);
}
.mode-switch button.active { background: var(--color-accent); color: #fff; font-weight: 600; }

.work-picker { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-bottom: 20px; }
.work-chip {
  position: relative; display: flex; flex-direction: column; gap: 3px;
  padding: 9px 14px; border: 1px solid var(--color-line); border-radius: var(--radius-md);
  background: var(--color-card); cursor: pointer; text-align: left;
}
.work-chip:hover { border-color: var(--color-accent); }
.work-chip.active { border-color: var(--color-accent); box-shadow: 0 0 0 1px var(--color-accent) inset; }
.wc-name { font-family: var(--font-serif); font-size: 15px; font-weight: 600; }
.wc-meta { font-size: 11px; color: var(--color-muted); }
.wc-score { position: absolute; top: -8px; right: -6px; padding: 1px 7px; border-radius: 999px; background: var(--color-accent); color: #fff; font-size: 10px; }
.gallery-link { margin-left: auto; font-size: 13px; color: var(--color-accent); background: transparent; border: none; cursor: pointer; }
.gallery-link:hover { text-decoration: underline; }

.lab-grid { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(300px, 1fr); gap: 24px; align-items: start; }
.canvas-col { min-width: 0; display: flex; flex-direction: column; gap: 16px; }
.canvas-card { padding: 18px; border: 1px solid var(--color-line); border-radius: var(--radius-lg); background: var(--color-paper); }
.canvas-title { display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap; margin-bottom: 14px; }
.canvas-title h2 { font-family: var(--font-serif); font-size: 20px; margin: 0; }
.canvas-tag { font-size: 12px; color: var(--color-muted); }
.canvas-tools { display: flex; align-items: center; justify-content: space-between; margin-top: 12px; gap: 12px; }
.toggle { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--color-ink-light); cursor: pointer; }
.toggle input { accent-color: var(--color-accent); }
.toggle-note { font-size: 12px; color: var(--color-muted); }
.tool-btn { padding: 5px 14px; font-size: 12px; color: var(--color-ink-light); background: transparent; border: 1px solid var(--color-line); border-radius: var(--radius-sm); cursor: pointer; }
.tool-btn:hover { color: var(--color-accent); border-color: var(--color-accent); }
.palette-slot { width: 100%; }

.side-col { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
.panel { padding: 16px 18px; border: 1px solid var(--color-line); border-radius: var(--radius-md); background: var(--color-card); }
.panel-title { font-family: var(--font-serif); font-size: 15px; margin: 0 0 14px; color: var(--color-accent); }
.panel-title span { font-family: var(--font-sans); font-size: 11px; font-weight: 400; color: var(--color-muted); margin-left: 6px; }
.score-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.submit-btn { padding: 6px 14px; font-size: 12px; color: #fff; background: var(--color-accent); border: none; border-radius: var(--radius-sm); cursor: pointer; }
.submit-btn:disabled { background: var(--color-line); color: var(--color-muted); cursor: not-allowed; }
.best-tip { margin: 12px 0 0; font-size: 12px; color: var(--color-accent); }
.best-tip.muted { color: var(--color-muted); }
.tip-panel p { font-size: 12px; line-height: 1.7; color: var(--color-ink-light); margin: 0 0 8px; }
.intro-panel p { font-size: 13px; line-height: 1.8; color: var(--color-ink-light); margin: 0 0 8px; }
.free-stat { margin-top: 12px; font-size: 13px; color: var(--color-muted); }
.free-stat b { color: var(--color-accent); font-size: 18px; }
.knowledge-panel .k-line { font-size: 12px; line-height: 1.7; color: var(--color-ink-light); margin: 0 0 6px; }
.knowledge-panel .k-line b { color: var(--color-ink); }
.k-points { margin: 8px 0 0; padding-left: 18px; }
.k-points li { font-size: 12px; line-height: 1.8; color: var(--color-ink-light); }

/* ===== 绚烂绘制舞台：与开场剧场统一的墨夜鎏金视觉 ===== */
.lab-theater {
  --color-card: rgba(255, 250, 238, .08);
  --color-paper: rgba(255, 250, 238, .09);
  --color-line: rgba(243, 215, 155, .26);
  --color-ink: #f7efe0;
  --color-ink-light: #e9dec8;
  --color-muted: rgba(247, 239, 224, .6);
  --color-accent: #f3d79b;
  position: fixed; inset: 0; z-index: 150;
  min-height: 100vh;
  padding-bottom: 44px;
  color: #f7efe0;
  background: radial-gradient(ellipse at 18% 10%, #2d2a35 0%, #191a22 46%, #0f1118 100%);
  overflow-y: auto; overflow-x: hidden;
  font-family: var(--font-sans, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif);
}
.lab-bg { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
.lb-glow { position: absolute; border-radius: 50%; filter: blur(72px); opacity: .48; animation: thFloat 14s ease-in-out infinite; }
.lb-glow.g1 { width: 540px; height: 540px; left: -140px; top: -160px; background: radial-gradient(circle, rgba(214,165,92,.38), transparent 70%); }
.lb-glow.g2 { width: 600px; height: 600px; right: -150px; bottom: -200px; background: radial-gradient(circle, rgba(164,86,66,.3), transparent 70%); animation-delay: -5s; }
.lb-glow.g3 { width: 420px; height: 420px; right: 16%; top: 2%; background: radial-gradient(circle, rgba(96,132,138,.24), transparent 70%); animation-delay: -9s; }
.lb-mountains { position: absolute; left: 0; right: 0; bottom: 0; height: 32vh; }
.lb-mountains svg { width: 100%; height: 100%; }
.lb-sparkle {
  position: absolute; left: var(--x); top: var(--y); width: 3px; height: 3px; border-radius: 50%;
  background: #f3d79b; box-shadow: 0 0 10px #f3d79b; opacity: .2;
  animation: thTwinkle var(--d) ease-in-out infinite;
}
@keyframes thFloat { 0%,100% { transform: translate(0,0); } 50% { transform: translate(28px,-22px); } }
@keyframes thTwinkle { 0%,100% { opacity: .12; transform: scale(.7); } 50% { opacity: .85; transform: scale(1.6); } }

.lab-inner { position: relative; z-index: 1; max-width: 1520px; margin: 0 auto; padding: 0 34px; }
.lab-topbar {
  display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap;
  padding: 16px 0 14px; border-bottom: 1px solid rgba(243,215,155,.16);
}
.lt-brand { display: flex; align-items: center; gap: 14px; }
.lt-seal {
  width: 40px; height: 40px; display: grid; place-items: center; flex: none;
  font-family: var(--font-serif, serif); font-size: 21px; color: #fff;
  background: linear-gradient(145deg, #c0533c, #8c3728); border-radius: 8px;
  box-shadow: 0 4px 16px rgba(192,83,60,.4);
}
.lt-brand b { display: block; font-family: var(--font-serif, serif); font-size: 18px; letter-spacing: 1px; color: #f6e7c8; }
.lt-brand small { display: block; font-size: 12px; color: rgba(247,239,224,.6); margin-top: 2px; }
.lt-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.lt-btn {
  padding: 7px 14px; font-size: 12px; color: #f3e4c8; cursor: pointer;
  background: rgba(255,255,255,.07); border: 1px solid rgba(243,215,155,.28); border-radius: 999px;
}
.lt-btn:hover { background: rgba(243,215,155,.18); }
.lt-home-btn {
  color: #231a12; font-weight: 600;
  background: linear-gradient(120deg, #f3d79b, #d6a55c);
  border-color: #f3d79b; box-shadow: 0 4px 16px rgba(214,165,92,.26);
}
.lt-home-btn:hover { background: linear-gradient(120deg, #fbe4b3, #e2b56e); }

.lab-navrow { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; padding: 16px 0 18px; }
.lab-navrow .work-picker {
  margin-bottom: 0; flex: 1; min-width: 0;
  flex-wrap: nowrap; overflow-x: auto; padding-bottom: 4px;
  scrollbar-width: thin; scrollbar-color: rgba(243,215,155,.35) transparent;
}
.lab-navrow .work-chip { flex: 0 0 auto; }
.lab-theater .mode-switch { margin-bottom: 0; background: rgba(255,255,255,.06); border: 1px solid rgba(243,215,155,.22); }
.lab-theater .mode-switch button.active { background: linear-gradient(120deg, #f3d79b, #d6a55c); color: #231a12; }
.lab-theater .work-chip { background: rgba(255,250,238,.07); }
.lab-theater .work-chip.active { background: rgba(243,215,155,.16); box-shadow: 0 0 0 1px #f3d79b inset; }
.lab-theater .wc-score { background: #c0533c; color: #fff; }
.lab-theater .canvas-card {
  background: linear-gradient(160deg, rgba(255,250,238,.11), rgba(255,250,238,.04));
  border-color: rgba(243,215,155,.3);
  box-shadow: 0 18px 50px rgba(0,0,0,.35), 0 0 40px rgba(243,215,155,.06);
}
.lab-theater .canvas-title h2 { color: #fff8ea; }
.lab-theater .panel { background: rgba(255,250,238,.07); border-color: rgba(243,215,155,.24); backdrop-filter: blur(8px); }
.lab-theater .palette-slot :deep(.ink.active),
.lab-theater .palette-slot :deep(.brush.active) { background: rgba(243,215,155,.22); color: #f6e7c8; }
.lab-theater .palette-slot :deep(.group h4) { color: #f3d79b; }
.lab-theater .submit-btn { color: #231a12; background: linear-gradient(120deg, #f3d79b, #d6a55c); }
.lab-theater .submit-btn:disabled { background: rgba(243,215,155,.15); color: rgba(247,239,224,.4); }
.lab-theater .text-btn { color: #f3d79b; }
.lab-theater :deep(.step.active .step-btn) { background: rgba(243,215,155,.18); }
.lab-theater :deep(.step.done .step-btn) { background: rgba(255,250,238,.06); }
.lab-theater :deep(.step.active .dot) { color: #231a12; }

/* ===== 绚烂全屏搜索选画舞台 ===== */
.finder-hero { padding: 30px 0 20px; text-align: center; }
.finder-hero .intro-eyebrow {
  font-size: 13px; letter-spacing: 4px; color: #f3d79b;
  text-shadow: 0 0 18px rgba(243,215,155,.45);
}
.finder-hero .intro-title {
  font-size: clamp(28px, 3.4vw, 42px); margin: 12px 0 8px; letter-spacing: 2px;
  background: linear-gradient(120deg, #fff8ea 10%, #f3d79b 52%, #d6a55c 90%);
  -webkit-background-clip: text; background-clip: text; color: transparent;
  filter: drop-shadow(0 4px 18px rgba(243,215,155,.18));
}
.finder-lead { margin: 0; font-size: 13px; letter-spacing: 1px; color: rgba(247,239,224,.66); }
.finder-theater .finder-card {
  max-width: 960px; margin: 0 auto 44px; padding: 28px 34px;
  border-radius: 20px;
  background: linear-gradient(160deg, rgba(255,250,238,.11), rgba(255,250,238,.045));
  border: 1px solid rgba(243,215,155,.34);
  box-shadow: 0 24px 70px rgba(0,0,0,.42), 0 0 50px rgba(243,215,155,.08), inset 0 1px 0 rgba(255,248,234,.12);
  backdrop-filter: blur(12px);
  animation: thBubbleIn .45s cubic-bezier(.2,.9,.3,1) both;
}
.finder-theater .search-row { margin: 0 0 16px; }
.finder-theater .search-icon { left: 18px; color: #f3d79b; text-shadow: 0 0 10px rgba(243,215,155,.55); }
.finder-theater .search-input {
  padding: 15px 18px 15px 48px; font-size: 15px; color: #fff8ea;
  background: rgba(15,14,20,.52); border: 1px solid rgba(243,215,155,.34); border-radius: 14px;
  transition: border-color .2s ease, box-shadow .2s ease;
}
.finder-theater .search-input::placeholder { color: rgba(247,239,224,.42); }
.finder-theater .search-input:focus {
  border-color: #f3d79b; box-shadow: 0 0 0 3px rgba(243,215,155,.16), 0 0 28px rgba(243,215,155,.15);
}
.finder-theater .search-clear {
  padding: 10px 16px; font-size: 12px; color: #f3d79b;
  background: rgba(243,215,155,.08); border: 1px solid rgba(243,215,155,.32); border-radius: 999px;
}
.finder-theater .search-clear:hover { background: rgba(243,215,155,.18); }
.finder-theater .search-hint {
  margin: 0 0 12px; padding: 10px 14px; font-size: 13px; color: #fbf5e8;
  background: rgba(243,215,155,.1); border: 1px solid rgba(243,215,155,.3); border-radius: 12px;
}
.finder-theater .search-hint .hint-label {
  color: #231a12; background: linear-gradient(120deg, #f3d79b, #d6a55c);
}
.finder-theater .search-hint.is-empty { background: rgba(192,83,60,.16); border-color: rgba(224,109,82,.45); color: #ffd3c4; }
.finder-theater .suggest-chips { gap: 8px; margin-bottom: 18px; }
.finder-theater .suggest-chip {
  font-size: 12px; padding: 6px 13px; color: #f3d79b;
  background: rgba(243,215,155,.08); border: 1px solid rgba(243,215,155,.38); border-radius: 999px;
}
.finder-theater .suggest-chip:hover {
  color: #231a12; background: linear-gradient(120deg, #f3d79b, #d6a55c);
  box-shadow: 0 4px 16px rgba(243,215,155,.25);
}
.finder-theater .picker-head { color: #f6e7c8; font-size: 14px; margin: 4px 0 12px; }
.finder-theater .picker-hint { color: rgba(247,239,224,.55); }
.finder-theater .work-options {
  gap: 10px; max-height: min(46vh, 440px); padding-right: 6px;
  scrollbar-width: thin; scrollbar-color: rgba(243,215,155,.45) transparent;
}
.finder-theater .work-option {
  padding: 13px 16px; border-radius: 13px;
  background: rgba(255,250,238,.06); border: 1px solid rgba(243,215,155,.2);
  transition: transform .2s ease, border-color .2s ease, box-shadow .2s ease, background .2s ease;
}
.finder-theater .work-option:hover {
  transform: translateX(4px); border-color: rgba(243,215,155,.55);
  background: rgba(243,215,155,.1);
}
.finder-theater .work-option.active {
  border-color: #f3d79b; background: linear-gradient(95deg, rgba(243,215,155,.2), rgba(243,215,155,.06));
  box-shadow: 0 0 0 1px rgba(243,215,155,.5) inset, 0 8px 26px rgba(0,0,0,.25), 0 0 20px rgba(243,215,155,.12);
}
.finder-theater .wo-check {
  width: 24px; height: 24px; display: grid; place-items: center; flex: 0 0 24px;
  border-radius: 50%; color: #231a12; font-size: 13px; font-weight: 700;
  background: linear-gradient(120deg, #f3d79b, #d6a55c);
}
.finder-theater .work-option:not(.active) .wo-check {
  background: transparent; border: 1px solid rgba(243,215,155,.28);
}
.finder-theater .wo-name { font-size: 16px; color: #fff8ea; }
.finder-theater .wo-meta { color: rgba(247,239,224,.58); }
.finder-theater .wo-level { color: #f3d79b; border-color: rgba(243,215,155,.36); background: rgba(243,215,155,.06); }
.finder-theater .wo-score { color: #fff; background: linear-gradient(120deg, #c0533c, #8c3728); }
.finder-theater .no-result { color: rgba(247,239,224,.6); }
.finder-theater .finder-footer { gap: 18px; margin-top: 22px; padding-top: 20px; border-top: 1px dashed rgba(243,215,155,.22); }
.finder-theater .primary-btn {
  padding: 13px 28px; font-size: 15px; letter-spacing: 1px; color: #231a12;
  background: linear-gradient(120deg, #f3d79b, #d6a55c); border-radius: 999px;
  box-shadow: 0 8px 26px rgba(214,165,92,.3);
}
.finder-theater .primary-btn:disabled { background: rgba(243,215,155,.15); color: rgba(247,239,224,.4); box-shadow: none; }
.finder-theater .text-btn { color: #f3d79b; font-size: 13px; }
.finder-theater .text-btn:hover { color: #fff8ea; }

.lab-grid {
  display: grid;
  grid-template-columns: minmax(270px, 320px) minmax(0, 1fr) minmax(260px, 310px);
  gap: 20px; align-items: start;
}

/* 左侧：作者陪练 */
.coach-col { min-width: 0; }
.coach-card {
  padding: 18px; border-radius: 18px;
  background: linear-gradient(165deg, rgba(255,250,238,.11), rgba(255,250,238,.04));
  border: 1px solid rgba(243,215,155,.34);
  box-shadow: 0 18px 50px rgba(0,0,0,.35), 0 0 36px rgba(243,215,155,.08);
}
.coach-head { display: flex; align-items: center; gap: 8px; font-size: 13px; color: #f3d79b; letter-spacing: 1px; }
.coach-head b { font-family: var(--font-serif, serif); font-size: 15px; color: #f6e7c8; }
.ch-live { width: 8px; height: 8px; border-radius: 50%; background: #e06d52; box-shadow: 0 0 10px #e06d52; animation: thTwinkle 1.6s ease-in-out infinite; }
.ch-sub { margin-left: auto; font-size: 11px; color: rgba(247,239,224,.55); }
.ch-voice-btn {
  margin-left: auto; flex: 0 0 auto; padding: 4px 10px; border-radius: 999px;
  font-size: 11px; letter-spacing: 0; cursor: pointer; transition: all .2s ease;
  border: 1px solid rgba(247,239,224,.28); background: rgba(255,255,255,.06); color: rgba(247,239,224,.72);
}
.ch-voice-btn.on {
  border-color: rgba(243,215,155,.72); background: rgba(243,215,155,.2); color: #f6e7c8;
  box-shadow: 0 0 14px rgba(243,215,155,.22);
}
.ch-voice-btn:hover { filter: brightness(1.12); }
.coach-portrait {
  position: relative; width: min(180px, 65%); margin: 16px auto 18px;
  display: flex; flex-direction: column; align-items: center;
  transition: transform .35s ease;
}
.coach-portrait.reacting { transform: translateY(-3px) scale(1.02); }
.cp-halo {
  position: absolute; top: -8%; left: 0; width: 100%; aspect-ratio: 1; border-radius: 50%;
  background: radial-gradient(circle, rgba(243,215,155,.34), rgba(214,165,92,.06) 60%, transparent 72%);
  filter: blur(8px); animation: thHalo 4s ease-in-out infinite;
}
@keyframes thHalo { 0%,100% { transform: scale(1); opacity: .8; } 50% { transform: scale(1.08); opacity: 1; } }
.coach-portrait img {
  position: relative; width: 100%; aspect-ratio: 1 / 1.1; object-fit: cover; object-position: center 18%;
  border-radius: 46% 46% 16px 16px; border: 2px solid rgba(243,215,155,.72); display: block;
  box-shadow: 0 16px 36px rgba(0,0,0,.5), 0 0 28px rgba(243,215,155,.18);
}
.cp-nameplate {
  position: absolute; bottom: 6%; left: 50%; transform: translateX(-50%); white-space: nowrap;
  display: flex; align-items: baseline; gap: 6px; padding: 5px 12px; border-radius: 999px;
  background: rgba(20,18,22,.82); border: 1px solid rgba(243,215,155,.5);
}
.cp-nameplate b { font-family: var(--font-serif, serif); font-size: 15px; color: #f6e7c8; }
.cp-nameplate span { font-size: 10px; color: #f3d79b; }

.coach-bubble {
  padding: 14px 16px; border-radius: 14px;
  background: rgba(255,251,242,.08); border: 1px solid rgba(243,215,155,.28);
  animation: thBubbleIn .32s ease both;
}
@keyframes thBubbleIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
.coach-bubble.tone-good { border-color: rgba(126,196,160,.55); background: rgba(42,92,72,.28); }
.coach-bubble.tone-warn { border-color: rgba(243,215,155,.6); background: rgba(120,88,40,.28); }
.coach-bubble.tone-bad { border-color: rgba(224,109,82,.62); background: rgba(120,48,38,.3); }
.cb-head { display: flex; flex-direction: column; gap: 3px; margin-bottom: 8px; }
.cb-status { font-size: 11px; letter-spacing: 1px; color: #f3d79b; font-weight: 700; }
.tone-good .cb-status { color: #9be0ba; }
.tone-bad .cb-status { color: #ffae96; }
.cb-head b { font-family: var(--font-serif, serif); font-size: 16px; color: #fff8ea; }
.cb-say { margin: 0; font-size: 13px; line-height: 1.75; color: #fbf5e8; }
.cb-advice, .cb-brush { margin-top: 10px; padding-top: 10px; border-top: 1px dashed rgba(243,215,155,.24); }
.cb-advice b, .cb-brush b { display: block; font-size: 11px; letter-spacing: 1px; color: #f3d79b; margin-bottom: 4px; }
.cb-advice p, .cb-brush p { margin: 0; font-size: 12px; line-height: 1.7; color: rgba(247,239,224,.86); }
.cb-actions { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; }
.cb-fix {
  width: 100%; padding: 9px 12px; font-size: 12px; font-weight: 600;
  color: #231a12; border: none; border-radius: 999px; cursor: pointer;
  background: linear-gradient(120deg, #f3d79b, #d6a55c);
  box-shadow: 0 6px 18px rgba(214,165,92,.28);
}
.cb-fix:hover { filter: brightness(1.06); }
.cb-replay {
  width: 100%; padding: 7px 12px; font-size: 12px; cursor: pointer;
  color: #f3d79b; background: rgba(243,215,155,.08);
  border: 1px solid rgba(243,215,155,.38); border-radius: 999px;
  transition: background .2s ease;
}
.cb-replay:hover { background: rgba(243,215,155,.18); }

@media (max-width: 1280px) {
  .lab-grid { grid-template-columns: minmax(260px, 300px) minmax(0, 1fr); }
  .side-col { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); }
}
@media (max-width: 900px) {
  .lab-grid { grid-template-columns: 1fr; }
  .side-col { grid-column: auto; display: flex; }
  .lab-inner { padding: 0 18px; }
  .page-head { align-items: flex-start; }
}
@media (prefers-reduced-motion: reduce) {
  .lb-glow, .lb-sparkle, .ch-live, .cp-halo { animation: none !important; }
}
@media (max-width: 600px) {
  .page { padding: 0 12px 40px; }
  .page-title { font-size: 24px; }
  .finder-card, .finder-theater .finder-card { padding: 20px 16px; }
  .finder-hero { padding: 22px 0 14px; }
}
</style>

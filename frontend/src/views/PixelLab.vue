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
import { WORKS, INKS, BRUSHES, targetOf, sizeOf, scoreCells, brushTypeOf } from '@/data/pixelWorks'
import { knowledgeFor } from '@/data/brushKnowledge'

const route = useRoute()
const router = useRouter()

// ===== 阶段流转：example(示例) → search(搜索选画) → lab(绘制) =====
const stage = ref('example') // example | search | lab
const searchQuery = ref('')
const selectedId = ref(WORKS[0].id)
const workId = ref(WORKS[0].id) // 当前正在绘制/评分的作品 id
const showTutorial = ref(false)

// 教程视频播放器状态
const videoPlaying = ref(false)
const videoStep = ref(0)
let videoTimer = null
function toggleVideoPlay() {
  videoPlaying.value = !videoPlaying.value
  if (videoPlaying.value) startVideoTimer()
  else clearVideoTimer()
}
function startVideoTimer() {
  clearVideoTimer()
  videoTimer = setInterval(() => {
    if (videoStep.value >= TUTORIAL.length - 1) {
      videoPlaying.value = false
      clearVideoTimer()
      return
    }
    videoStep.value++
  }, 3200)
}
function clearVideoTimer() {
  if (videoTimer) { clearInterval(videoTimer); videoTimer = null }
}
function gotoVideoStep(i) {
  videoStep.value = i
  if (videoPlaying.value) startVideoTimer()
}
function openTutorial() {
  videoStep.value = 0
  videoPlaying.value = true
  startVideoTimer()
  showTutorial.value = true
}
function closeTutorial() {
  videoPlaying.value = false
  clearVideoTimer()
  showTutorial.value = false
}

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

/** 教程四步图文 */
const TUTORIAL = [
  { n: '01', title: '看懂底稿', text: '进入一幅画后，画板上会显示淡色底稿点。每个点对应一格该放的墨色，深浅不同代表清、淡、重、浓、焦五色墨。' },
  { n: '02', title: '选墨色与笔刷', text: '在下方调色板先选墨色（由淡到浓），再选图式笔刷：皴写山石肌理、点作苔痕、染分层次、留白作云雾流水。' },
  { n: '03', title: '照图逐格点涂', text: '按底稿提示逐格点击或拖动上色。点「临摹步骤」可一键取用当前步骤建议的墨色与笔刷，跟着步骤走更省心。' },
  { n: '04', title: '完成评分', text: '拼好后点「完成临摹 · 评分」，会按墨阶吻合度和笔刷契合度打分。勾选「显示底稿提示」能随时对照，不会拼也不怕。' }
]

// ===== 视频教学演示：按步骤逐格填色，模拟"跟着视频拼" =====
const demoTarget = targetOf(WORKS[0].id)
const demoBrush = brushTypeOf(WORKS[0])
const videoTarget = computed(() => demoTarget)
const videoStepBrush = computed(() => TUTORIAL[videoStep.value].brush || demoBrush)
const videoStepInk = computed(() => TUTORIAL[videoStep.value].ink || '3')
const videoCells = computed(() => {
  // 步骤0：只显示底稿（空）；步骤1/2/3：依次填 35% / 70% / 100%
  const progress = [0, 0.35, 0.7, 1][videoStep.value] ?? 1
  const flat = demoTarget.flat()
  const totalFill = flat.filter((v) => v > 0).length
  const need = Math.round(totalFill * progress)
  let placed = 0
  return demoTarget.map((row) => row.map((v) => {
    if (!v) return null
    placed++
    return placed <= need ? { ink: v, brush: demoBrush } : null
  }))
})
function onProgressClick(e) {
  const rect = e.currentTarget.getBoundingClientRect()
  const ratio = (e.clientX - rect.left) / rect.width
  gotoVideoStep(Math.max(0, Math.min(TUTORIAL.length - 1, Math.floor(ratio * TUTORIAL.length))))
}

// ===== 原有绘制状态 =====
const mode = ref('copy') // copy | free
const ink = ref('3')
const brush = ref('cun')
const showGuide = ref(true)
const stepIndex = ref(0)
const evaluated = ref(false)
const cells = ref([])

const work = computed(() => WORKS.find((w) => w.id === workId.value) || WORKS[0])
const knowledge = computed(() => knowledgeFor(work.value.brush))
const target = computed(() => (mode.value === 'copy' ? targetOf(workId.value) : []))
const gridSize = computed(() => (mode.value === 'copy' ? sizeOf(work.value) : { rows: 12, cols: 12 }))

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

/** 上色：blank 笔刷=擦除，其余写入墨阶+笔刷 */
function paint(r, c) {
  if (!cells.value[r]) return
  evaluated.value = false
  if (brush.value === 'blank') {
    cells.value[r][c] = null
  } else {
    cells.value[r][c] = { ink: Number(ink.value), brush: brush.value }
  }
}
function clearAll() {
  cells.value = blankCells(gridSize.value.rows, gridSize.value.cols)
  evaluated.value = false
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
    <header class="page-head">
      <div>
        <h1 class="page-title">像素拼豆 · 笔墨临摹工坊</h1>
        <p class="page-subtitle">先看示例学会怎么拼，再搜一幅名画开始创作</p>
      </div>
      <div class="head-actions">
        <button v-if="stage === 'lab'" type="button" class="ghost-btn" @click="rewatchExample">重看示例</button>
        <button type="button" class="help-btn" @click="openTutorial">不会拼？看教程</button>
      </div>
    </header>

    <!-- 阶段一：示例引导 —— 先看一个拼好的例子，学会怎么拼 -->
    <section v-if="stage === 'example'" class="intro-card">
      <div class="intro-eyebrow">第一步 · 先看示例</div>
      <h2 class="intro-title">一幅名画，是这样拼出来的</h2>
      <p class="intro-lead">下面是用五色墨阶拼好的《富春山居图》示例。看懂这三步，你也能拼。</p>

      <div class="example-layout">
        <div class="example-preview">
          <div class="example-preview-tag">成品示例 · 富春山居图</div>
          <div class="example-grid">
            <PixelGrid :cells="exampleCells" :target="[]" :show-guide="false" readonly />
          </div>
        </div>

        <ol class="example-steps">
          <li>
            <span class="es-no">1</span>
            <div>
              <b>认墨色、看坐标</b>
              <p>墨分五色：清、淡、重、浓、焦。每个淡色底稿点，就是一格该放的墨色。</p>
            </div>
          </li>
          <li>
            <span class="es-no">2</span>
            <div>
              <b>照底稿逐格放豆</b>
              <p>选好墨色和笔刷，照着底稿一格格点涂；点「临摹步骤」可一键取用建议笔墨。</p>
            </div>
          </li>
          <li>
            <span class="es-no">3</span>
            <div>
              <b>评分、存最高分</b>
              <p>拼完点评分，按墨阶吻合度和笔刷契合度打分，成绩会自动记住。</p>
            </div>
          </li>
        </ol>
      </div>

      <div class="intro-footer">
        <button type="button" class="primary-btn" @click="goSearch">看完了，去找画 →</button>
        <button type="button" class="text-btn" @click="openTutorial">详细教程</button>
      </div>
    </section>

    <!-- 阶段二：搜索选画 —— 搜索框 + 画作下拉选项 -->
    <section v-else-if="stage === 'search'" class="finder-card">
      <div class="intro-eyebrow">第二步 · 搜一幅你想拼的画</div>
      <h2 class="intro-title">想拼什么？搜一搜，或下拉选一幅</h2>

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
        <span class="picker-hint">点选一幅，再看开始拼</span>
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
    </section>

    <!-- 阶段三：绘制（原有工坊） -->
    <div v-else class="lab" :class="{ 'free-mode': mode === 'free' }">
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

      <div class="lab-grid">
        <!-- 左：画板 -->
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

    <!-- 教程弹窗：视频式分步教学（自动播放演示，带字幕与进度） -->
    <div v-if="showTutorial" class="tutorial-mask" @click.self="closeTutorial">
      <div class="tutorial-modal" role="dialog" aria-modal="true" aria-label="拼豆视频教学">
        <div class="tutorial-head">
          <div>
            <div class="intro-eyebrow">视频教学 · 跟着演示学</div>
            <h2 class="tutorial-title">四步学会拼一幅名画</h2>
          </div>
          <button type="button" class="tutorial-close" aria-label="关闭" @click="closeTutorial">×</button>
        </div>

        <!-- 播放器画面 -->
        <div class="video-stage">
          <div class="video-screen">
            <div class="video-watermark">拼豆工坊 · 教学演示</div>
            <div class="video-demo">
              <PixelGrid
                :cells="videoCells"
                :target="videoTarget"
                :ink="videoStepInk"
                :brush="videoStepBrush"
                :show-guide="true"
                readonly
              />
            </div>
            <div class="video-subtitle">
              <span class="vs-no">{{ TUTORIAL[videoStep].n }}</span>
              <div>
                <b>{{ TUTORIAL[videoStep].title }}</b>
                <p>{{ TUTORIAL[videoStep].text }}</p>
              </div>
            </div>
            <div v-if="!videoPlaying" class="video-pause-badge">▮▮ 已暂停</div>
          </div>
        </div>

        <!-- 播放控制 -->
        <div class="video-controls">
          <button type="button" class="vctrl-play" @click="toggleVideoPlay">{{ videoPlaying ? '❚❚ 暂停' : '▶ 播放' }}</button>
          <div class="vctrl-progress" @click="onProgressClick">
            <span class="vctrl-bar" :style="{ width: ((videoStep + 1) / TUTORIAL.length * 100) + '%' }"></span>
            <span v-for="(t, i) in TUTORIAL" :key="t.n" class="vctrl-dot" :class="{ done: i <= videoStep }" :style="{ left: ((i + 0.5) / TUTORIAL.length * 100) + '%' }" @click.stop="gotoVideoStep(i)"></span>
          </div>
          <span class="vctrl-time">{{ videoStep + 1 }} / {{ TUTORIAL.length }}</span>
        </div>
        <div class="video-chapters">
          <button
            v-for="(t, i) in TUTORIAL"
            :key="t.n"
            type="button"
            class="chapter"
            :class="{ active: i === videoStep }"
            @click="gotoVideoStep(i)"
          >{{ t.n }} {{ t.title.replace(/^. · /, '') }}</button>
        </div>

        <div class="tutorial-footer">
          <button type="button" class="primary-btn" @click="closeTutorial">学会了，开始拼</button>
        </div>
      </div>
    </div>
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

/* 示例引导 */
.example-layout { display: grid; grid-template-columns: 280px minmax(0, 1fr); gap: 30px; align-items: center; }
.example-preview {
  background: var(--color-card); border: 1px solid var(--color-line);
  border-radius: var(--radius-md); padding: 14px;
}
.example-preview-tag { font-size: 12px; color: var(--color-muted); text-align: center; margin-bottom: 10px; }
.example-grid { width: 100%; }
.example-steps { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 18px; }
.example-steps li { display: flex; gap: 14px; align-items: flex-start; }
.es-no {
  flex: 0 0 30px; height: 30px; display: grid; place-items: center; border-radius: 50%;
  background: var(--color-accent); color: #fff; font-size: 14px; font-weight: 600;
}
.example-steps b { font-family: var(--font-serif); font-size: 16px; }
.example-steps p { margin: 4px 0 0; font-size: 13px; line-height: 1.7; color: var(--color-ink-light); }
.intro-footer { display: flex; align-items: center; gap: 18px; margin-top: 26px; flex-wrap: wrap; }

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

/* ===== 教程弹窗 ===== */
.tutorial-mask {
  position: fixed; inset: 0; z-index: 100; display: grid; place-items: center;
  background: rgba(31, 35, 40, 0.5); padding: 20px;
}
.tutorial-modal {
  width: min(560px, 100%); max-height: 86vh; overflow-y: auto;
  background: var(--color-paper); border: 1px solid var(--color-line);
  border-radius: var(--radius-lg); padding: 26px 28px;
  box-shadow: 0 20px 60px rgba(31, 35, 40, 0.28);
}
.tutorial-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.tutorial-title { font-family: var(--font-serif); font-size: 22px; margin: 8px 0 0; }
.tutorial-close { width: 32px; height: 32px; font-size: 22px; line-height: 1; color: var(--color-muted); background: transparent; border: none; cursor: pointer; }
.tutorial-close:hover { color: var(--color-accent); }
.tutorial-list { list-style: none; margin: 22px 0 0; padding: 0; display: flex; flex-direction: column; gap: 16px; }
.tutorial-step { display: flex; gap: 14px; align-items: flex-start; }
.ts-no {
  flex: 0 0 34px; height: 34px; display: grid; place-items: center; border-radius: var(--radius-sm);
  background: var(--color-accent); color: #fff; font-size: 13px; font-weight: 700;
}
.tutorial-step b { font-family: var(--font-serif); font-size: 15px; }
.tutorial-step p { margin: 4px 0 0; font-size: 13px; line-height: 1.75; color: var(--color-ink-light); }
.tutorial-footer { margin-top: 24px; text-align: right; }

/* 视频式教学播放器 */
.video-stage { margin-top: 18px; }
.video-screen {
  position: relative; border-radius: var(--radius-md); overflow: hidden;
  background: linear-gradient(135deg, #2b2a28 0%, #1f1e1c 100%);
  padding: 22px 20px 16px; min-height: 320px;
}
.video-watermark { position: absolute; top: 12px; right: 14px; font-size: 11px; color: rgba(255,255,255,.35); letter-spacing: 1px; }
.video-demo { width: 190px; max-width: 70%; margin: 0 auto 16px; background: #efe7d8; border-radius: 8px; padding: 8px; box-shadow: 0 6px 18px rgba(0,0,0,.35); }
.video-subtitle { display: flex; gap: 10px; align-items: flex-start; max-width: 460px; margin: 0 auto; color: #fff; text-align: left; }
.video-subtitle .vs-no { flex: 0 0 30px; height: 30px; display: grid; place-items: center; border-radius: 50%; background: var(--color-accent); font-size: 12px; font-weight: 700; }
.video-subtitle b { font-family: var(--font-serif); font-size: 15px; }
.video-subtitle p { margin: 3px 0 0; font-size: 12px; line-height: 1.7; color: rgba(255,255,255,.8); }
.video-pause-badge { position: absolute; top: 50%; left: 50%; transform: translate(-50%,-50%); padding: 8px 16px; border-radius: 999px; background: rgba(0,0,0,.6); color: #fff; font-size: 13px; }
.video-controls { display: flex; align-items: center; gap: 12px; margin-top: 14px; }
.vctrl-play { flex: 0 0 auto; padding: 7px 14px; font-size: 13px; color: #fff; background: var(--color-accent); border: none; border-radius: var(--radius-sm); cursor: pointer; }
.vctrl-progress { position: relative; flex: 1; height: 6px; background: var(--color-line); border-radius: 999px; cursor: pointer; }
.vctrl-bar { position: absolute; left: 0; top: 0; height: 100%; background: var(--color-accent); border-radius: 999px; transition: width .3s ease; }
.vctrl-dot { position: absolute; top: 50%; width: 12px; height: 12px; margin: -6px 0 0 -6px; border-radius: 50%; background: #fff; border: 2px solid var(--color-line); cursor: pointer; transition: background .2s ease; }
.vctrl-dot.done { background: var(--color-accent); border-color: var(--color-accent); }
.vctrl-time { flex: 0 0 auto; font-size: 12px; color: var(--color-muted); }
.video-chapters { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 12px; }
.chapter { font-size: 12px; padding: 5px 10px; border: 1px solid var(--color-line); background: #fff; color: var(--color-ink-light); border-radius: var(--radius-sm); cursor: pointer; }
.chapter.active { border-color: var(--color-accent); color: var(--color-accent); background: #fbf5f1; }

@media (max-width: 900px) {
  .lab-grid { grid-template-columns: 1fr; }
  .example-layout { grid-template-columns: 1fr; }
  .example-preview { max-width: 300px; margin: 0 auto; }
  .page-head { align-items: flex-start; }
}
@media (max-width: 600px) {
  .page { padding: 0 12px 40px; }
  .page-title { font-size: 24px; }
  .intro-card, .finder-card { padding: 20px 16px; }
}
</style>

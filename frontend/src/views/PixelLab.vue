<script setup>
/**
 * PixelLab —— 像素拼豆临摹工坊
 * 把名画简化为墨阶像素画，选墨色 + 图式笔刷逐格点涂，对照底稿临摹并评分。
 * 两种模式：临摹（有底稿、有步骤、有评分）/ 自由创作（空白网格、自由表达）。
 * 最佳成绩存 localStorage，图鉴页读取展示进度。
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

const mode = ref('copy') // copy | free
const workId = ref(WORKS[0].id)
const cells = ref([])
const ink = ref('3')
const brush = ref('cun')
const showGuide = ref(true)
const stepIndex = ref(0)
const evaluated = ref(false)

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
  mode.value = 'copy'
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

// 初始化：根据路由 query 指定作品与模式
function initFromRoute() {
  const q = route.query
  if (q.mode === 'free') mode.value = 'free'
  if (q.work && WORKS.some((w) => w.id === q.work)) workId.value = q.work
}
initFromRoute()
watch(() => route.query, (q) => {
  if (q.mode === 'free' && mode.value !== 'free') {
    mode.value = 'free'
    resetCanvas()
  }
  if (q.work && WORKS.some((w) => w.id === q.work) && q.work !== workId.value) {
    workId.value = q.work
    mode.value = 'copy'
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
        <p class="page-subtitle">以墨分五色为珠，以皴点染为笔，拼一幅文人山水</p>
      </div>
      <div class="mode-switch" role="tablist" aria-label="模式切换">
        <button type="button" role="tab" :aria-selected="mode === 'copy'" :class="{ active: mode === 'copy' }" @click="switchMode('copy')">临摹名画</button>
        <button type="button" role="tab" :aria-selected="mode === 'free'" :class="{ active: mode === 'free' }" @click="switchMode('free')">自由创作</button>
      </div>
    </header>

    <!-- 作品选择（临摹模式） -->
    <div v-if="mode === 'copy'" class="work-picker" role="group" aria-label="选择临摹作品">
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
      <router-link to="/pixel-gallery" class="gallery-link">查看图鉴 →</router-link>
    </div>

    <div class="lab" :class="{ 'free-mode': mode === 'free' }">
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
              <input type="checkbox" v-model="showGuide" /> 显示底稿提示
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
</template>

<style scoped>
.page { max-width: var(--page-max); margin: 0 auto; padding: 0 20px 60px; }
.page-head {
  display: flex; align-items: flex-end; justify-content: space-between;
  gap: 16px; flex-wrap: wrap; margin: 28px 0 20px;
}
.page-title { font-family: var(--font-serif); font-size: 30px; margin: 0 0 8px; }
.page-subtitle { margin: 0; font-size: 14px; color: var(--color-muted); }
.mode-switch { display: flex; border: 1px solid var(--color-line); border-radius: 999px; padding: 3px; background: var(--color-card); }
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
.wc-score {
  position: absolute; top: -8px; right: -6px; padding: 1px 7px; border-radius: 999px;
  background: var(--color-accent); color: #fff; font-size: 10px;
}
.gallery-link { margin-left: auto; font-size: 13px; color: var(--color-accent); text-decoration: none; }
.gallery-link:hover { text-decoration: underline; }

.lab { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(300px, 1fr); gap: 24px; align-items: start; }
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
.intro-panel p { font-size: 13px; line-height: 1.8; color: var(--color-ink-light); margin: 0 0 8px; }
.free-stat { margin-top: 12px; font-size: 13px; color: var(--color-muted); }
.free-stat b { color: var(--color-accent); font-size: 18px; }
.knowledge-panel .k-line { font-size: 12px; line-height: 1.7; color: var(--color-ink-light); margin: 0 0 6px; }
.knowledge-panel .k-line b { color: var(--color-ink); }
.k-points { margin: 8px 0 0; padding-left: 18px; }
.k-points li { font-size: 12px; line-height: 1.8; color: var(--color-ink-light); }

@media (max-width: 900px) {
  .lab { grid-template-columns: 1fr; }
  .page-head { align-items: flex-start; }
}
@media (max-width: 600px) {
  .page { padding: 0 12px 40px; }
  .page-title { font-size: 24px; }
}
</style>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePaintingGame } from '@/composables/usePaintingGame'
import GameResult from '@/components/GameResult.vue'
import GameQuiz from '@/components/GameQuiz.vue'
import { quizFor, BRUSH_LESSON } from '@/data/levelQuiz'

/**
 * 两段式作画教学 · 关卡页
 * 第一段：趣味知识问答（画家与作品的典故），先懂画再动笔；
 * 第二段：按 target_map 在 9×12 网格上逐格选图式，拼出代表作。
 * 判分与进度由 composable 统一处理，结果交给 GameResult 组件展示。
 */
const route = useRoute()
const router = useRouter()
const lid = computed(() => route.params.lid)

const {
  lesson, cells, gridRows, gridCols, detailLoading, detailError, loadLesson,
  palette, selectedCode, paint, clearCell, pickedAt, resetGrid, filledCount,
  lastResult, submit, getProgress, brushLidFor, hintNext, playerGrid
} = usePaintingGame()

const showResult = ref(false)
const result = ref(null)
const hint = ref(null) // 当前提示的格子 { row, col, code, name, color, tip, reason }

// 两段式：先问答(quiz)，再临摹(paint)。答完小测才进入临摹，可跳过。
const phase = ref('quiz') // 'quiz' | 'paint'
const quiz = computed(() => quizFor(lid.value))
const quizResult = ref(null)
const quizSkipped = ref(false)

onMounted(() => loadLesson(lid.value))

// 切换关卡时回到问答段、清空作答与提示
watch(lid, () => {
  phase.value = 'quiz'
  quizResult.value = null
  quizSkipped.value = false
  showResult.value = false
  result.value = null
  hint.value = null
})

function onQuizFinish(payload) {
  // 只记录成绩，停留在成绩页让用户看到反馈，再由按钮进入临摹
  quizResult.value = payload
}

function skipQuiz() {
  quizSkipped.value = true
  phase.value = 'paint'
}

function goQuiz() {
  phase.value = 'quiz'
}

// 图式绘画学习：取本关调色板对应图式的三步运笔法
const brushLessonList = computed(() => {
  const list = []
  for (const p of currentPalette.value) {
    if (p.code === 'L') continue
    const lesson = BRUSH_LESSON[p.code]
    if (lesson) list.push({ ...p, ...lesson })
  }
  return list.slice(0, 4)
})

// 教学提示：找一格最该修正的，高亮并讲用笔要点；点提示格可直接落笔纠正
function showHint() {
  const h = hintNext()
  if (!h) {
    hint.value = null
    return
  }
  const tip = codeInfo.value[h.code]?.tip || ''
  hint.value = { ...h, tip }
}

function applyHint() {
  if (!hint.value) return
  paint(hint.value.row, hint.value.col, hint.value.code)
  hint.value = null
}

function isHintCell(r, c) {
  return hint.value && hint.value.row === r && hint.value.col === c
}

// 目标格子按 row-col 建索引，渲染网格时直接取
const targetMap = computed(() => {
  const map = {}
  for (const c of cells.value) map[`${c.row_idx}-${c.col_idx}`] = c
  return map
})

const flatCells = computed(() => {
  const out = []
  for (let r = 0; r < gridRows.value; r++) {
    for (let c = 0; c < gridCols.value; c++) out.push({ r, c })
  }
  return out
})

const codeInfo = computed(() => {
  const map = {}
  for (const p of palette.value) map[p.code] = p
  return map
})

const best = computed(() => getProgress(lid.value))
const currentPalette = computed(() => palette.value.length ? palette.value : lesson.value?.palette || [])

function onCellClick(r, c) {
  const picked = pickedAt(r, c)
  // 再次点击已填的相同图式则擦除，方便修改
  if (picked === selectedCode.value) clearCell(r, c)
  else paint(r, c)
}

function onSubmit() {
  result.value = submit()
  result.value.quiz = quizResult.value
  showResult.value = true
}

function retry() {
  resetGrid()
  showResult.value = false
  result.value = null
}

function goBrush(code) {
  const blid = brushLidFor(code)
  router.push({ name: 'BrushAppreciation', query: blid ? { focus: blid } : {} })
}

function reviewPattern(code) {
  // 从判分结果里的薄弱图式一键回图式页，带 focus 定位到对应笔法
  goBrush(code)
}

function goList() {
  router.push({ name: 'LevelList' })
}
</script>

<template>
  <div class="page level-play">
    <header class="intro">
      <div class="intro-top">
        <button type="button" class="back-link" @click="goList">← 关卡列表</button>
        <span v-if="best?.completed" class="best-tag">最佳 {{ best.bestScore }} 分 · {{ '★'.repeat(best.stars) }}</span>
      </div>
    </header>

    <div v-if="detailLoading" class="hint" role="status">正在加载关卡…</div>
    <div v-else-if="detailError" class="hint error" role="alert">{{ detailError }}</div>

    <div v-else-if="lesson">
      <!-- 阶段切换 -->
      <div class="steps" role="tablist" aria-label="学习步骤">
        <button
          type="button" class="step" :class="{ active: phase === 'quiz' }"
          @click="goQuiz"
        ><span class="step-no">01</span> 趣味问答 · 懂画</button>
        <button
          type="button" class="step" :class="{ active: phase === 'paint', done: quizResult?.allRight || quizSkipped }"
          :disabled="!quizResult && !quizSkipped" @click="phase = 'paint'"
        ><span class="step-no">02</span> 图式临摹 · 动笔</button>
      </div>

      <!-- 第一段：趣味知识问答 -->
      <section v-if="phase === 'quiz'" class="phase-quiz">
        <GameQuiz :quiz="quiz" :lid="lid" @finish="onQuizFinish">
          <template #after>
            <div class="quiz-actions">
              <button type="button" class="btn primary" @click="phase = 'paint'">带着理解去临摹 →</button>
              <button type="button" class="btn ghost" @click="goQuiz">再做一次</button>
            </div>
          </template>
        </GameQuiz>
        <div class="skip-line">
          <button type="button" class="skip-btn" @click="skipQuiz">已了解典故，直接开始临摹 →</button>
        </div>
      </section>

      <!-- 第二段：图式临摹 -->
      <div v-else class="workspace">
      <!-- 左：关卡信息 + 目标图 -->
      <aside class="info-col">
        <div class="lesson-head">
          <span class="lv-no">第 {{ lid }} 关</span>
          <h1>{{ lesson.title }}</h1>
          <p class="master">{{ lesson.dynasty }} · {{ lesson.painter }}</p>
        </div>
        <p class="intro-text">{{ lesson.intro }}</p>

        <!-- 差异化：本关核心图式"绘画学习"卡：三步运笔法，突出学会怎么画 -->
        <div class="teach-card">
          <h3>本关图式绘画学习 <small>三步运笔</small></h3>
          <div v-for="p in brushLessonList" :key="p.code" class="teach-item">
            <i class="teach-chip" :style="{ background: p.color }"></i>
            <span class="teach-body">
              <b>{{ p.code }} · {{ p.name }}</b>
              <em class="teach-note">{{ p.note }}</em>
              <em class="teach-steps">
                <i v-for="(s, si) in p.steps" :key="s"><span>{{ si + 1 }}</span>{{ s }}</i>
              </em>
            </span>
            <button type="button" class="teach-go" :title="`在图式页深入学习${p.name}`" @click="goBrush(p.code)">学</button>
          </div>
        </div>

        <div class="target-card">
          <h3>目标图（{{ gridRows }}×{{ gridCols }}）</h3>
          <div class="target-grid" :style="{ gridTemplateColumns: `repeat(${gridCols}, 1fr)` }">
            <i
              v-for="cell in cells" :key="cell.id"
              class="t-cell"
              :style="{ background: codeInfo[cell.pattern_code]?.color || '#fff' }"
              :title="`${cell.pattern_name}`"
            ></i>
          </div>
          <p class="target-tip">按目标格子选对应图式，留白格保持空白</p>
        </div>

        <div class="progress-line">已落笔 <b>{{ filledCount }}</b> / {{ cells.length }} 格</div>
      </aside>

      <!-- 中：玩家拼豆网格 -->
      <section class="board-col">
        <h2 class="section-title">我的画板</h2>
        <div class="board-wrap">
          <div class="board" :style="{ gridTemplateColumns: `repeat(${gridCols}, 1fr)` }">
            <button
              v-for="cell in flatCells" :key="`${cell.r}-${cell.c}`"
              type="button"
              class="cell"
              :class="{ filled: !!pickedAt(cell.r, cell.c), 'is-hint': isHintCell(cell.r, cell.c) }"
              :style="{ background: codeInfo[pickedAt(cell.r, cell.c)]?.color || 'var(--color-paper)' }"
              :title="codeInfo[pickedAt(cell.r, cell.c)]?.name || '空格'"
              @click="onCellClick(cell.r, cell.c)"
            >
              <span class="cell-code">{{ pickedAt(cell.r, cell.c) || '' }}</span>
            </button>
          </div>
        </div>
        <!-- 提示条：定位一个待修正格并讲用笔要点 -->
        <div v-if="hint" class="hint-box">
          <span class="hint-dot" :style="{ background: hint.color }"></span>
          <span class="hint-text">
            <b>第 {{ hint.row + 1 }} 行 · 第 {{ hint.col + 1 }} 列</b> 宜用「{{ hint.name }}」
            <em v-if="hint.tip">{{ hint.tip }}</em>
          </span>
          <button type="button" class="hint-apply" @click="applyHint">按提示落笔</button>
          <button type="button" class="hint-close" @click="hint = null" aria-label="关闭提示">✕</button>
        </div>

        <div class="board-actions">
          <button type="button" class="btn ghost" @click="showHint">提示一格</button>
          <button type="button" class="btn ghost" @click="resetGrid">清空画板</button>
          <button type="button" class="btn primary" :disabled="!filledCount" @click="onSubmit">提交判分</button>
        </div>
      </section>

      <!-- 右：调色板 -->
      <aside class="palette-col">
        <h2 class="section-title">笔墨图式</h2>
        <p class="palette-hint">选一种，再点画板格子落笔</p>
        <div class="swatch-list">
          <button
            v-for="p in currentPalette" :key="p.code"
            type="button"
            class="swatch-item"
            :class="{ active: selectedCode === p.code }"
            @click="selectedCode = p.code"
          >
            <i class="chip" :style="{ background: p.color }"></i>
            <span class="swatch-meta">
              <b>{{ p.code }} · {{ p.name }}</b>
              <em>{{ p.tip }}</em>
            </span>
          </button>
        </div>
        <button
          v-if="brushLidFor(selectedCode)"
          type="button"
          class="link-btn"
          @click="goBrush(selectedCode)"
        >
          在当前图式页深入学习 →
        </button>
      </aside>
      </div>
    </div>

    <!-- 判分结果 -->
    <GameResult
      v-if="showResult"
      :result="result"
      :lesson="lesson"
      :player-grid="playerGrid"
      :cells="cells"
      :palette="currentPalette"
      @retry="retry"
      @list="goList"
      @brush="goBrush(currentPalette[0]?.code)"
      @review="reviewPattern"
    />
  </div>
</template>

<style scoped>
.level-play { max-width: 1280px; margin: 0 auto; padding: 24px 24px 60px; }
.intro-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.back-link { border: 0; background: transparent; color: var(--color-accent); cursor: pointer; font-size: 14px; padding: 4px 0; }
.best-tag { font-size: 12px; color: #c8912a; background: #faf3e2; padding: 4px 10px; border-radius: 999px; }
.hint { text-align: center; padding: 60px; color: var(--color-muted); }
.hint.error { color: var(--color-danger); }

.workspace { display: grid; grid-template-columns: 260px minmax(0, 1fr) 260px; gap: 24px; align-items: start; }
.info-col, .palette-col { background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: 18px; }
.lesson-head .lv-no { font-size: 12px; color: var(--color-accent); }
.lesson-head h1 { font-family: var(--font-serif); font-size: 22px; margin: 4px 0; }
.master { margin: 0 0 12px; font-size: 12px; color: var(--color-muted); }
.intro-text { font-size: 13px; line-height: 1.7; color: var(--color-ink-light); margin: 0 0 16px; }

.teach-card { background: #faf6ee; border: 1px solid #e7dcc4; border-radius: var(--radius-sm); padding: 12px; margin-bottom: 16px; }
.teach-card h3 { margin: 0 0 10px; font-size: 13px; font-family: var(--font-serif); color: var(--color-ink); }
.teach-card h3 small { font-weight: 400; font-size: 11px; color: var(--color-muted); margin-left: 4px; }
.teach-item { display: flex; align-items: flex-start; gap: 8px; margin-bottom: 12px; }
.teach-item:last-child { margin-bottom: 0; }
.teach-chip { width: 14px; height: 14px; border-radius: 3px; border: 1px solid rgba(0,0,0,.15); flex: 0 0 auto; margin-top: 2px; }
.teach-body { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.teach-item b { font-size: 12px; }
.teach-note { font-size: 11px; color: var(--color-ink-light); font-style: normal; line-height: 1.45; }
.teach-steps { display: flex; flex-wrap: wrap; gap: 4px; font-style: normal; }
.teach-steps i { display: inline-flex; align-items: center; gap: 3px; font-size: 10px; color: var(--color-ink-light); background: #fff; border: 1px solid #e7dcc4; border-radius: 999px; padding: 2px 6px 2px 2px; }
.teach-steps i span { display: inline-flex; align-items: center; justify-content: center; width: 13px; height: 13px; border-radius: 50%; background: var(--color-accent); color: #fff; font-size: 9px; }
.teach-go { margin-left: auto; flex: 0 0 auto; border: 1px solid var(--color-accent); background: var(--color-card); color: var(--color-accent); border-radius: var(--radius-sm); font-size: 11px; padding: 2px 8px; cursor: pointer; }
.teach-go:hover { background: var(--color-accent); color: #fff; }

/* 两段式：步骤条 + 问答阶段 */
.steps { display: flex; gap: 10px; justify-content: center; margin: 4px 0 20px; }
.step { display: inline-flex; align-items: center; gap: 8px; border: 1px solid var(--color-line); background: var(--color-card); color: var(--color-muted); border-radius: 999px; padding: 8px 18px; font-size: 13px; font-family: var(--font-serif); cursor: pointer; }
.step:disabled { opacity: .5; cursor: not-allowed; }
.step.active { border-color: var(--color-accent); color: var(--color-accent); box-shadow: 0 0 0 1px var(--color-accent) inset; }
.step.done { color: #4a7a4a; border-color: #9dbb9d; }
.step-no { font-size: 11px; opacity: .7; }
.phase-quiz { max-width: 720px; margin: 0 auto; }
.quiz-actions { display: flex; gap: 12px; justify-content: center; margin-top: 18px; }
.quiz-actions .btn { border-radius: var(--radius-sm); padding: 9px 22px; font-size: 14px; cursor: pointer; }
.quiz-actions .btn.primary { border: 0; background: var(--color-accent); color: #fff; }
.quiz-actions .btn.ghost { border: 1px solid var(--color-line); background: var(--color-card); color: var(--color-ink-light); }
.skip-line { text-align: center; margin-top: 14px; }
.skip-btn { border: 0; background: transparent; color: var(--color-muted); font-size: 12px; cursor: pointer; text-decoration: underline; }
.skip-btn:hover { color: var(--color-accent); }

.target-card { border-top: 1px dashed var(--color-line); padding-top: 14px; }
.target-card h3 { font-size: 13px; margin: 0 0 8px; color: var(--color-ink-light); }
.target-grid { display: grid; gap: 1px; background: #ddd; padding: 1px; border-radius: 3px; overflow: hidden; }
.t-cell { aspect-ratio: 1; border: 1px solid rgba(0,0,0,.08); }
.target-tip { font-size: 11px; color: var(--color-muted); margin: 8px 0 0; line-height: 1.5; }
.progress-line { margin-top: 14px; font-size: 13px; color: var(--color-ink-light); }
.progress-line b { color: var(--color-accent); font-size: 16px; }

.board-col { background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: 18px; }
.section-title { font-family: var(--font-serif); font-size: 16px; margin: 0 0 12px; }
.board-wrap { background: var(--color-paper); padding: 10px; border-radius: var(--radius-sm); border: 1px solid var(--color-line); }
.board { display: grid; gap: 2px; max-width: 520px; margin: 0 auto; }
.cell { aspect-ratio: 1; border: 1px solid rgba(0,0,0,.1); border-radius: 2px; cursor: pointer; position: relative; transition: transform .08s; }
.cell:hover { transform: scale(1.12); z-index: 2; box-shadow: 0 0 0 2px var(--color-accent); }
.cell.is-hint { z-index: 3; box-shadow: 0 0 0 2px var(--color-danger); animation: hintPulse 1.1s ease-in-out infinite; }
@keyframes hintPulse { 0%,100% { box-shadow: 0 0 0 2px var(--color-danger); } 50% { box-shadow: 0 0 0 4px rgba(190,60,60,.35); } }
.cell-code { font-size: 10px; color: rgba(0,0,0,.35); font-weight: 700; }
.cell.filled .cell-code { color: rgba(255,255,255,.85); text-shadow: 0 1px 2px rgba(0,0,0,.4); }
.board-actions { display: flex; gap: 10px; justify-content: center; margin-top: 16px; }
.btn { border-radius: var(--radius-sm); padding: 9px 20px; font-size: 14px; cursor: pointer; border: 1px solid var(--color-line); }
.btn.ghost { background: var(--color-card); color: var(--color-ink-light); }
.btn.primary { background: var(--color-accent); color: #fff; border-color: var(--color-accent); }
.btn.primary:disabled { opacity: .5; cursor: not-allowed; }

.hint-box { display: flex; align-items: center; gap: 10px; background: #faf3e2; border: 1px solid #e7dcc4; border-radius: var(--radius-sm); padding: 10px 12px; margin-top: 14px; }
.hint-dot { width: 16px; height: 16px; border-radius: 3px; border: 1px solid rgba(0,0,0,.15); flex: 0 0 auto; }
.hint-text { flex: 1; font-size: 12px; color: var(--color-ink-light); line-height: 1.5; }
.hint-text b { color: var(--color-ink); }
.hint-text em { display: block; font-style: normal; font-size: 11px; color: var(--color-muted); margin-top: 2px; }
.hint-apply { border: 0; background: var(--color-accent); color: #fff; border-radius: var(--radius-sm); font-size: 11px; padding: 5px 10px; cursor: pointer; white-space: nowrap; }
.hint-close { border: 0; background: transparent; color: var(--color-muted); cursor: pointer; font-size: 13px; }

.palette-hint { font-size: 12px; color: var(--color-muted); margin: -6px 0 12px; }
.swatch-list { display: flex; flex-direction: column; gap: 8px; }
.swatch-item { display: flex; gap: 10px; align-items: flex-start; text-align: left; padding: 8px; border: 1px solid var(--color-line); border-radius: var(--radius-sm); background: var(--color-card); cursor: pointer; }
.swatch-item.active { border-color: var(--color-accent); background: #fbf5f0; box-shadow: 0 0 0 1px var(--color-accent) inset; }
.chip { width: 22px; height: 22px; border-radius: 4px; border: 1px solid rgba(0,0,0,.15); flex: 0 0 auto; }
.swatch-meta { display: flex; flex-direction: column; gap: 2px; }
.swatch-meta b { font-size: 13px; }
.swatch-meta em { font-size: 11px; color: var(--color-muted); font-style: normal; line-height: 1.4; }
.link-btn { margin-top: 14px; width: 100%; border: 0; background: transparent; color: var(--color-accent); font-size: 12px; cursor: pointer; padding: 6px; }
.link-btn:hover { text-decoration: underline; }

@media (max-width: 980px) {
  .workspace { grid-template-columns: 1fr; }
}
</style>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePaintingGame } from '@/composables/usePaintingGame'
import GameResult from '@/components/GameResult.vue'

/**
 * 拼豆式作画教学 · 关卡页
 * 目标：按 target_map 在 9×12 网格上逐格选图式，拼出代表作。
 * 判分与进度由 composable 统一处理，结果交给 GameResult 组件展示。
 */
const route = useRoute()
const router = useRouter()
const lid = computed(() => route.params.lid)

const {
  lesson, cells, gridRows, gridCols, detailLoading, detailError, loadLesson,
  palette, selectedCode, paint, clearCell, pickedAt, resetGrid, filledCount,
  lastResult, submit, getProgress, brushLidFor
} = usePaintingGame()

const showResult = ref(false)
const result = ref(null)

onMounted(() => loadLesson(lid.value))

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

    <div v-else-if="lesson" class="workspace">
      <!-- 左：关卡信息 + 目标图 -->
      <aside class="info-col">
        <div class="lesson-head">
          <span class="lv-no">第 {{ lid }} 关</span>
          <h1>{{ lesson.title }}</h1>
          <p class="master">{{ lesson.dynasty }} · {{ lesson.painter }}</p>
        </div>
        <p class="intro-text">{{ lesson.intro }}</p>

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
              :class="{ filled: !!pickedAt(cell.r, cell.c) }"
              :style="{ background: codeInfo[pickedAt(cell.r, cell.c)]?.color || 'var(--color-paper)' }"
              :title="codeInfo[pickedAt(cell.r, cell.c)]?.name || '空格'"
              @click="onCellClick(cell.r, cell.c)"
            >
              <span class="cell-code">{{ pickedAt(cell.r, cell.c) || '' }}</span>
            </button>
          </div>
        </div>
        <div class="board-actions">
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

    <!-- 判分结果 -->
    <GameResult
      v-if="showResult"
      :result="result"
      :lesson="lesson"
      @retry="retry"
      @list="goList"
      @brush="goBrush(palette[0]?.code)"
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
.cell-code { font-size: 10px; color: rgba(0,0,0,.35); font-weight: 700; }
.cell.filled .cell-code { color: rgba(255,255,255,.85); text-shadow: 0 1px 2px rgba(0,0,0,.4); }
.board-actions { display: flex; gap: 10px; justify-content: center; margin-top: 16px; }
.btn { border-radius: var(--radius-sm); padding: 9px 20px; font-size: 14px; cursor: pointer; border: 1px solid var(--color-line); }
.btn.ghost { background: var(--color-card); color: var(--color-ink-light); }
.btn.primary { background: var(--color-accent); color: #fff; border-color: var(--color-accent); }
.btn.primary:disabled { opacity: .5; cursor: not-allowed; }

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

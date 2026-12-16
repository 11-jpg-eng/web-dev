import { ref, computed } from 'vue'
import request from '@/api/request'
import { buildExtendedLevels, isExtendedLid } from '@/data/extendedLevels'

/**
 * 图式进阶闯关 · 核心逻辑 composable
 * ------------------------------------------------------------------
 * 定位：区别于通用像素拼豆，这里以"掌握笔墨图式"为目标——
 *   接后端 lesson 接口，逐关进阶解锁，判分后给出图式掌握度，
 *   并可跳回图式页深入学习某个具体笔法，形成"练习→诊断→回炉"闭环。
 *
 * 与后端 lesson 接口对接：
 *   GET /api/lesson/list  关卡列表 + 图式调色板
 *   GET /api/lesson/:lid  单关详情 + 108 个目标格子(target_map)
 *
 * 职责：关卡/调色板状态、玩家网格、逐格判分、进度持久化(localStorage)。
 * 供关卡列表页、关卡页、判分结果组件共用，是三人分工里"判分 + 进度"这一环。
 */

const PROGRESS_KEY = 'painting-game-progress-v1'

/** 图式名称 → 图式详情路由 lid 的映射（用于双向跳转到图式页） */
const PATTERN_TO_BRUSH_LID = {
  Z: 3, // 中锋 → 相关图式
  C: 5, // 侧锋 → 斧劈皴
  N: 4, // 皴法 → 披麻皴
  D: 2, // 点苔
  R: 6, // 渲染
  M: 1, // 浓墨
  G: 7, // 勾勒
  L: 8  // 留白
}

// ---------- 进度：模块级单例，跨页面共享 ----------
function readProgress() {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch (e) {
    return {}
  }
}

const progress = ref(readProgress())

function persistProgress() {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress.value))
  } catch (e) {
    // 隐私模式等场景下 localStorage 不可用，忽略即可
  }
}

/** 星级：按准确率划分，>=90 三星，>=75 二星，>=60 一星，否则未通过 */
export function starsFor(accuracy) {
  if (accuracy >= 90) return 3
  if (accuracy >= 75) return 2
  if (accuracy >= 60) return 1
  return 0
}

/** 判分：逐格比对玩家网格与目标格子，返回得分明细 */
export function judgeGrid(playerGrid, cells) {
  const total = cells.length
  if (!total) return { accuracy: 0, correct: 0, total: 0, stars: 0, score: 0, wrongCells: [] }

  let correct = 0
  const wrongCells = []
  for (const cell of cells) {
    const key = `${cell.row_idx}-${cell.col_idx}`
    const picked = playerGrid[key]
    // L（留白）格：未落笔视为正确；其余格需选中对应图式
    const target = cell.pattern_code
    const ok = target === 'L' ? !picked || picked === 'L' : picked === target
    if (ok) correct += 1
    else wrongCells.push({ row: cell.row_idx, col: cell.col_idx, target, targetName: cell.pattern_name, picked })
  }
  const accuracy = Math.round((correct / total) * 100)
  return {
    accuracy,
    correct,
    total,
    stars: starsFor(accuracy),
    score: accuracy,
    wrongCells
  }
}

/**
 * 学习完成度判分（学作画式关卡专用），满分 100：
 *  核心学习 70 分（走完流程即可过关）：演示 40 + 画板练习 20 + 课前问答 10
 *  创新加分 30 分（锦上添花）：理解小测 10 + 流程排序 10 + 笔法跟练 6 + 图式拼画 4
 * 这样"看完演示 + 落笔 + 答题"至少 70 分过关，新增玩法鼓励但不强制，
 * 避免只看演示不答小测就卡在及格线下，保护学习积极性。
 * 返回结构与 judgeGrid 对齐（score/accuracy/stars），复用现有进度与结果展示。
 */
export function judgeStudy({ stepsViewed = 0, totalSteps = 10, reachedLast = false, practiced = false, strokesChecked = 0, strokeTotal = 3, quiz = null, miniQuizCorrect = 0, orderCorrect = 0, orderTotal = 0, composed = 0 }) {
  const total = totalSteps || 10
  const viewRatio = reachedLast ? 1 : Math.min(1, stepsViewed / total)
  // 核心学习（保底能过关）
  const demoScore = Math.round(40 * viewRatio)                 // 演示 40
  const practiceScore = practiced ? 20 : 0                     // 画板练习 20
  const quizScore = quiz?.total ? Math.round(10 * (quiz.correct / quiz.total)) : 0 // 课前问答 10
  // 创新加分（走完就有，鼓励深入）
  const miniScore = Math.round(10 * (total ? Math.min(1, miniQuizCorrect / total) : 0)) // 理解小测 10
  const orderScore = Math.round(10 * (orderTotal ? Math.min(1, orderCorrect / orderTotal) : 0)) // 流程排序 10
  const followScore = Math.round(6 * (strokeTotal ? Math.min(1, strokesChecked / strokeTotal) : 0)) // 笔法跟练 6
  const composeScore = composed > 0 ? 4 : 0                    // 图式拼画 4
  const score = Math.min(100, demoScore + practiceScore + quizScore + miniScore + orderScore + followScore + composeScore)
  return {
    accuracy: score,
    score,
    stars: starsFor(score),
    correct: stepsViewed,
    total,
    wrongCells: [],
    study: { demoScore, practiceScore, followScore, quizScore, miniScore, orderScore, composeScore, stepsViewed, totalSteps: total, reachedLast, practiced, strokesChecked, strokeTotal, miniQuizCorrect, orderCorrect, orderTotal, composed }
  }
}

/**
 * 图式掌握度诊断：按本关涉及的图式统计对错，找出薄弱笔法。
 * 返回 [{ code, name, total, correct, rate, weak }]，weak=掌握不足(<60%)。
 * 这是"闯关"区别于纯拼豆的核心：判分不止给分，还诊断到具体笔法。
 */
export function analyzeMastery(playerGrid, cells) {
  const stat = {}
  for (const cell of cells) {
    const code = cell.pattern_code
    if (!stat[code]) stat[code] = { code, name: cell.pattern_name, total: 0, correct: 0 }
    const key = `${cell.row_idx}-${cell.col_idx}`
    const picked = playerGrid[key]
    const ok = code === 'L' ? !picked || picked === 'L' : picked === code
    stat[code].total += 1
    if (ok) stat[code].correct += 1
  }
  return Object.values(stat)
    .filter((s) => s.code !== 'L') // 留白不算笔法掌握项
    .map((s) => ({
      ...s,
      rate: s.total ? Math.round((s.correct / s.total) * 100) : 0,
      weak: s.total ? (s.correct / s.total) < 0.6 : false
    }))
    .sort((a, b) => a.rate - b.rate)
}

export function usePaintingGame() {
  // ---------- 关卡列表 ----------
  const lessons = ref([])
  const palette = ref([])
  const listLoading = ref(false)
  const listError = ref('')
  // 根据后端作品数据生成的拓展关卡缓存（模块级，列表页与关卡页共享）
  const extendedLessons = ref([])

  /** 拉取后端真实作品 + 画家，按由简到难生成拓展关卡 */
  async function ensureExtended() {
    if (extendedLessons.value.length) return extendedLessons.value
    try {
      const [paintingsRes, paintersRes] = await Promise.all([
        request.get('/painting/list'),
        request.get('/painter/list')
      ])
      const paintings = Array.isArray(paintingsRes) ? paintingsRes : (paintingsRes?.list || [])
      const painters = Array.isArray(paintersRes) ? paintersRes : (paintersRes?.list || [])
      extendedLessons.value = buildExtendedLevels(paintings, painters)
    } catch (e) {
      // 拓展关卡加载失败不影响官方关卡
      extendedLessons.value = []
    }
    return extendedLessons.value
  }

  async function loadLessons() {
    listLoading.value = true
    listError.value = ''
    try {
      const res = await request.get('/lesson/list')
      // request 拦截器已解包到 data（含 lessons 与 palette）
      const official = Array.isArray(res?.lessons) ? res.lessons : []
      palette.value = Array.isArray(res?.palette) ? res.palette : []
      // 根据后端作品数据追加拓展关卡，实现“作品更多、由简到难”
      const extra = await ensureExtended()
      lessons.value = [...official, ...extra]
      return res
    } catch (e) {
      listError.value = e?.message || '关卡加载失败'
      // 即便官方接口失败，仍尽量展示拓展关卡
      const extra = await ensureExtended()
      lessons.value = [...extra]
      return null
    } finally {
      listLoading.value = false
    }
  }

  // ---------- 单关详情 ----------
  const lesson = ref(null)
  const cells = ref([])
  const detailLoading = ref(false)
  const detailError = ref('')
  const gridRows = computed(() => lesson.value?.grid_rows || 9)
  const gridCols = computed(() => lesson.value?.grid_cols || 12)

  async function loadLesson(lid) {
    detailLoading.value = true
    detailError.value = ''
    lesson.value = null
    cells.value = []
    try {
      // 拓展关卡：详情由前端根据后端作品数据现场构造，不请求后端 lesson（后端数据不动）
      if (isExtendedLid(lid)) {
        await ensureExtended()
        const found = extendedLessons.value.find((l) => String(l.lid) === String(lid))
        if (found) {
          lesson.value = { ...found }
          cells.value = []
          return found
        }
        detailError.value = '未找到该关卡，请从关卡列表进入'
        return null
      }
      const res = await request.get(`/lesson/${encodeURIComponent(lid)}`)
      lesson.value = res || null
      cells.value = Array.isArray(res?.cells) ? res.cells : []
      return res
    } catch (e) {
      detailError.value = e?.message || '关卡加载失败'
      return null
    } finally {
      detailLoading.value = false
    }
  }

  // ---------- 玩家网格 ----------
  /** playerGrid: { "row-col": patternCode } */
  const playerGrid = ref({})
  const selectedCode = ref('Z')

  function cellKey(row, col) {
    return `${row}-${col}`
  }

  function paint(row, col, code = selectedCode.value) {
    playerGrid.value = { ...playerGrid.value, [cellKey(row, col)]: code }
  }

  function clearCell(row, col) {
    const next = { ...playerGrid.value }
    delete next[cellKey(row, col)]
    playerGrid.value = next
  }

  function pickedAt(row, col) {
    return playerGrid.value[cellKey(row, col)] || ''
  }

  function resetGrid() {
    playerGrid.value = {}
  }

  const filledCount = computed(() => Object.keys(playerGrid.value).length)

  // ---------- 教学提示：找出一格最该修正的，供"提示一格"按钮使用 ----------
  /**
   * 优先返回"填错的非留白格"，其次"未填的非留白格"。
   * 返回 { row, col, code, name, tip, reason }，供关卡页高亮并讲解用笔要点。
   */
  function hintNext() {
    const infoByCode = {}
    // palette 在调用方已有，但这里从 cells 里也能拿到 name
    const candidates = []
    for (const cell of cells.value) {
      if (cell.pattern_code === 'L') continue
      const key = cellKey(cell.row_idx, cell.col_idx)
      const picked = playerGrid.value[key]
      const ok = picked === cell.pattern_code
      if (!ok) {
        candidates.push({
          row: cell.row_idx,
          col: cell.col_idx,
          code: cell.pattern_code,
          name: cell.pattern_name,
          color: cell.color,
          reason: picked ? 'picked' : 'empty'
        })
      }
    }
    if (!candidates.length) return null
    // 优先提示"填错"的格子，其次"未填"的
    candidates.sort((a, b) => (a.reason === 'picked' ? -1 : 1) - (b.reason === 'picked' ? -1 : 1))
    return candidates[0]
  }

  // ---------- 判分 ----------
  const lastResult = ref(null)

  function submit() {
    const result = judgeGrid(playerGrid.value, cells.value)
    lastResult.value = result
    if (lesson.value) {
      saveResult(lesson.value.lid, result)
    }
    return result
  }

  // ---------- 进度 ----------
  function getProgress(lid) {
    return progress.value[lid] || null
  }

  function saveResult(lid, result) {
    const prev = progress.value[lid] || { bestScore: 0, stars: 0, completed: false, plays: 0 }
    progress.value = {
      ...progress.value,
      [lid]: {
        bestScore: Math.max(prev.bestScore || 0, result.score || 0),
        stars: Math.max(prev.stars || 0, result.stars || 0),
        completed: prev.completed || result.stars > 0,
        plays: (prev.plays || 0) + 1,
        updatedAt: Date.now()
      }
    }
    persistProgress()
  }

  function isUnlocked(lid) {
    const idx = lessons.value.findIndex((l) => String(l.lid) === String(lid))
    if (idx <= 0) return true
    const prev = lessons.value[idx - 1]
    return !!(progress.value[prev.lid]?.completed)
  }

  const completedCount = computed(() =>
    lessons.value.filter((l) => progress.value[l.lid]?.completed).length
  )

  const totalStars = computed(() =>
    lessons.value.reduce((sum, l) => sum + (progress.value[l.lid]?.stars || 0), 0)
  )

  function resetProgress() {
    progress.value = {}
    persistProgress()
  }

  // ---------- 图式跳转辅助 ----------
  function brushLidFor(code) {
    return PATTERN_TO_BRUSH_LID[code] || null
  }

  return {
    // 关卡列表
    lessons, palette, listLoading, listError, loadLessons, extendedLessons,
    // 单关详情
    lesson, cells, gridRows, gridCols, detailLoading, detailError, loadLesson,
    // 网格交互
    playerGrid, selectedCode, cellKey, paint, clearCell, pickedAt, resetGrid, filledCount, hintNext,
    // 判分
    lastResult, submit,
    // 进度
    progress, getProgress, saveResult, isUnlocked, completedCount, totalStars, resetProgress,
    // 图式跳转
    brushLidFor
  }
}

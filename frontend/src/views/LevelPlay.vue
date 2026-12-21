<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePaintingGame, judgeStudy } from '@/composables/usePaintingGame'
import { useGameJourney, brushCodeForLesson } from '@/composables/useGameJourney'
import GameResult from '@/components/GameResult.vue'
import GameQuiz from '@/components/GameQuiz.vue'
import GoalRing from '@/components/GoalRing.vue'
import LevelStudio from '@/components/LevelStudio.vue'
import { quizForLesson } from '@/data/levelQuiz'
import { demoForLid } from '@/data/levelCourseMap'

/**
 * 两段式作画教学 · 关卡页
 * 第一段：趣味知识问答（画家与作品的典故），先懂画再动笔；
 * 第二段：学作画式分步临摹——10 步 SVG 演示 + 逐步讲解 + 宣纸画板练习。
 * 完成学习后按“演示观看 + 画板练习 + 问答”判分，进度/星级/解锁由 composable 统一处理。
 */
const route = useRoute()
const router = useRouter()
const lid = computed(() => route.params.lid)

const {
  lesson, detailLoading, detailError, loadLesson, loadLessons,
  lastResult, saveResult, getProgress, brushLidFor, lessons, progress
} = usePaintingGame()

const showResult = ref(false)
const result = ref(null)

// 会话内成绩缓存：切到别的环节或别的关后，点“收获”仍可回看刚拿的完整成绩
const RESULT_CACHE_KEY = 'level-last-result-v1'
function readCachedResult() {
  try {
    const all = JSON.parse(sessionStorage.getItem(RESULT_CACHE_KEY) || '{}')
    return all[lid.value] || null
  } catch (e) {
    return null
  }
}
function cacheResult(r) {
  try {
    const all = JSON.parse(sessionStorage.getItem(RESULT_CACHE_KEY) || '{}')
    all[lid.value] = r
    sessionStorage.setItem(RESULT_CACHE_KEY, JSON.stringify(all))
  } catch (e) {
    // 隐私模式下 sessionStorage 不可用，忽略即可
  }
}
const hasResult = computed(() => !!result.value)

// 两段式：先问答(quiz)，再分步学画(study)。答完小测进入学习，可跳过。
const phase = ref('quiz') // 'quiz' | 'study'
const quiz = computed(() => quizForLesson(lid.value, lesson.value))
const quizResult = ref(null)
const quizSkipped = ref(false)
// 学习环节的实时状态，由 LevelStudio 上报，用来点亮“本关三个小目标”
const studioProgress = ref({ reachedLast: false, practiced: false, step: 0, total: 10 })
const { recordComplete, nextLevelFor, unlockBrushCard } = useGameJourney()

const goals = computed(() => [
  { key: 'quiz', mark: '题', label: '答完趣味小测', hint: '答错也没关系，点击回到问答', done: !!(quizResult.value || quizSkipped.value) },
  { key: 'watch', mark: '眼', label: '看完十步演示', hint: '点击回到分步学画', done: !!studioProgress.value.reachedLast },
  { key: 'draw', mark: '笔', label: '亲手画一笔', hint: '点击去「练」或「创」', done: !!studioProgress.value.practiced }
])
const goalsDone = computed(() => goals.value.filter((g) => g.done).length)

const studioRef = ref(null)

function onStudioProgress(info) {
  studioProgress.value = { ...studioProgress.value, ...info }
}

/** 点进度环上的小标记，直接跳到对应环节 */
function jumpToGoal(i) {
  if (showResult.value) return
  if (i === 0) { goQuiz(); return }
  toStudy()
  nextTick(() => studioRef.value?.setTab?.(i === 2 ? 'practice' : 'learn'))
}

// 学作画式演示数据（关卡 -> 课程映射）
const demo = computed(() => demoForLid(lid.value, lesson.value))

onMounted(() => {
  // 同时载入关卡列表：通关后才能算出“下一关”跳转
  loadLessons()
  loadLesson(lid.value)
  // 恢复本会话刚拿的成绩，供“收获”回看
  result.value = readCachedResult()
})

// 切换关卡时回到问答段、清空作答与结果
watch(lid, () => {
  phase.value = 'quiz'
  quizResult.value = null
  quizSkipped.value = false
  studioProgress.value = { reachedLast: false, practiced: false, step: 0, total: 10 }
  showResult.value = false
  // 切关后恢复该关在本会话的成绩，保证“收获”随时可回看
  result.value = readCachedResult()
})

function onQuizFinish(payload) {
  // 只记录成绩，停留在成绩页让用户看到反馈，再由按钮进入学习
  quizResult.value = payload
}

function skipQuiz() {
  quizSkipped.value = true
  phase.value = 'study'
}

function toStudy() {
  phase.value = 'study'
}

function goQuiz() {
  phase.value = 'quiz'
}

/** 学员完成分步学习后判分并保存进度 */
function onStudyComplete(progressInfo) {
  const r = judgeStudy({ ...progressInfo, quiz: quizResult.value })
  r.quiz = quizResult.value || null
  // 通关收集一张笔法卡；未过关不收集，保留“再试一次”的动力
  const code = brushCodeForLesson(lesson.value)
  r.newCard = (r.stars > 0 && code && unlockBrushCard(code)) ? code : ''
  result.value = r
  lastResult.value = r
  cacheResult(r)
  if (lesson.value) saveResult(lesson.value.lid, r)
  if (r.stars > 0) recordComplete()
  showResult.value = true
}

const nextLesson = computed(() => nextLevelFor(lessons.value, progress.value))

function goNext() {
  showResult.value = false
  if (nextLesson.value) router.push({ name: 'LevelPlay', params: { lid: nextLesson.value.lid } })
  else goList()
}

function retry() {
  showResult.value = false
  phase.value = 'study'
}

/** 点“收获”回看刚拿的成绩（有缓存即可打开） */
function replayResult() {
  if (hasResult.value) showResult.value = true
}

function goBrush() {
  router.push({ name: 'BrushAppreciation' })
}

function goList() {
  router.push({ name: 'LevelList' })
}

const best = computed(() => getProgress(lid.value))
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
      <!-- 闯关进度环：三个小目标一眼可见，点标记直接跳环节 -->
      <GoalRing :goals="goals" :done-count="goalsDone" @jump="jumpToGoal" />

      <!-- 闯关三印：懂画 → 动笔 → 收获，盖朱印式进度导航 -->
      <div class="steps" role="tablist" aria-label="学习步骤">
        <button
          type="button" class="step" :class="{ active: phase === 'quiz' && !showResult, done: !!quizResult || quizSkipped }"
          @click="goQuiz"
        ><span class="seal"><span class="seal-top">懂</span><span class="seal-no">壹</span></span><span class="step-name">懂画</span></button>
        <span class="step-link" aria-hidden="true"></span>
        <button
          type="button" class="step" :class="{ active: phase === 'study' && !showResult, done: goalsDone >= 2 }"
          :disabled="!quizResult && !quizSkipped" @click="toStudy"
        ><span class="seal"><span class="seal-top">笔</span><span class="seal-no">贰</span></span><span class="step-name">动笔</span></button>
        <span class="step-link" aria-hidden="true"></span>
        <button
          type="button" class="step" :class="{ active: showResult, done: hasResult }"
          :disabled="!hasResult" :title="hasResult ? '点开回看刚拿的成绩' : '完成本关后即可回看成绩'"
          @click="replayResult"
        ><span class="seal"><span class="seal-top">获</span><span class="seal-no">叁</span></span><span class="step-name">{{ hasResult ? '回看成绩' : '收获' }}</span></button>
      </div>

      <!-- 第一段：趣味知识问答 -->
      <section v-if="phase === 'quiz'" class="phase-quiz">
        <GameQuiz :quiz="quiz" :lid="lid" @finish="onQuizFinish">
          <template #after>
            <div class="quiz-actions">
              <button type="button" class="btn primary" @click="toStudy">带着理解去学画 →</button>
              <button type="button" class="btn ghost" @click="goQuiz">再做一次</button>
            </div>
          </template>
        </GameQuiz>
        <div class="skip-line">
          <button type="button" class="skip-btn" @click="skipQuiz">已了解典故，直接开始学画 →</button>
        </div>
      </section>

      <!-- 第二段：学作画式分步临摹 -->
      <section v-else class="phase-study">
        <LevelStudio ref="studioRef" :demo="demo" :lesson="lesson" @progress="onStudioProgress" @complete="onStudyComplete" />
      </section>
    </div>

    <!-- 判分结果 -->
    <GameResult
      v-if="showResult"
      :result="result"
      :lesson="lesson"
      @retry="retry"
      @list="goList"
      @brush="goBrush"
      @next="goNext"
      :next-title="nextLesson?.title || ''"
      :new-card-code="result?.newCard || ''"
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

/* 闯关三印：朱红印章串成一条进度线 */
.steps { display: flex; align-items: center; justify-content: center; gap: 0; margin: 8px 0 24px; }
.step { display: inline-flex; flex-direction: column; align-items: center; gap: 6px; border: 0; background: transparent; padding: 0 6px; color: var(--color-muted); cursor: pointer; }
.step:disabled { cursor: not-allowed; }
.seal { position: relative; width: 46px; height: 46px; border: 2px solid #c9bda6; border-radius: 8px; background: var(--color-card); display: grid; place-items: center; transform: rotate(-6deg); transition: all .25s; }
.seal-top { font-family: var(--font-serif); font-size: 20px; font-weight: 700; color: #b9ae9a; line-height: 1; }
.seal-no { position: absolute; right: 3px; bottom: 1px; font-family: var(--font-serif); font-size: 9px; color: #c9bda6; }
.step-name { font-family: var(--font-serif); font-size: 12px; color: var(--color-muted); white-space: nowrap; }
.step.done .seal { border-color: #a83b2f; background: #a83b2f; transform: rotate(-8deg) scale(1.02); }
.step.done .seal-top { color: #fff; }
.step.done .seal-no { color: rgba(255,255,255,.7); }
.step.done .step-name { color: #a83b2f; }
.step.active .seal { border-color: var(--color-accent); background: #fff8f2; box-shadow: 0 0 0 4px rgba(140,75,62,.12); animation: seal-breathe 2.2s ease-in-out infinite; }
.step.active .seal-top { color: var(--color-accent); }
.step.active .seal-no { color: #b07d2b; }
.step.active .step-name { color: var(--color-accent); font-weight: 700; }
.step-link { flex: 0 0 40px; height: 2px; background: repeating-linear-gradient(90deg, var(--color-line) 0 6px, transparent 6px 11px); margin: -18px 2px 0; }
@keyframes seal-breathe { 0%, 100% { box-shadow: 0 0 0 4px rgba(140,75,62,.10); } 50% { box-shadow: 0 0 0 8px rgba(140,75,62,.18); } }
.phase-quiz { max-width: 720px; margin: 0 auto; }
.quiz-actions { display: flex; gap: 12px; justify-content: center; margin-top: 18px; }
.quiz-actions .btn { border-radius: var(--radius-sm); padding: 9px 22px; font-size: 14px; cursor: pointer; }
.quiz-actions .btn.primary { border: 0; background: var(--color-accent); color: #fff; }
.quiz-actions .btn.ghost { border: 1px solid var(--color-line); background: var(--color-card); color: var(--color-ink-light); }
.skip-line { text-align: center; margin-top: 14px; }
.skip-btn { border: 0; background: transparent; color: var(--color-muted); font-size: 12px; cursor: pointer; text-decoration: underline; }
.skip-btn:hover { color: var(--color-accent); }

@media (max-width: 640px) {
  .steps { gap: 0; }
  .step-link { flex-basis: 18px; }
  .seal { width: 42px; height: 42px; }
  .seal-top { font-size: 18px; }
  .step-name { font-size: 11px; }
}
</style>

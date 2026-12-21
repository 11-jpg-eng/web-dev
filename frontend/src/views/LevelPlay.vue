<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePaintingGame, judgeStudy } from '@/composables/usePaintingGame'
import { useGameJourney, brushCodeForLesson } from '@/composables/useGameJourney'
import GameResult from '@/components/GameResult.vue'
import GameQuiz from '@/components/GameQuiz.vue'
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

// 两段式：先问答(quiz)，再分步学画(study)。答完小测进入学习，可跳过。
const phase = ref('quiz') // 'quiz' | 'study'
const quiz = computed(() => quizForLesson(lid.value, lesson.value))
const quizResult = ref(null)
const quizSkipped = ref(false)
// 学习环节的实时状态，由 LevelStudio 上报，用来点亮“本关三个小目标”
const studioProgress = ref({ reachedLast: false, practiced: false, step: 0, total: 10 })
const { recordComplete, nextLevelFor, unlockBrushCard } = useGameJourney()

const goals = computed(() => [
  { key: 'quiz', label: '答完趣味小测', hint: '答错也没关系', done: !!(quizResult.value || quizSkipped.value) },
  { key: 'watch', label: '看完十步演示', hint: '点“下一步”或连笔演示', done: !!studioProgress.value.reachedLast },
  { key: 'draw', label: '亲手画一笔', hint: '像不像都算完成', done: !!studioProgress.value.practiced }
])
const goalsDone = computed(() => goals.value.filter((g) => g.done).length)

function onStudioProgress(info) {
  studioProgress.value = { ...studioProgress.value, ...info }
}

// 学作画式演示数据（关卡 -> 课程映射）
const demo = computed(() => demoForLid(lid.value, lesson.value))

onMounted(() => {
  // 同时载入关卡列表：通关后才能算出“下一关”跳转
  loadLessons()
  loadLesson(lid.value)
})

// 切换关卡时回到问答段、清空作答与结果
watch(lid, () => {
  phase.value = 'quiz'
  quizResult.value = null
  quizSkipped.value = false
  studioProgress.value = { reachedLast: false, practiced: false, step: 0, total: 10 }
  showResult.value = false
  result.value = null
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
  if (lesson.value) saveResult(lesson.value.lid, r)
  if (r.stars > 0) recordComplete()
  showResult.value = true
}

const nextLesson = computed(() => nextLevelFor(lessons.value, progress.value))

function goNext() {
  showResult.value = false
  result.value = null
  if (nextLesson.value) router.push({ name: 'LevelPlay', params: { lid: nextLesson.value.lid } })
  else goList()
}

function retry() {
  showResult.value = false
  result.value = null
  phase.value = 'study'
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
      <!-- 本关三个小目标：实时打勾，让“怎么才算过关”一眼可见 -->
      <section class="goal-card" aria-label="本关小目标">
        <div class="goal-head">
          <b>本关三个小目标</b>
          <span>完成 {{ goalsDone }}/3 即可过关 · 不用画得一样</span>
        </div>
        <div class="goal-list">
          <div v-for="g in goals" :key="g.key" class="goal-item" :class="{ done: g.done }">
            <span class="goal-check">{{ g.done ? '✓' : '' }}</span>
            <span class="goal-text"><b>{{ g.label }}</b><small>{{ g.hint }}</small></span>
          </div>
        </div>
      </section>

      <!-- 阶段切换 -->
      <div class="steps" role="tablist" aria-label="学习步骤">
        <button
          type="button" class="step" :class="{ active: phase === 'quiz' && !showResult, done: !!quizResult || quizSkipped }"
          @click="goQuiz"
        ><span class="step-no">01</span> 懂画 · 趣味问答</button>
        <button
          type="button" class="step" :class="{ active: phase === 'study' && !showResult, done: goalsDone >= 2 }"
          :disabled="!quizResult && !quizSkipped" @click="toStudy"
        ><span class="step-no">02</span> 动笔 · 分步学画</button>
        <span class="step" :class="{ active: showResult, done: showResult }">
          <span class="step-no">03</span> 收获 · 领取星星
        </span>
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
        <LevelStudio :demo="demo" :lesson="lesson" @progress="onStudioProgress" @complete="onStudyComplete" />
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

.goal-card { max-width: 900px; margin: 0 auto 16px; background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: 12px 18px 14px; }
.goal-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 10px; }
.goal-head b { font-family: var(--font-serif); font-size: 14px; color: var(--color-ink); }
.goal-head span { font-size: 11px; color: var(--color-muted); }
.goal-list { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.goal-item { display: flex; align-items: center; gap: 9px; padding: 9px 11px; background: var(--color-paper); border: 1px dashed var(--color-line); border-radius: var(--radius-sm); transition: all .2s; }
.goal-item.done { background: #eef5ee; border-color: #9dbb9d; }
.goal-check { flex: 0 0 auto; width: 20px; height: 20px; border-radius: 50%; border: 1px solid var(--color-line); background: var(--color-card); display: grid; place-items: center; font-size: 12px; color: #fff; }
.goal-item.done .goal-check { background: #4a7a4a; border-color: #4a7a4a; }
.goal-text { min-width: 0; }
.goal-text b { display: block; font-size: 12px; color: var(--color-ink); }
.goal-text small { display: block; font-size: 10px; color: var(--color-muted); margin-top: 2px; }

@media (max-width: 640px) {
  .goal-list { grid-template-columns: 1fr; }
  .goal-head { flex-direction: column; align-items: flex-start; gap: 2px; }
  .steps { flex-wrap: wrap; }
}
</style>

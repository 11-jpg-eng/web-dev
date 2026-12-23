<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePaintingGame } from '@/composables/usePaintingGame'
import { useGameJourney, brushCodeForLesson } from '@/composables/useGameJourney'
import GameResult from '@/components/GameResult.vue'
import GoalRing from '@/components/GoalRing.vue'
import BrushQuest from '@/components/BrushQuest.vue'
import { judgeBrushQuest, brushNameForLesson } from '@/data/brushQuest'
import PortalHero from '@/components/PortalHero.vue'
import InkBackdrop from '@/components/InkBackdrop.vue'

/**
 * 笔墨图式闯关 · 关卡页
 * 整关围绕「笔墨图式赏析」的九类笔法展开，四幕一局：
 *   溯源（翻封签读来历 + 灵感卡）→ 辨法（火眼金睛 + 特点连连看）
 *   → 试笔（按笔法专属标准亲手落一笔）→ 入画（补画 + 盖章落款）。
 * 不再包含「学作画」的分步临摹、画家知识问答与自由练习画板。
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

// 四幕闯关实时状态，由 BrushQuest 上报，用来点亮“本关三个小目标”
const studioProgress = ref({
  act: 'origin', originDone: false, senseDone: false, applyDone: false,
  reachedLast: false, practiced: false
})
const { recordComplete, nextLevelFor, unlockBrushCard } = useGameJourney()

const goals = computed(() => [
  { key: 'origin', mark: '源', label: '溯源 · 读来历', hint: '点击回到笔法溯源', done: !!studioProgress.value.originDone },
  { key: 'sense', mark: '辨', label: '辨法 · 辨一辨', hint: '点击去火眼金睛与连连看', done: !!studioProgress.value.senseDone },
  { key: 'paint', mark: '笔', label: '试笔 · 落款', hint: '点击直接去试笔', done: !!studioProgress.value.applyDone }
])
const goalsDone = computed(() => goals.value.filter((g) => g.done).length)

const studioRef = ref(null)

function onStudioProgress(info) {
  studioProgress.value = { ...studioProgress.value, ...info }
}

/** 点进度环上的小标记，直接跳到对应幕 */
function jumpToGoal(i) {
  if (showResult.value) return
  const key = ['origin', 'sense', 'paint'][i] || 'origin'
  studioRef.value?.goAct?.(key, true)
}

onMounted(() => {
  // 同时载入关卡列表：通关后才能算出“下一关”跳转
  loadLessons()
  loadLesson(lid.value)
  // 恢复本会话刚拿的成绩，供“收获”回看
  result.value = readCachedResult()
})

// 切换关卡时清空作答与结果
watch(lid, () => {
  studioProgress.value = {
    act: 'origin', originDone: false, senseDone: false, applyDone: false,
    reachedLast: false, practiced: false
  }
  showResult.value = false
  // 切关后恢复该关在本会话的成绩，保证“收获”随时可回看
  result.value = readCachedResult()
  // 同一路由组件内换关（如“下一关”），需要重新加载本关详情
  if (lid.value) loadLesson(lid.value)
})

/** 学员走完笔法四幕后判分并保存进度 */
function onStudyComplete(progressInfo) {
  const r = judgeBrushQuest(progressInfo)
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
  nextTick(() => studioRef.value?.reset?.())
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

/** 本关序号（用于题头“第 N 关”）与题头所需信息 */
const lessonIndex = computed(() => {
  const i = lessons.value.findIndex((l) => String(l.lid) === String(lid.value))
  return i >= 0 ? i : Math.max(0, Number(lid.value) - 1)
})
const heroEyebrow = computed(() => lesson.value ? `图式闯关 · 第 ${lessonIndex.value + 1} 关` : '图式闯关')
const heroSubtitle = computed(() => lesson.value
  ? `${lesson.value.dynasty} · ${lesson.value.painter} · 本关笔法：${brushNameForLesson(lesson.value)}`
  : '正在展开画卷…')
const heroArt = computed(() => lesson.value?.img_url || '/images/p39.png')
</script>

<template>
  <div class="page level-play">
    <!-- 墨夜整体背景：与首页同一片星空，纸卷内容浮在夜色之上 -->
    <InkBackdrop />

    <!-- 关卡题头：与闯关列表、首页大厅一脉相承（05 · CHALLENGE），带入本关名画与笔法 -->
    <PortalHero
      class="play-hero"
      flat
      no="05" icon="⚔️" en="CHALLENGE"
      :eyebrow="heroEyebrow"
      :title="lesson?.title || '图式闯关'"
      :subtitle="heroSubtitle"
      :art="heroArt"
      tone="blue"
      compact
      back-to="/levels"
      back-text="关卡列表"
    >
      <template v-if="best?.completed" #extra>
        <span class="ph-chip">最佳 <b>{{ best.bestScore }} 分</b></span>
        <span class="ph-chip">星级 <b>{{ '★'.repeat(best.stars) }}{{ '☆'.repeat(Math.max(0, 3 - best.stars)) }}</b></span>
      </template>
    </PortalHero>

    <div class="paper-sheet ink-sheet play-sheet">
      <div v-if="detailLoading" class="hint" role="status">正在加载关卡…</div>
      <div v-else-if="detailError" class="hint error" role="alert">{{ detailError }}</div>

      <div v-else-if="lesson">
        <!-- 闯关进度环：三个小目标一眼可见，点标记直接跳环节 -->
        <GoalRing :goals="goals" :done-count="goalsDone" @jump="jumpToGoal" />

        <!-- 笔法四幕：溯源 · 辨法 · 试笔 · 入画 -->
        <section class="phase-study">
          <BrushQuest
            ref="studioRef" :lesson="lesson" :stage-no="lessonIndex + 1"
            @progress="onStudioProgress" @complete="onStudyComplete"
          />
        </section>
      </div>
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
.level-play { max-width: 1180px; margin: 0 auto; padding: 18px 24px 50px; }
.play-hero { margin-bottom: 0; }
.play-sheet { padding: 18px 18px 20px; }
.hint { text-align: center; padding: 60px; color: var(--color-muted); }
.hint.error { color: var(--color-danger); }
.phase-study { margin-top: 4px; }

@media (max-width: 640px) {
  .level-play { padding: 12px 12px 44px; }
  .play-sheet { padding: 14px 10px 16px; }
}
</style>

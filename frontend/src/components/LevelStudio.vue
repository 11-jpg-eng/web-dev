<script setup>
import { computed, ref, watch, onUnmounted } from 'vue'
import PaintingStepDemo from '@/components/PaintingStepDemo.vue'
import PracticeCanvas from '@/components/PracticeCanvas.vue'
import { PHASE_DESC } from '@/data/paintingCourse'

/**
 * 闯关 · 学作画式分步临摹组件
 * ------------------------------------------------------------------
 * 区别于拼豆逐格填色，这里用团队“跟着大师学作画”的丰富形式：
 *   SVG 分 10 步一层层画出名作（可连笔演示、任意跳步）+ 每一步的用笔/用墨/口诀讲解
 *   + 可在宣纸画板上亲自落笔练习（中锋/侧锋/点苔/橡皮，可调浓淡粗细）。
 * 只引用队友的 PaintingStepDemo / PracticeCanvas，不改动队友文件。
 * 学员走完全部步骤并练习后，由“完成学习”按钮把完成度抛给关卡页判分。
 */
const props = defineProps({
  demo: { type: Object, default: null }, // { course, kind, caption, seed }
  lesson: { type: Object, default: null } // 后端关卡信息 { lid, title, painter, dynasty, intro }
})

const emit = defineEmits(['complete'])

const step = ref(0)
const playing = ref(false)
let timer = null

const course = computed(() => props.demo?.course || null)
const steps = computed(() => course.value?.steps || [])
const currentStep = computed(() => steps.value[step.value] || steps.value[0] || null)
const kind = computed(() => props.demo?.kind || 'bamboo')
const caption = computed(() => props.demo?.caption || course.value?.name || '笔墨写意')
const seed = computed(() => props.demo?.seed || 15)

// 学习完成度：记录是否已看过最后一步、是否在画板落笔
const reachedLast = ref(false)
const practiced = ref(false)

function stopPlay() {
  if (timer) clearInterval(timer)
  timer = null
  playing.value = false
}

function goStep(i) {
  stopPlay()
  if (i < 0 || i >= steps.value.length) return
  step.value = i
  if (i === steps.value.length - 1) reachedLast.value = true
}

function next() {
  if (step.value < steps.value.length - 1) goStep(step.value + 1)
}

function prev() {
  if (step.value > 0) goStep(step.value - 1)
}

/** 连笔演示：每 1.8 秒自动演示下一步，走完自动停并记为已看完 */
function togglePlay() {
  if (playing.value) { stopPlay(); return }
  if (step.value >= steps.value.length - 1) step.value = 0
  playing.value = true
  timer = setInterval(() => {
    if (step.value >= steps.value.length - 1) {
      reachedLast.value = true
      stopPlay()
      return
    }
    step.value += 1
  }, 1800)
}

function onPractice() {
  practiced.value = true
}

function finishStudy() {
  stopPlay()
  emit('complete', {
    totalSteps: steps.value.length,
    stepsViewed: reachedLast.value ? steps.value.length : step.value + 1,
    reachedLast: reachedLast.value,
    practiced: practiced.value
  })
}

// 切换关卡时重置状态
watch(() => props.lesson?.lid, () => {
  stopPlay()
  step.value = 0
  reachedLast.value = false
  practiced.value = false
})

onUnmounted(stopPlay)
</script>

<template>
  <div v-if="course && currentStep" class="studio">
    <!-- 作品标题条 -->
    <div class="studio-head">
      <div class="title-block">
        <span class="lv-tag">第 {{ lesson?.lid }} 关 · 分步学画</span>
        <h2>{{ lesson?.title || course.name }}</h2>
        <p class="by">{{ lesson?.dynasty }} · {{ lesson?.painter }}　|　{{ course.school }}</p>
      </div>
      <p v-if="lesson?.intro" class="intro">{{ lesson.intro }}</p>
    </div>

    <div class="studio-grid">
      <!-- 左：SVG 分步演示 + 步骤点阵 -->
      <section class="demo-col">
        <div class="demo-frame">
          <PaintingStepDemo
            :kind="kind" :step="step" :seed="seed" :caption="caption"
          />
        </div>

        <div class="stepper-head">
          <span class="phase-tag">{{ currentStep.phase }}</span>
          <span class="phase-desc">{{ PHASE_DESC[currentStep.phase] || '' }}</span>
          <span class="step-count">{{ step + 1 }} / {{ steps.length }}</span>
        </div>
        <ol class="stepper" aria-label="作画步骤">
          <li v-for="(s, i) in steps" :key="i">
            <button type="button" :class="{ current: i === step, done: i < step }" :title="s.label" @click="goStep(i)">
              <span class="dot">{{ i < step ? '✓' : i + 1 }}</span>
              <span class="label">{{ s.label }}</span>
            </button>
          </li>
        </ol>
        <div class="step-nav">
          <button type="button" :disabled="step === 0" @click="prev">← 上一步</button>
          <button type="button" class="play" @click="togglePlay">{{ playing ? '⏸ 暂停' : '▶ 连笔演示' }}</button>
          <button type="button" class="primary" :disabled="step >= steps.length - 1" @click="next">下一步 →</button>
        </div>
      </section>

      <!-- 右：逐步讲解 + 练习画板 -->
      <section class="explain-col">
        <transition name="fade-slide" mode="out-in">
          <div :key="step" class="step-explain">
            <h3>{{ currentStep.title }}</h3>
            <p class="instruction">{{ currentStep.instruction }}</p>
            <div class="tech-row">
              <span class="tech"><em>用笔</em>{{ currentStep.brush }}</span>
              <span class="tech"><em>用墨</em>{{ currentStep.ink }}</span>
              <span class="tech"><em>阶段</em>{{ currentStep.phase }}</span>
            </div>
            <div class="tip">
              <span class="tip-label">技法口诀</span>
              <p>{{ currentStep.tip }}</p>
            </div>
          </div>
        </transition>

        <div class="practice-slot" @pointerdown="onPractice" @touchstart="onPractice">
          <h3 class="practice-title">动手试一试 · 宣纸练习</h3>
          <PracticeCanvas :category="course.name" />
        </div>

        <div class="study-foot">
          <span class="study-state">
            {{ reachedLast ? '✓ 已看完 10 步演示' : `已看 ${step + 1}/${steps.length} 步演示` }}
            <span class="sep">·</span>
            {{ practiced ? '✓ 已在画板练习' : '还没落笔练习' }}
          </span>
          <button type="button" class="finish-btn" @click="finishStudy">完成本关学习 →</button>
        </div>
      </section>
    </div>
  </div>
  <div v-else class="studio-empty">本关暂未配置分步学习内容。</div>
</template>

<style scoped>
.studio { max-width: 1180px; margin: 0 auto; }
.studio-empty { text-align: center; padding: 60px; color: var(--color-muted); }
.studio-head {
  background: var(--color-card); border: 1px solid var(--color-line);
  border-radius: var(--radius-md); padding: 16px 22px; margin-bottom: 18px;
  display: flex; gap: 24px; align-items: center; flex-wrap: wrap;
}
.title-block { flex: 0 0 auto; }
.lv-tag { font-size: 12px; color: var(--color-accent); }
.studio-head h2 { font-family: var(--font-serif); font-size: 24px; margin: 3px 0; color: var(--color-ink); }
.studio-head .by { margin: 0; font-size: 12px; color: var(--color-muted); }
.studio-head .intro { flex: 1 1 320px; margin: 0; font-size: 13px; line-height: 1.75; color: var(--color-ink-light); }

.studio-grid { display: grid; grid-template-columns: minmax(300px, 380px) minmax(0, 1fr); gap: 28px; align-items: start; }
.demo-col { min-width: 0; }
.demo-frame { width: 100%; }
.stepper-head { display: flex; align-items: center; gap: 8px; margin: 16px 0 10px; flex-wrap: wrap; }
.phase-tag { font-size: 11px; padding: 2px 9px; border-radius: 999px; color: #fff; background: var(--color-accent); }
.phase-desc { font-size: 12px; color: var(--color-muted); flex: 1; }
.step-count { font-size: 12px; color: var(--color-ink-light); white-space: nowrap; }
.stepper { list-style: none; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px 4px; padding: 0; margin: 0 0 16px; }
.stepper li { min-width: 0; }
.stepper button { display: flex; flex-direction: column; align-items: center; gap: 4px; width: 100%; background: none; border: none; cursor: pointer; padding: 0; }
.stepper .dot { width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; font-size: 12px; color: var(--color-muted); background: var(--color-card); border: 2px solid var(--color-line); transition: all .2s; }
.stepper button.current .dot { color: #fff; background: var(--color-accent); border-color: var(--color-accent); box-shadow: 0 0 0 3px rgba(140,75,62,.15); }
.stepper button.done .dot { color: var(--color-accent); border-color: var(--color-accent); }
.stepper .label { font-size: 10px; color: var(--color-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
.stepper button.current .label { color: var(--color-accent); font-weight: 600; }
.step-nav { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.step-nav button { padding: 8px 12px; font-size: 12px; color: var(--color-ink-light); background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-sm); cursor: pointer; white-space: nowrap; }
.step-nav button:hover:not(:disabled) { border-color: var(--color-accent); color: var(--color-accent); }
.step-nav button:disabled { opacity: .45; cursor: not-allowed; }
.step-nav button.primary { color: #fff; background: var(--color-accent); border-color: var(--color-accent); }
.step-nav button.play { color: var(--color-accent); border-color: var(--color-accent); background: rgba(140,75,62,.06); }

.explain-col { min-width: 0; }
.step-explain { min-height: 230px; background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: 18px 20px; }
.step-explain h3 { font-family: var(--font-serif); font-size: 19px; color: var(--color-ink); margin: 0 0 10px; }
.instruction { font-size: 14px; line-height: 1.95; color: var(--color-ink-light); margin: 0 0 14px; }
.tech-row { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
.tech { font-size: 12px; color: var(--color-ink-light); padding: 5px 10px; border: 1px solid var(--color-line); border-radius: var(--radius-sm); background: var(--color-paper); }
.tech em { font-style: normal; color: var(--color-accent); margin-right: 6px; font-weight: 600; }
.tip { border-left: 3px solid var(--color-accent); background: var(--color-paper); padding: 10px 14px; border-radius: 0 var(--radius-sm) var(--radius-sm) 0; }
.tip-label { font-size: 12px; color: var(--color-accent); font-weight: 600; }
.tip p { margin: 5px 0 0; font-size: 13px; line-height: 1.8; color: var(--color-ink-light); }

.practice-slot { margin-top: 20px; }
.practice-title { font-family: var(--font-serif); font-size: 16px; color: var(--color-ink); margin: 0 0 12px; }
.study-foot { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; margin-top: 18px; padding: 14px 18px; background: #faf6ee; border: 1px solid #e7dcc4; border-radius: var(--radius-md); }
.study-state { font-size: 12px; color: var(--color-ink-light); }
.study-state .sep { margin: 0 6px; color: var(--color-line); }
.finish-btn { border: 0; background: var(--color-accent); color: #fff; border-radius: var(--radius-sm); padding: 10px 22px; font-size: 14px; cursor: pointer; white-space: nowrap; }
.finish-btn:hover { opacity: .9; }

.fade-slide-enter-active, .fade-slide-leave-active { transition: opacity .2s ease, transform .2s ease; }
.fade-slide-enter-from { opacity: 0; transform: translateX(8px); }
.fade-slide-leave-to { opacity: 0; transform: translateX(-8px); }

@media (max-width: 1000px) {
  .studio-grid { grid-template-columns: 1fr; gap: 22px; }
  .demo-col { max-width: 380px; margin: 0 auto; width: 100%; }
}
</style>

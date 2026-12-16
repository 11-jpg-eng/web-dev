<script setup>
import { computed, ref, watch, onUnmounted } from 'vue'
import PaintingStepDemo from '@/components/PaintingStepDemo.vue'
import PracticeCanvas from '@/components/PracticeCanvas.vue'
import StrokeDemo from '@/components/StrokeDemo.vue'
import { PHASE_DESC } from '@/data/paintingCourse'
import { quizFor, BRUSH_LESSON } from '@/data/levelQuiz'

/**
 * 闯关 · 学作画式分步临摹组件（丰富版）
 * 在 10 步 SVG 演示 + 逐步讲解 + 宣纸画板基础上增强四项：
 *   ① 运笔动画演示：当前用笔起笔→行笔→收笔的 SVG 动画
 *   ② 笔法跟练评分：按当前笔法三步要点逐项勾选，给"这一笔像不像"的反馈
 *   ③ 名作背景故事：画家典故 + 名作背后 + 名作照，可展开
 *   ④ 目标对照分屏：名作完成图与分步演示并排对照
 * 只引用队友的 PaintingStepDemo / PracticeCanvas，不改动队友文件。
 */
const props = defineProps({
  demo: { type: Object, default: null },
  lesson: { type: Object, default: null }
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
const cover = computed(() => course.value?.cover || '')

const story = computed(() => quizFor(props.lesson?.lid))

// 当前步骤对应的笔法三步要点
const brushLesson = computed(() => {
  const b = currentStep.value?.brush || ''
  const map = [
    ['点', 'D'], ['苔', 'D'], ['皴', 'N'], ['擦', 'N'],
    ['渲染', 'R'], ['染', 'R'], ['侧', 'C'], ['泼', 'M'],
    ['浓', 'M'], ['勾', 'G'], ['勒', 'G'], ['留白', 'L'], ['白', 'L']
  ]
  let code = 'Z'
  for (const [key, c] of map) { if (b.includes(key)) { code = c; break } }
  return BRUSH_LESSON[code] || BRUSH_LESSON.Z
})

const reachedLast = ref(false)
const practiced = ref(false)
const checkedStrokes = ref(new Set())

function isChecked(i) { return checkedStrokes.value.has(i) }
function toggleStroke(i) {
  const s = new Set(checkedStrokes.value)
  if (s.has(i)) s.delete(i); else s.add(i)
  checkedStrokes.value = s
  practiced.value = true
}
const strokeCheckedCount = computed(() => checkedStrokes.value.size)
const strokeTotal = computed(() => brushLesson.value?.steps?.length || 3)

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
  checkedStrokes.value = new Set()
}
function next() { if (step.value < steps.value.length - 1) goStep(step.value + 1) }
function prev() { if (step.value > 0) goStep(step.value - 1) }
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
    checkedStrokes.value = new Set()
  }, 1800)
}
function onPractice() { practiced.value = true }

function finishStudy() {
  stopPlay()
  emit('complete', {
    totalSteps: steps.value.length,
    stepsViewed: reachedLast.value ? steps.value.length : step.value + 1,
    reachedLast: reachedLast.value,
    practiced: practiced.value,
    strokesChecked: strokeCheckedCount.value,
    strokeTotal: strokeTotal.value
  })
}

watch(() => props.lesson?.lid, () => {
  stopPlay()
  step.value = 0
  reachedLast.value = false
  practiced.value = false
  checkedStrokes.value = new Set()
})
onUnmounted(stopPlay)
</script>

<template>
  <div v-if="course && currentStep" class="studio">
    <div class="studio-head">
      <div class="title-block">
        <span class="lv-tag">第 {{ lesson?.lid }} 关 · 分步学画</span>
        <h2>{{ lesson?.title || course.name }}</h2>
        <p class="by">{{ lesson?.dynasty }} · {{ lesson?.painter }}　|　{{ course.school }}</p>
      </div>
      <p v-if="lesson?.intro" class="intro">{{ lesson.intro }}</p>
    </div>

    <div class="studio-grid">
      <!-- 左：分步演示 + 点阵 + 名作对照 -->
      <section class="demo-col">
        <div class="demo-frame">
          <PaintingStepDemo :kind="kind" :step="step" :seed="seed" :caption="caption" />
        </div>

        <!-- ④ 目标对照分屏 -->
        <details v-if="cover" class="compare-card">
          <summary>目标对照 · 看名作完成图</summary>
          <div class="compare-body">
            <div class="compare-item">
              <img :src="cover" :alt="course.name" loading="lazy" />
              <span>名作完成图</span>
            </div>
            <div class="compare-arrow">对照 →</div>
            <div class="compare-item">
              <div class="demo-mini">
                <PaintingStepDemo :kind="kind" :step="9" :seed="seed" :caption="caption" />
              </div>
              <span>学成后效果</span>
            </div>
          </div>
        </details>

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

      <!-- 右：讲解 + 运笔动画 + 跟练 + 故事 + 画板 -->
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

        <!-- ① 运笔动画演示 -->
        <StrokeDemo :brush="currentStep.brush" :step-title="currentStep.label" />

        <!-- ② 笔法跟练评分 -->
        <div class="follow-card">
          <div class="follow-head">
            <span class="follow-badge">笔法跟练</span>
            <b>{{ brushLesson.name }}</b>
            <span class="follow-progress">{{ strokeCheckedCount }}/{{ strokeTotal }} 做到</span>
          </div>
          <p class="follow-lead">照着运笔动画，在画板上练这一笔，做到一步就点一下：</p>
          <div class="follow-steps">
            <button
              v-for="(s, i) in brushLesson.steps" :key="i"
              type="button" class="follow-step" :class="{ on: isChecked(i) }"
              @click="toggleStroke(i)"
            >
              <span class="fs-mark">{{ isChecked(i) ? '✓' : i + 1 }}</span>{{ s }}
            </button>
          </div>
          <p class="follow-feedback">
            {{ strokeCheckedCount === 0 ? '还没开始跟练这一步' :
               strokeCheckedCount < strokeTotal ? '继续：把剩下的要点也练一练' :
               '这一笔到位！起笔、行笔、收笔都做到了' }}
          </p>
        </div>

        <!-- ③ 名作背景故事 -->
        <details v-if="story" class="story-card">
          <summary>名作背景 · 画家与这幅画的故事</summary>
          <p><b>画家其人</b> {{ story.painterFact }}</p>
          <p><b>名作背后</b> {{ story.workFact }}</p>
        </details>

        <div class="practice-slot" @pointerdown="onPractice" @touchstart="onPractice">
          <h3 class="practice-title">动手试一试 · 宣纸练习</h3>
          <PracticeCanvas :category="course.name" />
        </div>

        <div class="study-foot">
          <span class="study-state">
            {{ reachedLast ? '✓ 已看完 10 步' : `已看 ${step + 1}/${steps.length} 步` }}
            <span class="sep">·</span>
            {{ practiced ? '✓ 已练习' : '未落笔' }}
            <span class="sep">·</span>
            跟练 {{ strokeCheckedCount }}/{{ strokeTotal }}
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

.compare-card { background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md); margin: 14px 0; padding: 10px 14px; }
.compare-card summary { cursor: pointer; font-size: 13px; color: var(--color-accent); font-family: var(--font-serif); }
.compare-body { display: flex; align-items: center; gap: 10px; margin-top: 10px; }
.compare-item { flex: 1; min-width: 0; text-align: center; }
.compare-item img, .demo-mini { width: 100%; aspect-ratio: 4/3; object-fit: cover; border-radius: var(--radius-sm); border: 1px solid var(--color-line); background: #faf6ee; display: block; overflow: hidden; }
.demo-mini :deep(.step-demo) { border-width: 4px; aspect-ratio: 4/3; max-width: none; box-shadow: none; }
.compare-item span { display: block; font-size: 11px; color: var(--color-muted); margin-top: 4px; }
.compare-arrow { font-size: 11px; color: var(--color-accent); white-space: nowrap; }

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
.step-explain { min-height: 200px; background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: 18px 20px; }
.step-explain h3 { font-family: var(--font-serif); font-size: 19px; color: var(--color-ink); margin: 0 0 10px; }
.instruction { font-size: 14px; line-height: 1.9; color: var(--color-ink-light); margin: 0 0 14px; }
.tech-row { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
.tech { font-size: 12px; color: var(--color-ink-light); padding: 5px 10px; border: 1px solid var(--color-line); border-radius: var(--radius-sm); background: var(--color-paper); }
.tech em { font-style: normal; color: var(--color-accent); margin-right: 6px; font-weight: 600; }
.tip { border-left: 3px solid var(--color-accent); background: var(--color-paper); padding: 10px 14px; border-radius: 0 var(--radius-sm) var(--radius-sm) 0; }
.tip-label { font-size: 12px; color: var(--color-accent); font-weight: 600; }
.tip p { margin: 5px 0 0; font-size: 13px; line-height: 1.8; color: var(--color-ink-light); }

.follow-card { background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: 12px 16px; margin-bottom: 16px; }
.follow-head { display: flex; align-items: center; gap: 8px; }
.follow-badge { font-size: 11px; color: #fff; background: #4a7a4a; border-radius: 999px; padding: 2px 9px; }
.follow-head b { font-family: var(--font-serif); font-size: 14px; color: var(--color-ink); }
.follow-progress { margin-left: auto; font-size: 11px; color: var(--color-muted); }
.follow-lead { font-size: 12px; color: var(--color-muted); margin: 8px 0 10px; }
.follow-steps { display: flex; gap: 8px; flex-wrap: wrap; }
.follow-step { display: inline-flex; align-items: center; gap: 5px; border: 1px solid var(--color-line); background: var(--color-paper); color: var(--color-ink-light); border-radius: 999px; padding: 5px 11px 5px 5px; font-size: 12px; cursor: pointer; }
.follow-step:hover { border-color: #4a7a4a; }
.follow-step.on { border-color: #4a7a4a; background: #eef5ee; color: #3d6b3d; }
.fs-mark { display: inline-grid; place-items: center; width: 18px; height: 18px; border-radius: 50%; background: var(--color-card); border: 1px solid var(--color-line); font-size: 10px; }
.follow-step.on .fs-mark { background: #4a7a4a; color: #fff; border-color: #4a7a4a; }
.follow-feedback { font-size: 12px; color: var(--color-ink-light); margin: 10px 0 0; }

.story-card { background: #faf6ee; border: 1px solid #e7dcc4; border-radius: var(--radius-md); padding: 10px 16px; margin-bottom: 16px; }
.story-card summary { cursor: pointer; font-size: 13px; color: var(--color-accent); font-family: var(--font-serif); }
.story-card[open] summary { margin-bottom: 10px; border-bottom: 1px dashed #e7dcc4; padding-bottom: 8px; }
.story-card p { margin: 0 0 8px; font-size: 13px; line-height: 1.75; color: var(--color-ink-light); }
.story-card p:last-child { margin-bottom: 0; }
.story-card b { color: var(--color-accent); font-family: var(--font-serif); margin-right: 6px; }

.practice-slot { margin-top: 4px; }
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

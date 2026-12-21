<script setup>
import { computed, ref, watch, onUnmounted } from 'vue'
import PaintingStepDemo from '@/components/PaintingStepDemo.vue'
import StrokeDemo from '@/components/StrokeDemo.vue'
import StepMiniQuiz from '@/components/StepMiniQuiz.vue'
import StepOrderGame from '@/components/StepOrderGame.vue'
import ArtZoom from '@/components/ArtZoom.vue'
import InkModes from '@/components/InkModes.vue'
import ArtworkSave from '@/components/ArtworkSave.vue'
import { PHASE_DESC } from '@/data/paintingCourse'
import { quizFor, BRUSH_LESSON } from '@/data/levelQuiz'
import { cheerFor } from '@/composables/useGameJourney'

/**
 * 闯关 · 学作画式分步临摹组件（创新版）
 * ------------------------------------------------------------------
 * 用「学 / 练 / 创」三个标签组织，避免信息过载：
 *   学（默认）：10 步 SVG 演示 + 逐步讲解 + 运笔动画 + 每步理解小测
 *               + 名作放大镜 + 名作背景故事
 *   练：笔法跟练勾选 + 步骤排序挑战
 *   创：多模式画板（自由笔墨 / 图式拼画 / 描红引导）+ 作品保存分享
 * 判分六维交给 composable：演示/练习/跟练/问答/理解小测/流程排序/图式拼画。
 * 只引用队友的 PaintingStepDemo，不改队友文件。
 */
const props = defineProps({
  demo: { type: Object, default: null },
  lesson: { type: Object, default: null }
})
const emit = defineEmits(['complete', 'progress'])

const tab = ref('learn') // learn | practice | create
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
const miniQuizSolved = ref(new Set()) // 已答对理解小测的步号
const orderInfo = ref(null) // 步骤排序挑战结果
const composed = ref(0) // 图式拼画落笔数
const composeRef = ref(null)

function isChecked(i) { return checkedStrokes.value.has(i) }
function toggleStroke(i) {
  const s = new Set(checkedStrokes.value)
  if (s.has(i)) s.delete(i); else s.add(i)
  checkedStrokes.value = s
  practiced.value = true
}
const strokeCheckedCount = computed(() => checkedStrokes.value.size)
const strokeTotal = computed(() => brushLesson.value?.steps?.length || 3)

function onMiniSolved(payload) {
  if (!payload.correct) return
  const s = new Set(miniQuizSolved.value)
  s.add(payload.stepNo)
  miniQuizSolved.value = s
}
function onOrderResult(info) { orderInfo.value = info }
function onComposed(count) { composed.value = count; if (count > 0) practiced.value = true }
function onPractice() { practiced.value = true }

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

function finishStudy() {
  stopPlay()
  emit('complete', {
    totalSteps: steps.value.length,
    stepsViewed: reachedLast.value ? steps.value.length : step.value + 1,
    reachedLast: reachedLast.value,
    practiced: practiced.value,
    strokesChecked: strokeCheckedCount.value,
    strokeTotal: strokeTotal.value,
    miniQuizCorrect: miniQuizSolved.value.size,
    orderCorrect: orderInfo.value?.correct || 0,
    orderTotal: orderInfo.value?.count || 0,
    composed: composed.value
  })
}

// 实时上报学习状态，供关卡页点亮“本关三个小目标”
function reportProgress() {
  emit('progress', {
    step: step.value,
    total: steps.value.length,
    reachedLast: reachedLast.value,
    practiced: practiced.value
  })
}
watch([step, reachedLast, practiced], reportProgress, { immediate: true })

// 小墨宝：一句话提示，让每一步都知道该做什么（不增加操作负担）
const coachText = computed(() => {
  if (tab.value === 'practice') return '照着刚才的运笔动画，做到一步就点一下，错了可以重来。'
  if (tab.value === 'create') return '挑一种方式画一画，画完记得保存，那是属于你的作品。'
  return cheerFor(step.value + Number(props.lesson?.lid || 0))
})
const modeHint = computed(() => ({
  learn: '看一遍就懂：每步都有口诀和运笔动画',
  practice: '动动脑记得牢：跟练 + 步骤排序',
  create: '画出你的作品：三种画板任选一种'
}[tab.value]))
const finishLabel = computed(() =>
  reachedLast.value && practiced.value ? '领取星星 · 完成本关 →' : '完成本关学习 →'
)

watch(() => props.lesson?.lid, () => {
  stopPlay()
  tab.value = 'learn'
  step.value = 0
  reachedLast.value = false
  practiced.value = false
  checkedStrokes.value = new Set()
  miniQuizSolved.value = new Set()
  orderInfo.value = null
  composed.value = 0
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

    <!-- 小墨宝：一句话提示当前该做什么 -->
    <transition name="coach-swap" mode="out-in">
      <div class="coach-bubble" :key="tab + '-' + step">
        <span class="coach-face">墨</span>
        <div class="coach-copy"><b>小墨宝提示</b><p>{{ coachText }}</p></div>
        <span class="coach-progress">{{ step + 1 }}/{{ steps.length }} 步</span>
      </div>
    </transition>

    <!-- 学 / 练 / 创 三标签 -->
    <div class="mode-tabs" role="tablist" aria-label="学习环节">
      <button type="button" role="tab" :class="{ on: tab === 'learn' }" :aria-selected="tab === 'learn'" @click="tab = 'learn'">
        <span class="mt-no">01</span> 学 · 看演示
      </button>
      <button type="button" role="tab" :class="{ on: tab === 'practice' }" :aria-selected="tab === 'practice'" @click="tab = 'practice'">
        <span class="mt-no">02</span> 练 · 验理解
      </button>
      <button type="button" role="tab" :class="{ on: tab === 'create' }" :aria-selected="tab === 'create'" @click="tab = 'create'">
        <span class="mt-no">03</span> 创 · 自己画
      </button>
    </div>
    <p class="mode-hint">{{ modeHint }}</p>

    <div class="studio-grid">
      <!-- 左：分步演示 + 点阵 + 放大镜 + 对照 -->
      <section class="demo-col">
        <div class="demo-frame">
          <PaintingStepDemo :kind="kind" :step="step" :seed="seed" :caption="caption" />
        </div>

        <div v-if="cover" class="zoom-card">
          <div class="zoom-head"><span class="z-badge">名作放大镜</span><b>细看名作笔墨</b></div>
          <ArtZoom :src="cover" :caption="course.name + '（局部可放大）'" />
        </div>

        <div class="stepper-head">
          <span class="phase-tag">{{ currentStep.phase }}</span>
          <span class="phase-desc">{{ PHASE_DESC[currentStep.phase] || '' }}</span>
          <span class="step-count">{{ step + 1 }} / {{ steps.length }}</span>
        </div>
        <ol class="stepper" aria-label="作画步骤">
          <li v-for="(s, i) in steps" :key="i">
            <button type="button" :class="{ current: i === step, done: i < step, quizok: miniQuizSolved.has(i + 1) }" :title="s.label" @click="goStep(i)">
              <span class="dot">{{ miniQuizSolved.has(i + 1) ? '✓' : i < step ? '·' : i + 1 }}</span>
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

      <!-- 右：按标签切换内容 -->
      <section class="explain-col">
        <!-- ===== 学 ===== -->
        <div v-if="tab === 'learn'">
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

          <StrokeDemo :brush="currentStep.brush" :step-title="currentStep.label" />

          <StepMiniQuiz :brush="currentStep.brush" :step-label="currentStep.label" :step-no="step + 1" @solved="onMiniSolved" />

          <details v-if="story" class="story-card">
            <summary>名作背景 · 画家与这幅画的故事</summary>
            <p><b>画家其人</b> {{ story.painterFact }}</p>
            <p><b>名作背后</b> {{ story.workFact }}</p>
          </details>
        </div>

        <!-- ===== 练 ===== -->
        <div v-else-if="tab === 'practice'">
          <div class="practise-intro">
            <h3>笔法跟练 · {{ brushLesson.name }}</h3>
            <p>照着「学」里的运笔动画，在画板上练这一笔，做到一步就点一下：</p>
          </div>
          <div class="follow-card">
            <div class="follow-head">
              <span class="follow-badge">笔法跟练</span>
              <b>{{ brushLesson.name }}</b>
              <span class="follow-progress">{{ strokeCheckedCount }}/{{ strokeTotal }} 做到</span>
            </div>
            <div class="follow-steps">
              <button v-for="(s, i) in brushLesson.steps" :key="i" type="button" class="follow-step" :class="{ on: isChecked(i) }" @click="toggleStroke(i)">
                <span class="fs-mark">{{ isChecked(i) ? '✓' : i + 1 }}</span>{{ s }}
              </button>
            </div>
            <p class="follow-feedback">
              {{ strokeCheckedCount === 0 ? '还没开始跟练这一步' :
                 strokeCheckedCount < strokeTotal ? '继续：把剩下的要点也练一练' :
                 '这一笔到位！起笔、行笔、收笔都做到了' }}
            </p>
          </div>

          <StepOrderGame :steps="steps" :seed="seed" @result="onOrderResult" />
        </div>

        <!-- ===== 创 ===== -->
        <div v-else>
          <div class="create-intro">
            <h3>三种方式，亲手画一幅</h3>
            <p>自由笔墨像拿毛笔画，图式拼画用笔墨图式组合，描红引导照着底稿描——挑一种开始吧。</p>
          </div>
          <InkModes
            ref="composeRef"
            :category="course.name"
            :guide-src="cover"
            :guide-kind="kind"
            :seed="seed"
            @pointerdown="onPractice"
          />
          <ArtworkSave
            :title="lesson?.title || course.name"
            :painter="lesson?.painter || ''"
            :lid="lesson?.lid"
            :get-svg="() => composeRef?.getSvgForSave?.() || ''"
          />
        </div>

        <div class="study-foot">
          <span class="study-state">
            {{ reachedLast ? '✓ 已看完演示' : `已看 ${step + 1}/${steps.length} 步` }}
            <span class="sep">·</span>
            小测 {{ miniQuizSolved.size }}/{{ steps.length }}
            <span class="sep">·</span>
            {{ practiced ? '✓ 已练习' : '未落笔' }}
          </span>
          <button type="button" class="finish-btn" :class="{ ready: reachedLast && practiced }" @click="finishStudy">{{ finishLabel }}</button>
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
  border-radius: var(--radius-md); padding: 16px 22px; margin-bottom: 14px;
  display: flex; gap: 24px; align-items: center; flex-wrap: wrap;
}
.title-block { flex: 0 0 auto; }
.lv-tag { font-size: 12px; color: var(--color-accent); }
.studio-head h2 { font-family: var(--font-serif); font-size: 24px; margin: 3px 0; color: var(--color-ink); }
.studio-head .by { margin: 0; font-size: 12px; color: var(--color-muted); }
.studio-head .intro { flex: 1 1 320px; margin: 0; font-size: 13px; line-height: 1.75; color: var(--color-ink-light); }

.coach-bubble { display: flex; align-items: center; gap: 12px; background: #faf6ee; border: 1px solid #e7dcc4; border-radius: var(--radius-md); padding: 10px 16px; margin-bottom: 14px; }
.coach-face { flex: 0 0 auto; width: 32px; height: 32px; border-radius: 50%; background: var(--color-accent); color: #fff; display: grid; place-items: center; font-family: var(--font-serif); font-size: 15px; }
.coach-copy { flex: 1; min-width: 0; }
.coach-copy b { font-size: 11px; color: var(--color-accent); }
.coach-copy p { font-size: 13px; color: var(--color-ink-light); margin: 2px 0 0; line-height: 1.6; }
.coach-progress { flex: 0 0 auto; font-size: 11px; color: var(--color-muted); border: 1px dashed var(--color-line); border-radius: 999px; padding: 3px 9px; }
.coach-swap-enter-active, .coach-swap-leave-active { transition: opacity .18s ease, transform .18s ease; }
.coach-swap-enter-from { opacity: 0; transform: translateY(4px); }
.coach-swap-leave-to { opacity: 0; transform: translateY(-4px); }

.mode-tabs { display: flex; gap: 8px; border-bottom: 1px solid var(--color-line); margin-bottom: 6px; }
.mode-hint { margin: 8px 0 16px; font-size: 12px; color: var(--color-muted); }
.mode-tabs button { flex: 1; border: 0; border-bottom: 3px solid transparent; background: transparent; color: var(--color-muted); padding: 10px 8px; font-size: 14px; font-family: var(--font-serif); cursor: pointer; white-space: nowrap; }
.mode-tabs button.on { color: var(--color-accent); border-bottom-color: var(--color-accent); font-weight: 600; }
.mt-no { font-size: 11px; opacity: .6; margin-right: 4px; }

.studio-grid { display: grid; grid-template-columns: minmax(300px, 380px) minmax(0, 1fr); gap: 28px; align-items: start; }
.demo-col { min-width: 0; }
.demo-frame { width: 100%; }

.zoom-card { background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: 10px 14px; margin: 14px 0; }
.zoom-head { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.z-badge { font-size: 11px; color: #fff; background: #b07d2b; border-radius: 999px; padding: 2px 9px; }
.zoom-head b { font-family: var(--font-serif); font-size: 13px; color: var(--color-ink); }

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
.stepper button.quizok .dot { color: #fff; background: #4a7a4a; border-color: #4a7a4a; }
.stepper .label { font-size: 10px; color: var(--color-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
.stepper button.current .label { color: var(--color-accent); font-weight: 600; }
.step-nav { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.step-nav button { padding: 8px 12px; font-size: 12px; color: var(--color-ink-light); background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-sm); cursor: pointer; white-space: nowrap; }
.step-nav button:hover:not(:disabled) { border-color: var(--color-accent); color: var(--color-accent); }
.step-nav button:disabled { opacity: .45; cursor: not-allowed; }
.step-nav button.primary { color: #fff; background: var(--color-accent); border-color: var(--color-accent); }
.step-nav button.play { color: var(--color-accent); border-color: var(--color-accent); background: rgba(140,75,62,.06); }

.explain-col { min-width: 0; }
.step-explain { min-height: 180px; background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: 18px 20px; }
.step-explain h3 { font-family: var(--font-serif); font-size: 19px; color: var(--color-ink); margin: 0 0 10px; }
.instruction { font-size: 14px; line-height: 1.9; color: var(--color-ink-light); margin: 0 0 14px; }
.tech-row { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
.tech { font-size: 12px; color: var(--color-ink-light); padding: 5px 10px; border: 1px solid var(--color-line); border-radius: var(--radius-sm); background: var(--color-paper); }
.tech em { font-style: normal; color: var(--color-accent); margin-right: 6px; font-weight: 600; }
.tip { border-left: 3px solid var(--color-accent); background: var(--color-paper); padding: 10px 14px; border-radius: 0 var(--radius-sm) var(--radius-sm) 0; }
.tip-label { font-size: 12px; color: var(--color-accent); font-weight: 600; }
.tip p { margin: 5px 0 0; font-size: 13px; line-height: 1.8; color: var(--color-ink-light); }

.practise-intro, .create-intro { background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: 14px 18px; margin-bottom: 16px; }
.practise-intro h3, .create-intro h3 { font-family: var(--font-serif); font-size: 17px; color: var(--color-ink); margin: 0 0 6px; }
.practise-intro p, .create-intro p { font-size: 12px; color: var(--color-ink-light); line-height: 1.7; margin: 0; }

.follow-card { background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: 12px 16px; margin-bottom: 16px; }
.follow-head { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; }
.follow-badge { font-size: 11px; color: #fff; background: #4a7a4a; border-radius: 999px; padding: 2px 9px; }
.follow-head b { font-family: var(--font-serif); font-size: 14px; color: var(--color-ink); }
.follow-progress { margin-left: auto; font-size: 11px; color: var(--color-muted); }
.follow-steps { display: flex; gap: 8px; flex-wrap: wrap; }
.follow-step { display: inline-flex; align-items: center; gap: 5px; border: 1px solid var(--color-line); background: var(--color-paper); color: var(--color-ink-light); border-radius: 999px; padding: 5px 11px 5px 5px; font-size: 12px; cursor: pointer; }
.follow-step:hover { border-color: #4a7a4a; }
.follow-step.on { border-color: #4a7a4a; background: #eef5ee; color: #3d6b3d; }
.fs-mark { display: inline-grid; place-items: center; width: 18px; height: 18px; border-radius: 50%; background: var(--color-card); border: 1px solid var(--color-line); font-size: 10px; }
.follow-step.on .fs-mark { background: #4a7a4a; color: #fff; border-color: #4a7a4a; }
.follow-feedback { font-size: 12px; color: var(--color-ink-light); margin: 10px 0 0; }

.story-card { background: #faf6ee; border: 1px solid #e7dcc4; border-radius: var(--radius-md); padding: 10px 16px; margin-top: 16px; }
.story-card summary { cursor: pointer; font-size: 13px; color: var(--color-accent); font-family: var(--font-serif); }
.story-card[open] summary { margin-bottom: 10px; border-bottom: 1px dashed #e7dcc4; padding-bottom: 8px; }
.story-card p { margin: 0 0 8px; font-size: 13px; line-height: 1.75; color: var(--color-ink-light); }
.story-card p:last-child { margin-bottom: 0; }
.story-card b { color: var(--color-accent); font-family: var(--font-serif); margin-right: 6px; }

.study-foot { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; margin-top: 18px; padding: 14px 18px; background: #faf6ee; border: 1px solid #e7dcc4; border-radius: var(--radius-md); }
.study-state { font-size: 12px; color: var(--color-ink-light); }
.study-state .sep { margin: 0 6px; color: var(--color-line); }
.finish-btn { border: 0; background: var(--color-accent); color: #fff; border-radius: var(--radius-sm); padding: 10px 22px; font-size: 14px; cursor: pointer; white-space: nowrap; }
.finish-btn:hover { opacity: .9; }
.finish-btn.ready { background: #4a7a4a; box-shadow: 0 4px 14px rgba(74,122,74,.25); }
.finish-btn.ready:hover { background: #3d6b3d; }

.fade-slide-enter-active, .fade-slide-leave-active { transition: opacity .2s ease, transform .2s ease; }
.fade-slide-enter-from { opacity: 0; transform: translateX(8px); }
.fade-slide-leave-to { opacity: 0; transform: translateX(-8px); }

@media (max-width: 1000px) {
  .studio-grid { grid-template-columns: 1fr; gap: 22px; }
  .demo-col { max-width: 380px; margin: 0 auto; width: 100%; }
}
</style>

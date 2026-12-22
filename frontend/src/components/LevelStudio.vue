<script setup>
import { computed, nextTick, ref, watch, onUnmounted } from 'vue'
import PaintingStepDemo from '@/components/PaintingStepDemo.vue'
import StrokeDemo from '@/components/StrokeDemo.vue'
import StepMiniQuiz from '@/components/StepMiniQuiz.vue'
import StepOrderGame from '@/components/StepOrderGame.vue'
import BeginnerPractice from '@/components/BeginnerPractice.vue'
import ArtZoom from '@/components/ArtZoom.vue'
import CopyChallenge from '@/components/CopyChallenge.vue'
import TracingChallenge from '@/components/TracingChallenge.vue'
import InkModes from '@/components/InkModes.vue'
import ArtworkSave from '@/components/ArtworkSave.vue'
import { PHASE_DESC } from '@/data/paintingCourse'
import { quizFor, BRUSH_LESSON } from '@/data/levelQuiz'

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

// “学”的一句话速懂：取讲解首句，长文收进折叠，降低阅读负担
const quickRead = computed(() => {
  const text = currentStep.value?.instruction || ''
  const first = text.split(/[。！？]/)[0]
  return first ? `${first}。` : '跟着演示看这一笔怎么起、怎么行、怎么收。'
})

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
const composed = ref(0) // 点染上色 / 图式拼画落笔数
const composeRef = ref(null)
const beginnerRef = ref(null)

// 新手勾画：报告起/行/收三段覆盖情况，沿原有判分接口计分
function onOutlineResult(info) {
  const s = new Set()
  const covered = info.covered || []
  covered.forEach((ok, i) => { if (ok) s.add(i) })
  checkedStrokes.value = s
  if (info.count > 0) practiced.value = true
}
// 点染上色：落点数沿原有 composed 计分
function onWashResult(info) {
  composed.value = Math.max(composed.value, info.count || 0)
  if (composed.value > 0) practiced.value = true
}
function goPractice(mode) {
  tab.value = 'practice'
  nextTick(() => beginnerRef.value?.setMode(mode))
}
const strokeCheckedCount = computed(() => checkedStrokes.value.size)
const strokeTotal = 3

function onMiniSolved(payload) {
  if (!payload.correct) return
  const s = new Set(miniQuizSolved.value)
  s.add(payload.stepNo)
  miniQuizSolved.value = s
}
function onOrderResult(info) { orderInfo.value = info }
function onComposed(count) { composed.value = Math.max(composed.value, count || 0); if (composed.value > 0) practiced.value = true }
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
function startPlay(interval = 1800) {
  stopPlay()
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
  }, interval)
}
function togglePlay() {
  if (playing.value) { stopPlay(); return }
  startPlay()
}
function quickWatchDemo() {
  step.value = 0
  startPlay(650)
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

/** 供关卡页进度环跳转：题→问答、眼→学、笔→练 */
defineExpose({ setTab: (t) => { if (['learn', 'practice', 'create'].includes(t)) tab.value = t } })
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

    <!-- 学 / 练 / 创 三标签 -->
    <div class="mode-tabs" role="tablist" aria-label="学习环节">
      <button type="button" role="tab" :class="{ on: tab === 'learn' }" :aria-selected="tab === 'learn'" @click="tab = 'learn'">
        <span class="mt-no">01</span> 学 · 看懂两笔
      </button>
      <button type="button" role="tab" :class="{ on: tab === 'practice' }" :aria-selected="tab === 'practice'" @click="tab = 'practice'">
        <span class="mt-no">02</span> 练 · 勾画点染
      </button>
      <button type="button" role="tab" :class="{ on: tab === 'create' }" :aria-selected="tab === 'create'" @click="tab = 'create'">
        <span class="mt-no">03</span> 创 · 描红跟画
      </button>
    </div>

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
        <!-- ===== 学：先看懂两笔，术语与细讲收进折叠 ===== -->
        <div v-if="tab === 'learn'">
          <div class="beginner-lesson">
            <div class="bl-card">
              <span class="bl-no">第一笔</span>
              <svg class="bl-art" viewBox="0 0 120 70" aria-hidden="true">
                <path d="M12 56 Q40 14 64 38 T108 20" fill="none" stroke="#c9bb9f" stroke-width="2" stroke-dasharray="4 4" />
                <path d="M12 56 Q40 14 64 38 T108 20" fill="none" stroke="#2b2b2b" stroke-width="4" stroke-linecap="round" class="bl-draw" />
              </svg>
              <h4>毛笔勾画</h4>
              <p>按住沿虚线慢慢走，慢一点线粗、快一点线细。</p>
              <button type="button" @click="goPractice('outline')">去练这一笔 →</button>
            </div>
            <div class="bl-card">
              <span class="bl-no">第二笔</span>
              <svg class="bl-art" viewBox="0 0 120 70" aria-hidden="true">
                <circle cx="35" cy="36" r="16" fill="rgba(45,50,58,.12)" />
                <circle cx="62" cy="30" r="19" fill="rgba(45,50,58,.16)" />
                <circle cx="86" cy="40" r="14" fill="rgba(45,50,58,.12)" />
                <circle cx="35" cy="36" r="4" fill="#2b2b2b" />
                <circle cx="62" cy="30" r="5" fill="#2b2b2b" />
                <circle cx="86" cy="40" r="3" fill="#2b2b2b" />
              </svg>
              <h4>点染上色</h4>
              <p>笔尖点一下是点，轻轻扫开是染，越点越浓。</p>
              <button type="button" @click="goPractice('wash')">去练这一笔 →</button>
            </div>
          </div>

          <div class="bl-next">
            <span>学会这两笔，就能看懂本关的每一步</span>
            <button type="button" @click="quickWatchDemo">▶ 快速看一遍完整演示</button>
          </div>

          <details class="more-lesson">
            <summary>想看本关 10 步细讲与笔墨术语？展开这里</summary>
            <div class="more-lesson-body">
              <transition name="fade-slide" mode="out-in">
                <div :key="step" class="step-explain">
                  <h3>{{ currentStep.title }}</h3>
                  <div class="quick-read">
                    <span class="qr-badge">一句话看懂</span>
                    <p>{{ quickRead }}</p>
                  </div>
                  <div class="tech-row">
                    <span class="tech"><em>用笔</em>{{ currentStep.brush }}</span>
                    <span class="tech"><em>用墨</em>{{ currentStep.ink }}</span>
                    <span class="tech"><em>阶段</em>{{ currentStep.phase }}</span>
                  </div>
                  <div class="tip">
                    <span class="tip-label">技法口诀</span>
                    <p>{{ currentStep.tip }}</p>
                  </div>
                  <details class="instruction-more">
                    <summary>想看细讲？展开这一步的完整讲解</summary>
                    <p>{{ currentStep.instruction }}</p>
                  </details>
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
          </details>
        </div>

        <!-- ===== 练：毛笔勾画 + 点染上色，排序收进折叠 ===== -->
        <div v-else-if="tab === 'practice'">
          <div class="practise-intro">
            <h3>新手练笔 · 两笔就上手</h3>
            <p>先沿虚线勾轮廓，再点染上色。不用记术语，动手就有反馈。</p>
          </div>
          <BeginnerPractice
            ref="beginnerRef"
            :kind="kind"
            :seed="seed"
            @outline-result="onOutlineResult"
            @wash-result="onWashResult"
            @draw="onPractice"
          />
          <details class="more-lesson">
            <summary>进阶：10 步排序挑战（想加深理解可以试试）</summary>
            <div class="more-lesson-body">
              <StepOrderGame :steps="steps" :seed="seed" @result="onOrderResult" />
            </div>
          </details>
        </div>

        <!-- ===== 创：描红跟画为闯关独家主打，名作垫底逐笔描，自由画板收进折叠 ===== -->
        <div v-else>
          <TracingChallenge
            :src="cover"
            :title="lesson?.title || course.name"
            :painter="lesson?.painter || ''"
            :lid="lesson?.lid"
            :kind="kind"
            @draw="onPractice"
            @composed="onComposed"
          />
          <details class="more-board">
            <summary>想自由画？打开完整画板（图式拼画 / 描红 / 装裱下载）</summary>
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
          </details>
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

.more-board { margin-top: 12px; border: 1px dashed var(--color-line); border-radius: var(--radius-md); padding: 10px 14px; background: var(--color-card); }
.more-board summary { cursor: pointer; font-size: 12px; color: var(--color-accent); }
.more-board[open] summary { margin-bottom: 12px; }

.mode-tabs { display: flex; gap: 8px; border-bottom: 1px solid var(--color-line); margin-bottom: 16px; }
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
.quick-read { display: flex; align-items: flex-start; gap: 8px; background: #faf6ee; border: 1px solid #e7dcc4; border-radius: var(--radius-sm); padding: 10px 12px; margin-bottom: 14px; }
.qr-badge { flex: 0 0 auto; font-size: 11px; color: #fff; background: var(--color-accent); border-radius: 999px; padding: 2px 9px; margin-top: 1px; }
.quick-read p { font-size: 14px; line-height: 1.7; color: var(--color-ink); margin: 0; font-weight: 600; }
.instruction-more { margin-top: 12px; border: 1px dashed var(--color-line); border-radius: var(--radius-sm); padding: 8px 12px; }
.instruction-more summary { cursor: pointer; font-size: 12px; color: var(--color-accent); }
.instruction-more p { font-size: 13px; line-height: 1.85; color: var(--color-ink-light); margin: 8px 0 0; }
.instruction { font-size: 14px; line-height: 1.9; color: var(--color-ink-light); margin: 0 0 14px; }
.tech-row { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
.tech { font-size: 12px; color: var(--color-ink-light); padding: 5px 10px; border: 1px solid var(--color-line); border-radius: var(--radius-sm); background: var(--color-paper); }
.tech em { font-style: normal; color: var(--color-accent); margin-right: 6px; font-weight: 600; }
.tip { border-left: 3px solid var(--color-accent); background: var(--color-paper); padding: 10px 14px; border-radius: 0 var(--radius-sm) var(--radius-sm) 0; }
.tip-label { font-size: 12px; color: var(--color-accent); font-weight: 600; }
.tip p { margin: 5px 0 0; font-size: 13px; line-height: 1.8; color: var(--color-ink-light); }

/* 新手两笔速览 */
.beginner-lesson { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; margin-bottom: 14px; }
.bl-card { background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: 16px 18px; text-align: center; }
.bl-no { display: inline-block; font-size: 11px; color: var(--color-accent); border: 1px solid rgba(140,75,62,.35); border-radius: 999px; padding: 2px 10px; }
.bl-art { display: block; width: 100%; max-width: 170px; height: 76px; margin: 10px auto 8px; }
.bl-draw { stroke-dasharray: 180; stroke-dashoffset: 180; animation: blWrite 2.2s ease-in-out infinite; }
@keyframes blWrite {
  0% { stroke-dashoffset: 180; }
  55%, 80% { stroke-dashoffset: 0; }
  100% { stroke-dashoffset: 0; opacity: .25; }
}
.bl-card h4 { margin: 0 0 6px; font-family: var(--font-serif); font-size: 18px; color: var(--color-ink); }
.bl-card p { margin: 0 0 12px; font-size: 12px; line-height: 1.7; color: var(--color-ink-light); }
.bl-card button { border: 1px solid var(--color-accent); background: rgba(140,75,62,.06); color: var(--color-accent); border-radius: var(--radius-sm); padding: 6px 14px; font-size: 12px; cursor: pointer; }
.bl-card button:hover { background: var(--color-accent); color: #fff; }
.bl-next { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; background: #faf6ee; border: 1px solid #e7dcc4; border-radius: var(--radius-md); padding: 12px 18px; margin-bottom: 14px; }
.bl-next span { font-size: 13px; color: var(--color-ink-light); }
.bl-next button { border: 0; background: var(--color-accent); color: #fff; border-radius: var(--radius-sm); padding: 8px 16px; font-size: 13px; cursor: pointer; }
.bl-next button:hover { opacity: .9; }
.more-lesson { margin-top: 14px; border: 1px dashed var(--color-line); border-radius: var(--radius-md); padding: 10px 14px; background: var(--color-card); }
.more-lesson > summary { cursor: pointer; font-size: 13px; color: var(--color-accent); }
.more-lesson[open] > summary { margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px dashed var(--color-line); }
.more-lesson-body { display: flex; flex-direction: column; gap: 14px; }
.more-lesson .step-explain { min-height: 0; }

.practise-intro, .create-intro { background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: 14px 18px; margin-bottom: 16px; }
.practise-intro h3, .create-intro h3 { font-family: var(--font-serif); font-size: 17px; color: var(--color-ink); margin: 0 0 6px; }
.practise-intro p, .create-intro p { font-size: 12px; color: var(--color-ink-light); line-height: 1.7; margin: 0; }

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
@media (max-width: 560px) {
  .beginner-lesson { grid-template-columns: 1fr; }
}
</style>

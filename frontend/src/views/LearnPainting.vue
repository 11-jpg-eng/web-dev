<script setup>
import { computed, ref, watch, onUnmounted } from 'vue'
import PaintingStepDemo from '@/components/PaintingStepDemo.vue'
import PracticeCanvas from '@/components/PracticeCanvas.vue'
import { COURSES, PHASE_DESC } from '@/data/paintingCourse'

/**
 * 交互式作画教学：选一幅典型作品 → 10 步手把手看演示、读讲解 → 自己在画板上练。
 * 全部数据前端内置，打开即用，不依赖后端接口。
 */
const activePid = ref(COURSES[0].pid)
const step = ref(0)
const playing = ref(false)
let timer = null

const course = computed(() => COURSES.find((c) => c.pid === activePid.value) || COURSES[0])
const currentStep = computed(() => course.value.steps[step.value] || course.value.steps[0])
const kindOf = computed(() => {
  if (course.value.category === '人物') return 'figure'
  if (course.value.category === '山水') return 'landscape'
  if (course.value.name.includes('梅')) return 'plum'
  return 'bamboo'
})

function stopPlay() {
  if (timer) clearInterval(timer)
  timer = null
  playing.value = false
}

function selectCourse(pid) {
  if (pid === activePid.value) return
  stopPlay()
  activePid.value = pid
  step.value = 0
}

function next() {
  stopPlay()
  if (step.value < course.value.steps.length - 1) step.value += 1
}

function prev() {
  stopPlay()
  if (step.value > 0) step.value -= 1
}

function goStep(i) {
  stopPlay()
  step.value = i
}

/** 自动连笔播放：每隔 1.8 秒演示下一步，走完自动停 */
function togglePlay() {
  if (playing.value) { stopPlay(); return }
  if (step.value >= course.value.steps.length - 1) step.value = 0
  playing.value = true
  timer = setInterval(() => {
    if (step.value >= course.value.steps.length - 1) { stopPlay(); return }
    step.value += 1
  }, 1800)
}

watch(activePid, () => { step.value = 0 })
onUnmounted(stopPlay)
</script>

<template>
  <div class="page learn-page">
    <header class="intro">
      <h1 class="page-title">跟着大师学作画</h1>
      <p class="page-subtitle">选一幅典型作品，10 步手把手看它如何画成，再亲手试一试</p>
    </header>

    <!-- 作品选择 -->
    <section class="course-picker" aria-label="选择典型作品">
      <button
        v-for="c in COURSES" :key="c.pid"
        type="button"
        class="course-card"
        :class="{ active: c.pid === activePid }"
        @click="selectCourse(c.pid)"
      >
        <div class="thumb">
          <img :src="c.cover" :alt="c.name" loading="lazy" />
        </div>
        <div class="meta">
          <span class="c-name">{{ c.name }}</span>
          <span class="c-master">{{ c.master }}</span>
          <span class="c-tags">
            <em>{{ c.category }}</em>
            <em class="lv">{{ c.level }}</em>
          </span>
        </div>
      </button>
    </section>

    <!-- 主体：演示 + 讲解 -->
    <section class="workspace">
      <div class="demo-col">
        <PaintingStepDemo
          :kind="kindOf" :step="step" :seed="activePid" :caption="course.name"
        />

        <!-- 10 步进度点阵 -->
        <div class="stepper-head">
          <span class="phase-tag">{{ currentStep.phase }}</span>
          <span class="phase-desc">{{ PHASE_DESC[currentStep.phase] }}</span>
          <span class="step-count">第 {{ step + 1 }} / {{ course.steps.length }} 步</span>
        </div>
        <ol class="stepper" aria-label="作画步骤">
          <li
            v-for="(s, i) in course.steps" :key="i"
            :class="{ current: i === step, done: i < step }"
          >
            <button type="button" :title="s.title" @click="goStep(i)">
              <span class="dot">{{ i < step ? '✓' : i + 1 }}</span>
              <span class="label">{{ s.label }}</span>
            </button>
          </li>
        </ol>

        <div class="step-nav">
          <button type="button" :disabled="step === 0" @click="prev">← 上一步</button>
          <button type="button" class="play" @click="togglePlay">
            {{ playing ? '⏸ 暂停演示' : '▶ 连笔演示' }}
          </button>
          <button type="button" class="primary" :disabled="step === course.steps.length - 1" @click="next">
            下一步 →
          </button>
        </div>
      </div>

      <div class="explain-col">
        <div class="course-head">
          <h2>{{ course.name }}</h2>
          <p class="course-author">{{ course.master }} · {{ course.school }}</p>
          <p class="course-intro">{{ course.intro }}</p>
        </div>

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

        <div class="practice-slot">
          <h3 class="practice-title">动手试一试 · 练习画板</h3>
          <PracticeCanvas :category="course.name" />
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.learn-page {
  padding-top: 30px;
  padding-bottom: 50px;
}
.intro {
  text-align: center;
  margin-bottom: 26px;
}
.page-title {
  font-family: var(--font-serif);
  font-size: 30px;
  color: var(--color-ink);
  margin: 0 0 8px;
}
.page-subtitle {
  color: var(--color-muted);
  font-size: 14px;
  margin: 0;
}

/* 作品选择 */
.course-picker {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 30px;
}
.course-card {
  display: flex;
  flex-direction: column;
  padding: 8px;
  background: var(--color-card);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: border-color 0.2s, box-shadow 0.2s, transform 0.2s;
  text-align: left;
}
.course-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-card);
}
.course-card.active {
  border-color: var(--color-accent);
  box-shadow: 0 0 0 2px rgba(140, 75, 62, 0.18);
}
.thumb {
  width: 100%;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  border-radius: var(--radius-sm);
  background: var(--color-paper);
}
.thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.meta {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 8px 2px 2px;
}
.c-name {
  font-family: var(--font-serif);
  font-size: 15px;
  color: var(--color-ink);
}
.c-master {
  font-size: 11px;
  color: var(--color-muted);
}
.c-tags {
  display: flex;
  gap: 6px;
  margin-top: 2px;
}
.c-tags em {
  font-style: normal;
  font-size: 10px;
  color: var(--color-ink-light);
  padding: 1px 6px;
  border-radius: 10px;
  background: var(--color-paper);
}
.c-tags em.lv {
  color: var(--color-accent);
  background: rgba(140, 75, 62, 0.09);
}

/* 工作区 */
.workspace {
  display: grid;
  grid-template-columns: minmax(300px, 380px) minmax(0, 1fr);
  gap: 32px;
  align-items: start;
}
.demo-col {
  min-width: 0;
}

/* 10 步进度点阵 */
.stepper-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 18px 0 10px;
  flex-wrap: wrap;
}
.phase-tag {
  font-size: 11px;
  padding: 2px 9px;
  border-radius: 999px;
  color: #fff;
  background: var(--color-accent);
}
.phase-desc {
  font-size: 12px;
  color: var(--color-muted);
  flex: 1;
}
.step-count {
  font-size: 12px;
  color: var(--color-ink-light);
  white-space: nowrap;
}
.stepper {
  list-style: none;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px 4px;
  padding: 0;
  margin: 0 0 16px;
}
.stepper li {
  min-width: 0;
}
.stepper button {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  width: 100%;
  background: none;
  border: none;
  cursor: pointer;
  padding: 0;
}
.stepper .dot {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 12px;
  color: var(--color-muted);
  background: var(--color-card);
  border: 2px solid var(--color-line);
  transition: all 0.2s;
}
.stepper li.current .dot {
  color: #fff;
  background: var(--color-accent);
  border-color: var(--color-accent);
  box-shadow: 0 0 0 3px rgba(140, 75, 62, 0.15);
}
.stepper li.done .dot {
  color: var(--color-accent);
  border-color: var(--color-accent);
}
.stepper .label {
  font-size: 10px;
  color: var(--color-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}
.stepper li.current .label {
  color: var(--color-accent);
  font-weight: 600;
}
.step-nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.step-nav button {
  padding: 8px 12px;
  font-size: 12px;
  color: var(--color-ink-light);
  background: var(--color-card);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  cursor: pointer;
  white-space: nowrap;
}
.step-nav button:hover:not(:disabled) {
  border-color: var(--color-accent);
  color: var(--color-accent);
}
.step-nav button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.step-nav button.primary {
  color: #fff;
  background: var(--color-accent);
  border-color: var(--color-accent);
}
.step-nav button.play {
  color: var(--color-accent);
  border-color: var(--color-accent);
  background: rgba(140, 75, 62, 0.06);
}

/* 讲解 */
.explain-col {
  min-width: 0;
}
.course-head h2 {
  font-family: var(--font-serif);
  font-size: 26px;
  margin: 0 0 6px;
  color: var(--color-ink);
}
.course-author {
  font-size: 13px;
  color: var(--color-accent);
  margin: 0 0 12px;
}
.course-intro {
  font-size: 14px;
  line-height: 1.9;
  color: var(--color-ink-light);
  margin: 0 0 22px;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--color-line);
}
.step-explain {
  min-height: 220px;
}
.step-explain h3 {
  font-family: var(--font-serif);
  font-size: 19px;
  color: var(--color-ink);
  margin: 0 0 12px;
}
.instruction {
  font-size: 14px;
  line-height: 2;
  color: var(--color-ink-light);
  margin: 0 0 16px;
}
.tech-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
}
.tech {
  font-size: 12px;
  color: var(--color-ink-light);
  padding: 5px 10px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  background: var(--color-card);
}
.tech em {
  font-style: normal;
  color: var(--color-accent);
  margin-right: 6px;
  font-weight: 600;
}
.tip {
  border-left: 3px solid var(--color-accent);
  background: var(--color-paper);
  padding: 12px 16px;
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
}
.tip-label {
  font-size: 12px;
  color: var(--color-accent);
  font-weight: 600;
}
.tip p {
  margin: 6px 0 0;
  font-size: 13px;
  line-height: 1.85;
  color: var(--color-ink-light);
}
.practice-slot {
  margin-top: 28px;
}
.practice-title {
  font-family: var(--font-serif);
  font-size: 17px;
  color: var(--color-ink);
  margin: 0 0 12px;
}

/* 过渡 */
.fade-slide-enter-active, .fade-slide-leave-active {
  transition: opacity 0.22s ease, transform 0.22s ease;
}
.fade-slide-enter-from {
  opacity: 0;
  transform: translateX(10px);
}
.fade-slide-leave-to {
  opacity: 0;
  transform: translateX(-10px);
}

@media (max-width: 1000px) {
  .course-picker {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .workspace {
    grid-template-columns: 1fr;
    gap: 24px;
  }
  .demo-col {
    max-width: 380px;
    margin: 0 auto;
    width: 100%;
  }
}
@media (max-width: 600px) {
  .page-title { font-size: 24px; }
  .course-picker { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>

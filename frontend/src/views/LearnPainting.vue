<script setup>
import { computed, ref, watch } from 'vue'
import PaintingStepDemo from '@/components/PaintingStepDemo.vue'
import PracticeCanvas from '@/components/PracticeCanvas.vue'
import { COURSES, STAGE_LABELS } from '@/data/paintingCourse'

/**
 * 交互式作画教学：选一幅典型作品 → 分步看演示、读讲解 → 自己在画板上练。
 * 全部数据前端内置，打开即用，不依赖后端接口。
 */
const activePid = ref(COURSES[0].pid)
const step = ref(0)

const course = computed(() => COURSES.find((c) => c.pid === activePid.value) || COURSES[0])
const currentStep = computed(() => course.value.steps[step.value] || course.value.steps[0])
const kindOf = computed(() => {
  if (course.value.category === '人物') return 'figure'
  if (course.value.category === '山水') return 'landscape'
  if (course.value.name.includes('梅')) return 'plum'
  return 'bamboo'
})

function selectCourse(pid) {
  if (pid === activePid.value) return
  activePid.value = pid
  step.value = 0
}

function next() {
  if (step.value < course.value.steps.length - 1) step.value += 1
}

function prev() {
  if (step.value > 0) step.value -= 1
}

function goStep(i) {
  step.value = i
}

watch(activePid, () => { step.value = 0 })
</script>

<template>
  <div class="page learn-page">
    <header class="intro">
      <h1 class="page-title">跟着大师学作画</h1>
      <p class="page-subtitle">选一幅典型作品，一步一步看它如何画成，再亲手试一试</p>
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
        <PaintingStepDemo :kind="kindOf" :step="step" :seed="activePid" />

        <!-- 步骤进度 -->
        <ol class="stepper" aria-label="作画步骤">
          <li
            v-for="(s, i) in course.steps" :key="i"
            :class="{ current: i === step, done: i < step }"
          >
            <button type="button" @click="goStep(i)">
              <span class="dot">{{ i < step ? '✓' : i + 1 }}</span>
              <span class="label">{{ STAGE_LABELS[s.demo] }}</span>
            </button>
          </li>
        </ol>

        <div class="step-nav">
          <button type="button" :disabled="step === 0" @click="prev">上一步</button>
          <span class="step-count">第 {{ step + 1 }} / {{ course.steps.length }} 步</span>
          <button type="button" class="primary" :disabled="step === course.steps.length - 1" @click="next">
            下一步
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
            <div class="tip">
              <span class="tip-label">技法要点</span>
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
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--color-paper);
  color: var(--color-ink-light);
}
.c-tags em.lv {
  background: rgba(140, 75, 62, 0.12);
  color: var(--color-accent);
}

/* 工作区 */
.workspace {
  display: grid;
  grid-template-columns: minmax(300px, 380px) minmax(0, 1fr);
  gap: 32px;
  align-items: start;
}
.demo-col {
  position: sticky;
  top: calc(var(--header-height) + 20px);
}
.stepper {
  list-style: none;
  display: flex;
  justify-content: space-between;
  padding: 0;
  margin: 20px 0 14px;
  position: relative;
}
.stepper::before {
  content: '';
  position: absolute;
  left: 12%;
  right: 12%;
  top: 13px;
  height: 2px;
  background: var(--color-line);
  z-index: 0;
}
.stepper li {
  position: relative;
  z-index: 1;
  flex: 1;
  text-align: center;
}
.stepper button {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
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
}
.stepper li.current .dot {
  color: #fff;
  background: var(--color-accent);
  border-color: var(--color-accent);
}
.stepper li.done .dot {
  color: var(--color-accent);
  border-color: var(--color-accent);
}
.stepper .label {
  font-size: 11px;
  color: var(--color-muted);
}
.stepper li.current .label {
  color: var(--color-accent);
  font-weight: 600;
}
.step-nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.step-nav button {
  padding: 8px 18px;
  font-size: 13px;
  color: var(--color-ink-light);
  background: var(--color-card);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  cursor: pointer;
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
.step-count {
  font-size: 12px;
  color: var(--color-muted);
  white-space: nowrap;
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
  min-height: 170px;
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
    position: static;
    max-width: 380px;
    margin: 0 auto;
    width: 100%;
  }
}
@media (max-width: 600px) {
  .page-title {
    font-size: 24px;
  }
  .course-picker {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>

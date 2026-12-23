<script setup>
import { computed, ref, watch, onUnmounted } from 'vue'
import PaintingStepDemo from '@/components/PaintingStepDemo.vue'
import PracticeCanvas from '@/components/PracticeCanvas.vue'
import InkBackdrop from '@/components/InkBackdrop.vue'
import { getPaintingList, getPainterList } from '@/api/business'
import { withCache } from '@/utils/cache'
import {
  COURSES, PHASE_DESC, buildCourseForPainting, kindOfSubject
} from '@/data/paintingCourse'

/**
 * 交互式作画教学：3 幅典型作品快捷选 / 搜索框搜全部作品 →
 * 10 步手把手看演示、读讲解 → 自己在画板上练。
 * 现成 6 幅用原教学，其余作品按画科生成对应教学。
 */
const FEATURED_PIDS = [15, 18, 23] // 墨竹 / 墨梅 / 泼墨仙人，覆盖花鸟·山水由搜索补充
const featured = computed(() =>
  FEATURED_PIDS.map((pid) => COURSES.find((c) => c.pid === pid)).filter(Boolean)
)

const allPaintings = ref([])
const painterMap = ref({})
const keyword = ref('')
const showDropdown = ref(false)
const activePid = ref(COURSES[0].pid)
const activePainting = ref(null) // 搜索选中的后端作品
const step = ref(0)
const playing = ref(false)
let timer = null

/** 加载作品与画家，用于搜索；失败时搜索退化为内置的 6 幅 */
async function loadCatalog() {
  try {
    const [paintings, painters] = await Promise.all([
      withCache('painting:list', () => getPaintingList()),
      withCache('painter:list', () => getPainterList())
    ])
    allPaintings.value = Array.isArray(paintings) ? paintings : []
    const map = {}
    ;(Array.isArray(painters) ? painters : []).forEach((p) => { map[p.hid] = p })
    painterMap.value = map
  } catch (e) {
    allPaintings.value = []
  }
}
loadCatalog()

/** 搜索池：优先后端全部作品，没连上则用内置课程兜底 */
const searchPool = computed(() => {
  if (allPaintings.value.length) return allPaintings.value
  return COURSES.map((c) => ({
    pid: c.pid, name: c.name, theme: c.category, keywords: '', img_url: c.cover
  }))
})

/** 按关键词过滤：作品名 / 画家 / 题材 / 关键词 */
const results = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  if (!kw) return []
  return searchPool.value.filter((p) => {
    const painter = painterMap.value[p.painter_hid]
    const hay = [p.name, p.theme, p.keywords, painter?.name].filter(Boolean).join(' ').toLowerCase()
    return hay.includes(kw)
  }).slice(0, 30)
})

function masterName(p) {
  return painterMap.value[p.painter_hid]?.name || p.master || ''
}

const course = computed(() => {
  if (activePainting.value) {
    const painter = painterMap.value[activePainting.value.painter_hid]
    return buildCourseForPainting(activePainting.value, painter ? `${painter.name}（${painter.dynasty}）` : '')
  }
  return COURSES.find((c) => c.pid === activePid.value) || COURSES[0]
})
const currentStep = computed(() => course.value.steps[step.value] || course.value.steps[0])
const kindOf = computed(() => course.value.kind || kindOfSubject(course.value))

function stopPlay() {
  if (timer) clearInterval(timer)
  timer = null
  playing.value = false
}

function selectCourse(pid) {
  stopPlay()
  activePid.value = pid
  activePainting.value = null
  keyword.value = ''
  showDropdown.value = false
  step.value = 0
}

/** 从搜索结果选中作品：现成 6 幅走原教学，其余动态生成 */
function selectPainting(p) {
  stopPlay()
  activePainting.value = p
  activePid.value = p.pid
  keyword.value = p.name
  showDropdown.value = false
  step.value = 0
}

function onSearchBlur() {
  // 延迟关闭，保证点击结果项能触发
  setTimeout(() => { showDropdown.value = false }, 180)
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
    <!-- 与首页同一片动态星空、云雾、流星与水纹 -->
    <InkBackdrop class="page-backdrop" />
    <div class="fall-petals" aria-hidden="true">
      <span v-for="i in 12" :key="i" class="petal"
        :style="{
          left: ((i * 31 + 5) % 96) + '%',
          animationDelay: (i * 0.78) + 's',
          animationDuration: (9.5 + (i % 4) * 2.2) + 's',
          '--drift': ((i % 2 ? 1 : -1) * (22 + i * 5)) + 'px'
        }"></span>
    </div>

    <nav class="night-nav">
      <router-link to="/" class="back-home">← 返回雅集</router-link>
      <router-link to="/gallery" class="nav-next">逛画家与作品 →</router-link>
    </nav>

    <header class="intro">
      <p class="head-eyebrow">DIGITAL LITERATI PAINTING · 十步临池</p>
      <h1 class="page-title">
        <span v-for="(ch, i) in '跟着大师学作画'" :key="i" class="title-char"
          :style="{ animationDelay: (i * 0.09) + 's' }">{{ ch }}</span>
      </h1>
      <p class="page-subtitle">选一幅典型作品，或搜索「作品」里的任意画作，10 步手把手看它如何画成</p>
    </header>

    <!-- 作品选择：3 张典型卡 + 搜索框 -->
    <section class="course-picker" aria-label="选择作品">
      <button
        v-for="c in featured" :key="c.pid"
        type="button"
        class="course-card"
        :class="{ active: !activePainting && c.pid === activePid }"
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

      <div class="search-box" :class="{ 'has-result': !!activePainting }">
        <label class="search-label" for="work-search">搜索更多作品</label>
        <div class="search-field">
          <span class="search-icon" aria-hidden="true">⌕</span>
          <input
            id="work-search"
            v-model="keyword"
            type="search"
            placeholder="输入画名、画家或题材，如：富春山居图 / 八大山人 / 山水"
            autocomplete="off"
            @focus="showDropdown = true"
            @input="showDropdown = true"
            @blur="onSearchBlur"
          />
          <button v-if="keyword" type="button" class="search-clear" @click="keyword = ''; showDropdown = true" aria-label="清空">×</button>
        </div>
        <p v-if="activePainting" class="search-picked">
          当前：{{ course.name }} <span>· {{ course.master }}</span>
        </p>
        <p v-else class="search-hint">从「作品」页的 {{ searchPool.length }} 幅画作中查找</p>

        <ul v-if="showDropdown && keyword.trim()" class="search-results">
          <li v-if="!results.length" class="no-result">没找到匹配的作品，换个关键词试试</li>
          <li v-for="p in results" :key="p.pid">
            <button type="button" class="result-item" @mousedown.prevent="selectPainting(p)">
              <img v-if="p.img_url" :src="p.img_url" :alt="p.name" loading="lazy" />
              <span class="r-info">
                <strong>{{ p.name }}</strong>
                <small>{{ masterName(p) }}{{ p.theme ? ' · ' + p.theme : '' }}</small>
              </span>
            </button>
          </li>
        </ul>
      </div>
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
/* 与首页一致的深蓝星空 · 金辉雅集风格 */
.learn-page {
  position: relative;
  padding-top: 24px;
  padding-bottom: 60px;
  color: #e8eef8;
}
.learn-page > :not(.page-backdrop) { position: relative; z-index: 2; }
.learn-page > .page-backdrop { position: fixed; z-index: 0; }

/* 缓缓飘落的金瓣，与首页花瓣雨同一脉 */
.fall-petals {
  position: fixed; inset: 0; z-index: 1; pointer-events: none; overflow: hidden;
}
.petal {
  position: absolute; top: -24px;
  width: 8px; height: 12px;
  border-radius: 80% 10% 80% 10%;
  background: linear-gradient(135deg, rgba(255, 224, 150, .85), rgba(240, 172, 61, .3));
  box-shadow: 0 0 8px rgba(255, 209, 102, .35);
  animation: petalFall linear infinite;
  opacity: 0;
}
@keyframes petalFall {
  0% { opacity: 0; transform: translate3d(0, -20px, 0) rotate(0deg); }
  8% { opacity: .85; }
  85% { opacity: .65; }
  100% { opacity: 0; transform: translate3d(var(--drift), 105vh, 0) rotate(420deg); }
}

/* 标题逐字浮现 + 金辉呼吸 */
.title-char {
  display: inline-block;
  animation: titleIn .75s ease both, titleGlow 3.4s ease-in-out infinite alternate;
}
@keyframes titleIn {
  from { opacity: 0; transform: translateY(24px) rotate(-8deg); }
  to { opacity: 1; transform: none; }
}
@keyframes titleGlow {
  from { filter: brightness(1); }
  to { filter: brightness(1.22); }
}
.head-eyebrow { animation: fadeUp .7s ease both; }
.page-subtitle { animation: fadeUp .8s ease .45s both; }
@keyframes fadeUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }

.night-nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 22px;
}
.back-home, .nav-next {
  padding: 8px 16px; border-radius: 20px; cursor: pointer;
  border: 1px solid rgba(143, 169, 204, .4);
  background: rgba(10, 18, 36, .6);
  color: #b9cbe4; font-size: 13px; letter-spacing: 1px; text-decoration: none;
  transition: .25s;
}
.back-home:hover, .nav-next:hover { border-color: #ffd166; color: #ffd98a; }

.intro { text-align: center; margin-bottom: 26px; }
.head-eyebrow { font-size: 12px; letter-spacing: 3px; color: #6fd6c8; margin: 0 0 8px; }
.page-title {
  font-family: var(--font-serif);
  font-size: clamp(30px, 4.5vw, 46px);
  font-weight: 800; letter-spacing: 8px;
  margin: 0 0 8px;
  color: #ffcf5c;
  text-shadow: 0 2px 0 #fff2c4, 0 4px 24px rgba(255, 190, 70, .55);
}
.page-subtitle { color: #b9cbe4; font-size: 13px; letter-spacing: 1px; margin: 0; }

/* 作品选择：3 张典型卡 + 搜索框 */
.course-picker {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr)) minmax(280px, 1.4fr);
  align-items: stretch;
  gap: 12px;
  margin-bottom: 30px;
}

/* 搜索框 */
.search-box {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 14px;
  background: linear-gradient(160deg, rgba(30, 48, 78, .85), rgba(12, 20, 38, .92));
  border: 1px dashed rgba(255, 209, 102, .4);
  border-radius: 12px;
  animation: boxGlow 4.5s ease-in-out infinite alternate, fadeUp .6s ease .25s both;
}
.search-box.has-result { border-style: solid; border-color: #ffd166; }
@keyframes boxGlow {
  from { box-shadow: 0 0 0 rgba(255, 209, 102, 0); }
  to { box-shadow: 0 0 18px rgba(255, 209, 102, .18); }
}
.search-label {
  font-size: 12px;
  font-weight: 600;
  color: #ffd98a;
  font-family: var(--font-serif);
  letter-spacing: 1px;
}
.search-field {
  display: flex;
  align-items: center;
  gap: 6px;
  border: 1px solid rgba(143, 169, 204, .35);
  border-radius: 8px;
  padding: 0 10px;
  background: rgba(8, 13, 28, .6);
}
.search-field:focus-within { border-color: #ffd166; }
.search-icon { font-size: 20px; color: #6fd6c8; line-height: 1; }
.search-field input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  font-size: 13px;
  color: #e8eef8;
  padding: 9px 0;
}
.search-field input::placeholder { color: #8fa9cc; opacity: .85; }
.search-clear {
  border: 0;
  background: transparent;
  color: #8fa9cc;
  font-size: 18px;
  cursor: pointer;
  line-height: 1;
}
.search-hint, .search-picked { margin: 0; font-size: 11px; color: #8fa9cc; }
.search-picked { color: #ffd98a; font-weight: 600; }
.search-picked span { font-weight: 400; color: #9fb6d4; }

.search-results {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  z-index: 30;
  max-height: 320px;
  overflow-y: auto;
  margin: 0;
  padding: 6px;
  list-style: none;
  background: #14213d;
  border: 1px solid rgba(255, 209, 102, .4);
  border-radius: 10px;
  box-shadow: 0 14px 36px rgba(0, 0, 0, .55);
}
.no-result { padding: 14px 8px; text-align: center; font-size: 12px; color: #8fa9cc; }
.result-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 6px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  cursor: pointer;
  text-align: left;
}
.result-item:hover { background: rgba(255, 209, 102, .1); }
.result-item img {
  width: 42px;
  height: 34px;
  object-fit: cover;
  border-radius: 4px;
  background: #efe9dc;
  flex: 0 0 auto;
}
.r-info { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.r-info strong { font-size: 13px; color: #ffe6a0; font-family: var(--font-serif); }
.r-info small { font-size: 11px; color: #9fb6d4; }

.course-card {
  display: flex;
  flex-direction: column;
  padding: 8px;
  background: linear-gradient(160deg, rgba(30, 48, 78, .85), rgba(12, 20, 38, .92));
  border: 1px solid rgba(255, 209, 102, .3);
  border-radius: 12px;
  cursor: pointer;
  transition: border-color .2s, box-shadow .2s, transform .2s;
  text-align: left;
  position: relative;
  overflow: hidden;
  animation: courseRise .6s ease both;
}
.course-card:nth-child(2) { animation-delay: .1s; }
.course-card:nth-child(3) { animation-delay: .2s; }
.course-card::after {
  content: '';
  position: absolute; inset: 0; pointer-events: none;
  background: linear-gradient(115deg, transparent 38%, rgba(255, 225, 160, .18) 50%, transparent 62%);
  transform: translateX(-130%);
}
.course-card:hover::after { animation: cardSheen .8s ease; }
.course-card:hover { transform: translateY(-4px); border-color: #ffd166; box-shadow: 0 12px 28px rgba(255, 190, 70, .2); }
.course-card.active {
  border-color: #ffd166;
  box-shadow: 0 0 0 2px rgba(255, 209, 102, .25), 0 0 22px rgba(255, 209, 102, .25);
}
@keyframes courseRise {
  from { opacity: 0; transform: translateY(22px); }
  to { opacity: 1; transform: none; }
}
@keyframes cardSheen { to { transform: translateX(130%); } }
.thumb {
  width: 100%;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  border-radius: 8px;
  background: #efe9dc;
  border: 1px solid rgba(255, 209, 102, .35);
}
.thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.meta { display: flex; flex-direction: column; gap: 3px; padding: 8px 2px 2px; }
.c-name { font-family: var(--font-serif); font-size: 15px; color: #ffe6a0; }
.c-master { font-size: 11px; color: #9fb6d4; }
.c-tags { display: flex; gap: 6px; margin-top: 2px; }
.c-tags em {
  font-style: normal;
  font-size: 10px;
  color: #bfe9e2;
  padding: 1px 6px;
  border-radius: 10px;
  border: 1px solid rgba(111, 214, 200, .35);
  background: rgba(20, 40, 60, .5);
}
.c-tags em.lv {
  color: #ffd98a;
  border-color: rgba(255, 209, 102, .35);
  background: rgba(255, 209, 102, .1);
}

/* 工作区 */
.workspace {
  display: grid;
  grid-template-columns: minmax(300px, 380px) minmax(0, 1fr);
  gap: 32px;
  align-items: start;
}
.demo-col { min-width: 0; }
.demo-col > :first-child {
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid rgba(255, 209, 102, .45);
  box-shadow: 0 12px 32px rgba(0, 0, 0, .45), 0 0 0 1px rgba(255, 224, 160, .2);
  animation: frameBreathe 5s ease-in-out infinite alternate;
}
@keyframes frameBreathe {
  from { box-shadow: 0 12px 32px rgba(0, 0, 0, .45), 0 0 8px rgba(255, 209, 102, .12); }
  to { box-shadow: 0 12px 32px rgba(0, 0, 0, .45), 0 0 26px rgba(255, 209, 102, .34); }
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
  color: #1a1206;
  background: linear-gradient(180deg, #ffe6a0, #f0ac3d);
  font-weight: 600;
}
.phase-desc { font-size: 12px; color: #9fb6d4; flex: 1; }
.step-count { font-size: 12px; color: #bfe9e2; white-space: nowrap; }
.stepper {
  list-style: none;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px 4px;
  padding: 0;
  margin: 0 0 16px;
}
.stepper li { min-width: 0; }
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
  color: #8fa9cc;
  background: rgba(20, 40, 60, .5);
  border: 2px solid rgba(143, 169, 204, .35);
  transition: all .2s;
}
.stepper li.current .dot {
  color: #1a1206;
  background: linear-gradient(180deg, #ffe6a0, #f0ac3d);
  border-color: #ffd166;
  box-shadow: 0 0 14px rgba(255, 209, 102, .45);
  animation: stepPulse 2.2s ease-in-out infinite;
}
@keyframes stepPulse {
  0%, 100% { box-shadow: 0 0 10px rgba(255, 209, 102, .35), 0 0 0 0 rgba(255, 209, 102, .35); }
  50% { box-shadow: 0 0 18px rgba(255, 209, 102, .6), 0 0 0 6px rgba(255, 209, 102, 0); }
}
.stepper li.done .dot { color: #6fd6c8; border-color: #6fd6c8; }
.stepper .label {
  font-size: 10px;
  color: #8fa9cc;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}
.stepper li.current .label { color: #ffd98a; font-weight: 600; }

.step-nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.step-nav button {
  padding: 8px 12px;
  font-size: 12px;
  color: #bfe9e2;
  background: rgba(20, 40, 60, .5);
  border: 1px solid rgba(111, 214, 200, .4);
  border-radius: 8px;
  cursor: pointer;
  white-space: nowrap;
  transition: .2s;
}
.step-nav button:hover:not(:disabled) {
  border-color: #6fd6c8;
  background: rgba(111, 214, 200, .18);
  color: #fff;
}
.step-nav button:disabled { opacity: .4; cursor: not-allowed; }
.step-nav button.primary {
  color: #1a1206;
  background: linear-gradient(180deg, #ffe6a0, #f0ac3d);
  border-color: #ffd166;
  font-weight: 700;
}
.step-nav button.primary:hover:not(:disabled) {
  background: linear-gradient(180deg, #fff0c0, #f5bc55);
  color: #1a1206;
}
.step-nav button.play {
  color: #ffd98a;
  border-color: rgba(255, 209, 102, .5);
  background: rgba(255, 209, 102, .1);
}

/* 讲解 */
.explain-col {
  min-width: 0;
  padding: 22px 24px;
  background: linear-gradient(160deg, rgba(30, 48, 78, .85), rgba(12, 20, 38, .92));
  border: 1px solid rgba(255, 209, 102, .3);
  border-radius: 14px;
  box-shadow: 0 14px 36px rgba(0, 0, 0, .35);
  animation: fadeUp .65s ease .12s both;
}
.course-head h2 {
  font-family: var(--font-serif);
  font-size: 26px;
  margin: 0 0 6px;
  color: #ffcf5c;
  text-shadow: 0 2px 14px rgba(255, 190, 70, .35);
}
.course-author { font-size: 13px; color: #6fd6c8; margin: 0 0 12px; letter-spacing: 1px; }
.course-intro {
  font-size: 14px;
  line-height: 1.9;
  color: #cfe0f5;
  margin: 0 0 22px;
  padding-bottom: 18px;
  border-bottom: 1px solid rgba(255, 209, 102, .18);
}
.step-explain { min-height: 220px; }
.step-explain h3 {
  font-family: var(--font-serif);
  font-size: 19px;
  color: #ffe6a0;
  margin: 0 0 12px;
}
.instruction { font-size: 14px; line-height: 2; color: #cfe0f5; margin: 0 0 16px; }
.tech-row { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
.tech {
  font-size: 12px;
  color: #b9cbe4;
  padding: 5px 10px;
  border: 1px solid rgba(143, 169, 204, .3);
  border-radius: 8px;
  background: rgba(10, 18, 36, .5);
}
.tech em { font-style: normal; color: #ffd98a; margin-right: 6px; font-weight: 600; }
.tip {
  border-left: 3px solid #ffd166;
  background: rgba(8, 13, 28, .55);
  border: 1px solid rgba(255, 209, 102, .2);
  border-left: 3px solid #ffd166;
  padding: 12px 16px;
  border-radius: 0 8px 8px 0;
}
.tip-label { font-size: 12px; color: #ffd98a; font-weight: 600; }
.tip p { margin: 6px 0 0; font-size: 13px; line-height: 1.85; color: #b9cbe4; }

.practice-slot { margin-top: 28px; }
.practice-title {
  font-family: var(--font-serif);
  font-size: 17px;
  color: #ffcf5c;
  margin: 0 0 12px;
}
.practice-slot > :not(.practice-title) {
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid rgba(255, 209, 102, .4);
  box-shadow: 0 12px 30px rgba(0, 0, 0, .4);
}

/* 过渡 */
.fade-slide-enter-active, .fade-slide-leave-active {
  transition: opacity .22s ease, transform .22s ease;
}
.fade-slide-enter-from { opacity: 0; transform: translateX(10px); }
.fade-slide-leave-to { opacity: 0; transform: translateX(-10px); }

@media (prefers-reduced-motion: reduce) {
  .petal, .title-char, .head-eyebrow, .page-subtitle, .search-box,
  .course-card, .demo-col > :first-child, .stepper li.current .dot, .explain-col {
    animation: none !important;
  }
}

@media (max-width: 1000px) {
  .course-picker { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .search-box { grid-column: 1 / -1; }
  .workspace { grid-template-columns: 1fr; gap: 24px; }
  .demo-col { max-width: 380px; margin: 0 auto; width: 100%; }
}
@media (max-width: 600px) {
  .page-title { font-size: 28px; letter-spacing: 4px; }
  .course-picker { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .explain-col { padding: 18px 16px; }
}
</style>

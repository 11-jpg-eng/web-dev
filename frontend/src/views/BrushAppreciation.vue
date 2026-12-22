<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import LoadingMask from '@/components/LoadingMask.vue'
import EmptyTip from '@/components/EmptyTip.vue'
import BrushShowcase from '@/components/BrushShowcase.vue'
import BrushMiniDemo from '@/components/BrushMiniDemo.vue'
import BrushSketch from '@/components/BrushSketch.vue'
import PaintingInfo from '@/components/PaintingInfo.vue'
import { getBrushList, getBrush, getPainting } from '@/api/business'
import { withCache } from '@/utils/cache'
import { useRequestState } from '@/composables/useRequestState'
import { knowledgeFor } from '@/data/brushKnowledge'
import { visualProfileOf, groupOf, nameOriginOf, GROUP_TABS, TRAIT_ICONS } from '@/data/brushVisual'

/** 列表：图式条目 */
const { data: listData, showLoading: listLoading, empty: listEmpty, error: listError, run: loadList } =
  useRequestState(() => withCache('brush:list', () => getBrushList()))

const items = computed(() => {
  const d = listData.value
  if (Array.isArray(d)) return d
  if (Array.isArray(d?.list)) return d.list
  if (Array.isArray(d?.items)) return d.items
  return []
})
const activeGroup = ref('')
const groupedItems = computed(() => {
  const map = new Map()
  items.value.forEach((it) => {
    const g = groupOf(it)
    if (!map.has(g)) map.set(g, [])
    map.get(g).push(it)
  })
  return GROUP_TABS.map((t) => ({ ...t, items: map.get(t.id) || [] })).filter((g) => g.items.length)
})
const shownItems = computed(() =>
  activeGroup.value === 'all'
    ? items.value
    : (groupedItems.value.find((g) => g.id === activeGroup.value)?.items || [])
)
const currentGroupLabel = computed(() =>
  activeGroup.value === 'all' ? '全部图式' : (groupedItems.value.find((g) => g.id === activeGroup.value)?.label || '')
)

const activeLid = ref('')
const detail = ref(null)
const detailLoading = ref(false)
const detailError = ref('')
const activePid = ref('')
const focus = ref(0)
const densityAdj = ref(null)
const dotsAdj = ref(null)
const whitespaceAdj = ref(null)
const triedCount = ref(0)

let detailSerial = 0

/** 不同笔法的默认参数，让演示一眼看出差别 */
const DEFAULT_PARAMS = {
  longline: [62, 24, 42], chop: [48, 15, 38], dot: [32, 72, 45],
  swirl: [50, 18, 48], blank: [18, 12, 82], ink: [55, 36, 40],
  line: [42, 10, 52], color: [45, 20, 38], composite: [30, 15, 60]
}
const profile = computed(() => visualProfileOf(detail.value || {}))
const defaults = computed(() => DEFAULT_PARAMS[profile.value.id] || [50, 30, 40])
const effDensity = computed(() => densityAdj.value ?? detail.value?.line_density ?? defaults.value[0])
const effDots = computed(() => dotsAdj.value ?? detail.value?.dot_density ?? defaults.value[1])
const effWhitespace = computed(() => whitespaceAdj.value ?? detail.value?.whitespace_ratio ?? defaults.value[2])

const densityHint = computed(() => effDensity.value < 35 ? '线疏 · 透气' : effDensity.value > 70 ? '线密 · 厚实' : '疏密适中')
const dotsHint = computed(() => effDots.value < 30 ? '点少 · 安静' : effDots.value > 70 ? '点多 · 提神' : '聚散有致')
const blankHint = computed(() => effWhitespace.value < 30 ? '留白少 · 饱满' : effWhitespace.value > 70 ? '留白多 · 空灵' : '虚实相生')
const hasAdjustment = computed(() => densityAdj.value !== null || dotsAdj.value !== null || whitespaceAdj.value !== null)

function resetAdjustment() {
  densityAdj.value = null; dotsAdj.value = null; whitespaceAdj.value = null
}
function titleOf(item) { return item?.name || item?.title || item?.lid || '未命名图式' }
const paragraphs = (text) => String(text || '').split(/\n+/).map((s) => s.trim()).filter(Boolean)
const knowledge = computed(() => knowledgeFor(titleOf(detail.value || {})))
const originNote = computed(() => nameOriginOf(titleOf(detail.value || {})))

/** 图式名片：名称逐字墨显，印章盖下，动作口诀拆成小签 */
const TITLE_CHARS = Array.from('笔墨图式交互赏析')
const GROUP_SEALS = { cun: '皴', blank: '白', ink: '墨', line: '线', color: '色', composite: '意' }
const titleChars = computed(() => Array.from(titleOf(detail.value || {})))
const groupSeal = computed(() => GROUP_SEALS[profile.value.group] || '赏')
const actionSteps = computed(() =>
  String(profile.value.action || '').split(/[，、；,;]/).map((s) => s.trim()).filter(Boolean).slice(0, 4)
)

function kindOf(item) {
  const n = titleOf(item)
  if (/留白|空白|计白/.test(n)) return 'blank'
  if (/点|苔|米点/.test(n)) return 'dot'
  if (/皴|擦|染/.test(n)) return 'cun'
  return 'auto'
}

/** 关联作品缩略图 */
const relatePainting = ref(null)
watch(() => detail.value?.relate_pid, (pid) => {
  relatePainting.value = null
  if (!pid) return
  withCache(`painting:${pid}`, () => getPainting(pid))
    .then((d) => { relatePainting.value = d?.data || d || null })
    .catch(() => {})
}, { immediate: true })

function loadDetail(lid) {
  if (!lid) return
  const serial = ++detailSerial
  detailError.value = ''
  detailLoading.value = true
  withCache(`brush:${lid}`, () => getBrush(lid))
    .then((data) => {
      if (serial !== detailSerial) return
      detail.value = data || null
      detailLoading.value = false
    })
    .catch((e) => {
      if (serial !== detailSerial) return
      detailError.value = e?.message || '加载失败，请稍后重试'
      detailLoading.value = false
    })
}

function select(lid) {
  if (lid === activeLid.value) return
  activeLid.value = lid
  activePid.value = ''
  focus.value = 0
  triedCount.value = 0
  resetAdjustment()
  if (activeGroup.value && activeGroup.value !== 'all') {
    const item = items.value.find((i) => String(i.lid) === String(lid))
    if (item && groupOf(item) !== activeGroup.value) activeGroup.value = groupOf(item)
  }
  loadDetail(lid)
}
function selectGroup(id) {
  activeGroup.value = id
  if (id === 'all') return
  const first = groupedItems.value.find((g) => g.id === id)?.items?.[0]
  if (first) select(first.lid)
}

/** 图式卷轴：左右翻、随机翻一签、选中项自动滑到中间 */
const stripRef = ref(null)
const shuffleTick = ref(0)
const storyOpen = ref(false)

function scrollStrip(dir) {
  const el = stripRef.value
  if (el) el.scrollBy({ left: dir * Math.max(220, el.clientWidth * 0.62), behavior: 'smooth' })
}
function centerActive() {
  nextTick(() => {
    const el = stripRef.value
    const btn = el?.querySelector('.scroll-item.active')
    if (!el || !btn) return
    const target = btn.offsetLeft - el.clientWidth / 2 + btn.clientWidth / 2
    el.scrollTo({ left: Math.max(0, target), behavior: 'smooth' })
  })
}
function randomPick() {
  shuffleTick.value += 1
  const pool = shownItems.value
  if (!pool.length) return
  const others = pool.filter((it) => String(it.lid) !== String(activeLid.value))
  const list = others.length ? others : pool
  const pick = list[Math.floor(Math.random() * list.length)]
  if (pick) select(pick.lid)
}
watch(activeLid, () => {
  storyOpen.value = false
  centerActive()
})

/** 真迹寻笔：放大镜跟着鼠标，在名画上找笔法 */
const lensOn = ref(false)
const lensX = ref(50)
const lensY = ref(50)
const frameW = ref(140)
const frameH = ref(100)
const LENS_R = 32
const LENS_SCALE = 2.4
function onFrameMove(e) {
  const r = e.currentTarget?.getBoundingClientRect?.()
  if (!r) return
  frameW.value = r.width
  frameH.value = r.height
  lensX.value = Math.min(96, Math.max(4, ((e.clientX - r.left) / r.width) * 100))
  lensY.value = Math.min(96, Math.max(4, ((e.clientY - r.top) / r.height) * 100))
  lensOn.value = true
}
function onFrameLeave() { lensOn.value = false }
const lensStyle = computed(() => {
  const w = frameW.value
  const h = frameH.value
  const sx = (lensX.value / 100) * w * LENS_SCALE - LENS_R
  const sy = (lensY.value / 100) * h * LENS_SCALE - LENS_R
  const url = relatePainting.value?.img_url
  return {
    left: lensX.value + '%',
    top: lensY.value + '%',
    backgroundImage: url ? `url("${url}")` : 'none',
    backgroundSize: `${w * LENS_SCALE}px ${h * LENS_SCALE}px`,
    backgroundPosition: `${-sx}px ${-sy}px`
  }
})

const route = useRoute()
const router = useRouter()
function applyFocus(list) {
  const focusLid = route.query.focus
  let chosen = null
  if (focusLid && list.some((i) => String(i.lid) === String(focusLid))) {
    chosen = focusLid
  } else if (!list.some((i) => String(i.lid) === String(activeLid.value))) {
    chosen = list[0].lid
  } else {
    chosen = activeLid.value
  }
  activeLid.value = chosen
  if (!activeGroup.value || activeGroup.value === 'all') {
    const hit = list.find((i) => String(i.lid) === String(chosen))
    activeGroup.value = hit ? groupOf(hit) : 'all'
  }
  loadDetail(activeLid.value)
}
watch(items, (list) => {
  if (!list.length) { activeLid.value = ''; detail.value = null; return }
  applyFocus(list)
}, { immediate: true })

const showcase = ref(null)
function replayWithStory() {
  document.querySelector('.stage-main')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  if (showcase.value?.startNarration) showcase.value.startNarration()
  else showcase.value?.restart()
}
function goLevels() { router.push({ name: 'LevelList' }) }
loadList()
</script>

<template>
  <div class="page appreciation-page">
    <!-- 页面背景：缓缓飘落的花瓣与浮动墨点 -->
    <div class="page-deco" aria-hidden="true">
      <span v-for="n in 5" :key="'p' + n" class="petal" :class="'p' + n"></span>
      <span v-for="n in 4" :key="'i' + n" class="float-ink" :class="'i' + n"></span>
    </div>

    <!-- 卷首：会呼吸的水墨横幅 -->
    <header class="banner">
      <svg class="banner-art" viewBox="0 0 1200 130" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="apMount" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#8d999f" stop-opacity=".24" />
            <stop offset="100%" stop-color="#8d999f" stop-opacity="0" />
          </linearGradient>
        </defs>
        <path class="mt mt-1" d="M0 104 Q120 38 250 86 Q380 26 520 82 Q660 34 810 90 Q960 40 1200 88 L1200 130 L0 130Z" fill="url(#apMount)" />
        <path class="mt mt-2" d="M0 112 Q160 66 320 104 Q480 56 640 102 Q820 58 1000 106 Q1120 74 1200 98 L1200 130 L0 130Z" fill="rgba(90,102,108,.12)" />
        <!-- 流动水波 -->
        <path class="wave-line w1" d="M-40 118 Q40 113 120 118 T280 118 T440 118 T600 118 T760 118 T920 118 T1080 118 T1240 118" fill="none" stroke="rgba(90,110,118,.26)" stroke-width="1.2" />
        <path class="wave-line w2" d="M-40 124 Q60 120 160 124 T360 124 T560 124 T760 124 T960 124 T1160 124 T1360 124" fill="none" stroke="rgba(90,110,118,.16)" stroke-width="1" />
        <circle class="drop-ring r1" cx="880" cy="112" r="2" fill="none" stroke="rgba(90,110,118,.45)" stroke-width="1" />
        <circle class="drop-ring r2" cx="880" cy="112" r="2" fill="none" stroke="rgba(90,110,118,.32)" stroke-width="1" />
        <g class="cloud cloud-1"><ellipse cx="220" cy="62" rx="120" ry="18" fill="rgba(255,253,248,.6)" /><ellipse cx="300" cy="70" rx="90" ry="14" fill="rgba(255,253,248,.55)" /></g>
        <g class="cloud cloud-2"><ellipse cx="760" cy="48" rx="150" ry="20" fill="rgba(255,253,248,.58)" /><ellipse cx="860" cy="58" rx="96" ry="14" fill="rgba(255,253,248,.5)" /></g>
        <g class="bird bird-1"><path d="M0 0 Q6 -6 12 0 Q18 -6 24 0" fill="none" stroke="rgba(62,66,72,.45)" stroke-width="1.5" stroke-linecap="round" /></g>
        <g class="bird bird-2"><path d="M0 0 Q5 -5 10 0 Q15 -5 20 0" fill="none" stroke="rgba(62,66,72,.32)" stroke-width="1.3" stroke-linecap="round" /></g>
        <g class="bird bird-3"><path d="M0 0 Q4 -4 8 0 Q12 -4 16 0" fill="none" stroke="rgba(62,66,72,.26)" stroke-width="1.1" stroke-linecap="round" /></g>
        <!-- 一叶小舟缓缓漂过 -->
        <g class="boat">
          <g class="boat-bob">
            <path d="M0 0 Q13 7 26 0 Q13 3 0 0Z" fill="rgba(58,62,68,.55)" />
            <circle cx="13" cy="-4" r="2.6" fill="rgba(58,62,68,.65)" />
            <path d="M16 -4 L23 -14" fill="none" stroke="rgba(58,62,68,.55)" stroke-width="1.2" stroke-linecap="round" />
          </g>
        </g>
      </svg>
      <span class="ink-dust d1" aria-hidden="true"></span>
      <span class="ink-dust d2" aria-hidden="true"></span>
      <span class="ink-dust d3" aria-hidden="true"></span>
      <span class="ink-dust d4" aria-hidden="true"></span>
      <div class="banner-inner">
        <div>
          <span class="banner-eyebrow">会动的笔墨小课堂 · 一点就开演</span>
          <h1 class="page-title" aria-label="笔墨图式交互赏析">
            <span v-for="(ch, i) in TITLE_CHARS" :key="i" class="title-ch"
              :style="{ animationDelay: (0.06 + i * 0.055) + 's' }" aria-hidden="true">{{ ch }}</span>
          </h1>
          <p class="page-subtitle">看一笔怎么画 · 记住一个特点 · 再去名画里找到它</p>
        </div>
        <button type="button" class="to-levels" @click="goLevels">去闯关练一笔 →</button>
      </div>
    </header>

    <div class="stage">
      <LoadingMask :visible="listLoading" />
      <EmptyTip v-if="listError" type="error" :message="listError" retryable @retry="loadList" />
      <EmptyTip v-else-if="listEmpty" message="暂无图式条目" />

      <template v-else>
        <!-- ① 笔法小剧场：每张类别卡都在现场演自己的笔法 -->
        <section class="theater" aria-label="笔法类别">
          <div class="theater-head">
            <h2>笔法小剧场 <span>每张卡都在现场画，点一下换台</span></h2>
            <span class="count-note">共 {{ items.length }} 种图式</span>
          </div>
          <div class="theater-strip">
            <button v-for="(g, idx) in groupedItems" :key="g.id" type="button"
              class="theater-card" :class="{ on: activeGroup === g.id }" @click="selectGroup(g.id)">
              <div class="tc-canvas"><BrushMiniDemo :profile-id="g.id" :seed="idx + 1" /></div>
              <div class="tc-foot"><strong>{{ g.label }}</strong><span>{{ g.items.length }} 种</span></div>
              <span class="tc-live" aria-hidden="true"></span>
              <span v-if="activeGroup === g.id" class="tc-seal">演</span>
            </button>
            <button type="button" class="theater-card all-card" :class="{ on: activeGroup === 'all' }" @click="selectGroup('all')">
              <div class="tc-canvas"><BrushMiniDemo profile-id="composite" :seed="99" /></div>
              <div class="tc-foot"><strong>全部图式</strong><span>{{ items.length }} 种</span></div>
              <span class="tc-live" aria-hidden="true"></span>
              <span v-if="activeGroup === 'all'" class="tc-seal">演</span>
            </button>
          </div>
        </section>

        <!-- ② 图式卷轴：横着翻、还能随机翻一签 -->
        <div class="strip-head">
          <div class="strip-title-wrap">
            <span class="strip-title">{{ currentGroupLabel }} · 图式卷轴</span>
            <small>点一幅，下面的舞台马上开演</small>
          </div>
          <div class="strip-tools">
            <button type="button" class="strip-arrow" aria-label="向左翻" @click="scrollStrip(-1)">‹</button>
            <button type="button" class="strip-arrow" aria-label="向右翻" @click="scrollStrip(1)">›</button>
            <button type="button" class="strip-random" @click="randomPick">
              <span :key="shuffleTick" class="dice" aria-hidden="true">🎲</span>随机翻一签
            </button>
          </div>
        </div>
        <div ref="stripRef" class="scroll-strip" role="tablist" aria-label="图式条目">
          <button v-for="item in shownItems" :key="item.lid" type="button" role="tab"
            :aria-selected="String(item.lid) === String(activeLid)"
            class="scroll-item" :class="{ active: String(item.lid) === String(activeLid) }"
            @click="select(item.lid)">
            <span class="num">{{ item.lid }}</span>
            <span class="name">{{ titleOf(item) }}</span>
            <span class="ink-underline" aria-hidden="true"></span>
          </button>
        </div>

        <!-- ③ 主舞台：左大动态演示台 + 右会动的图式名片 -->
        <div class="stage-grid">
          <div class="stage-main">
            <div v-if="detailLoading" class="hint" role="status">正在切换图式…</div>
            <EmptyTip v-if="detailError" type="error" :message="detailError" retryable @retry="loadDetail(activeLid)" />
            <EmptyTip v-else-if="!detail && !detailLoading" message="暂无相关内容" />

            <transition v-else-if="detail" name="fade-slide" mode="out-in">
              <div :key="activeLid" class="main-inner">
                <BrushShowcase ref="showcase" :profile="profile" :name="titleOf(detail)"
                  :density="effDensity" :dots="effDots" :whitespace="effWhitespace"
                  :focus="focus" @try-stroke="triedCount = $event" />

                <!-- 真迹寻笔：放大镜跟着鼠标在名画上找笔法 -->
                <section v-if="relatePainting || relatePainting === null && detail.relate_pid" class="real-link">
                  <div class="real-frame" :class="{ zooming: lensOn }"
                    @click="detail.relate_pid && (activePid = detail.relate_pid)"
                    @mousemove="onFrameMove" @mouseenter="onFrameMove" @mouseleave="onFrameLeave">
                    <img v-if="relatePainting?.img_url" :src="relatePainting.img_url" :alt="relatePainting.name" />
                    <span v-else class="real-empty">名迹</span>
                    <span class="seek-ring" aria-hidden="true"></span>
                    <span v-if="relatePainting?.img_url" class="lens" :class="{ on: lensOn }" :style="lensStyle" aria-hidden="true"></span>
                    <span class="seek-tag" aria-hidden="true">{{ lensOn ? '放大找笔中' : '寻笔中' }}</span>
                  </div>
                  <div class="real-text">
                    <h3>去真迹里找找它</h3>
                    <p v-if="relatePainting">在画上滑一滑放大找找，再点开《{{ relatePainting.name }}》对照「{{ profile.traits[0].title }}」。</p>
                    <p v-else>对照这幅名作，看看这种笔法落在哪里。</p>
                    <button v-if="detail.relate_pid" type="button" @click="activePid = detail.relate_pid">打开这幅作品 →</button>
                  </div>
                </section>
              </div>
            </transition>
          </div>

          <aside class="stage-side">
            <transition name="fade-slide" mode="out-in">
              <div v-if="detail" :key="activeLid" class="side-inner">
                <!-- 会动的图式名片：名称逐字墨显、朱印落下、口诀小签弹出 -->
                <header class="hero-card">
                  <div class="hero-top">
                    <span class="group-pill">{{ profile.groupLabel }}</span>
                    <span class="hero-seal" aria-hidden="true">{{ groupSeal }}</span>
                  </div>
                  <h2 class="hero-name" :aria-label="titleOf(detail)">
                    <span v-for="(ch, i) in titleChars" :key="i" class="hero-char"
                      :style="{ animationDelay: (0.05 + i * 0.055) + 's' }" aria-hidden="true">{{ ch }}</span>
                  </h2>
                  <p class="analogy">{{ profile.analogy }}</p>
                  <div class="action-chips">
                    <span v-for="(step, i) in actionSteps" :key="i" class="action-chip"
                      :style="{ animationDelay: (0.2 + i * 0.085) + 's' }">{{ step }}</span>
                  </div>
                  <p class="origin"><span class="origin-dot" aria-hidden="true"></span>名字由来 · {{ originNote }}</p>
                </header>

                <!-- 来历小故事：默认收起不占地方，想看再展开 -->
                <section class="story-card" :class="{ open: storyOpen }">
                  <button type="button" class="story-toggle" :aria-expanded="storyOpen" @click="storyOpen = !storyOpen">
                    <span class="story-ico" aria-hidden="true">📜</span>
                    <span class="story-toggle-text">
                      <strong>这个画法是怎么来的？</strong>
                      <small>{{ storyOpen ? '收起故事' : '点开看来历小故事' }}</small>
                    </span>
                    <span class="story-arrow" aria-hidden="true">▾</span>
                  </button>
                  <div v-show="storyOpen" class="story-body">
                    <div class="story-art" aria-hidden="true">
                      <svg viewBox="0 0 120 96" class="story-svg">
                        <rect x="2" y="2" width="116" height="92" rx="6" fill="#f6f0e4" stroke="#e2d7c5" />
                        <g v-if="profile.id === 'longline'" stroke="#3b4046" fill="none" stroke-linecap="round">
                          <path class="draw-line" pathLength="100" style="--d:0s" d="M8 66 Q34 30 60 56 Q84 34 112 62" stroke-width="1.6" opacity=".5" />
                          <path class="draw-line" pathLength="100" style="--d:.35s" d="M26 48 Q22 66 20 80 M38 44 Q34 64 32 80 M52 50 Q48 68 46 80 M68 46 Q64 66 62 80 M84 52 Q80 68 78 80" stroke-width="1.3" opacity=".75" />
                          <circle class="pop-dot" style="--d:1.1s" cx="94" cy="24" r="7" fill="#8c4b3e" stroke="none" opacity=".85" />
                        </g>
                        <g v-else-if="profile.id === 'chop'" stroke="#30343a" stroke-linecap="round">
                          <path class="draw-line" pathLength="100" style="--d:0s" d="M10 78 L36 28 L58 52 L82 22 L110 76" fill="rgba(60,66,72,.16)" stroke-width="1.6" />
                          <path class="chop-sweep" style="--d:.5s" d="M38 34 L52 46 M84 28 L98 44" stroke-width="5" opacity=".7" />
                        </g>
                        <g v-else-if="profile.id === 'dot'" fill="#30343a">
                          <path class="draw-line" pathLength="100" style="--d:0s" d="M8 72 Q36 58 60 70 T112 68" fill="none" stroke="#6b7076" stroke-width="1.4" opacity=".5" />
                          <circle class="pop-dot" style="--d:.3s" cx="30" cy="50" r="4" /><circle class="pop-dot" style="--d:.42s" cx="40" cy="44" r="3" />
                          <circle class="pop-dot" style="--d:.54s" cx="46" cy="54" r="5" /><circle class="pop-dot" style="--d:.66s" cx="56" cy="48" r="2.6" />
                          <circle class="pop-dot" style="--d:.78s" cx="74" cy="40" r="4.5" /><circle class="pop-dot" style="--d:.9s" cx="84" cy="48" r="3" />
                        </g>
                        <g v-else-if="profile.id === 'blank'" stroke="#3b4046" fill="none">
                          <path class="draw-line" pathLength="100" style="--d:0s" d="M10 70 Q28 34 46 64" stroke-width="1.6" />
                          <path class="draw-line" pathLength="100" style="--d:.4s" d="M0 78 H120" stroke-width="1" opacity=".4" />
                          <g class="sway-boat">
                            <path d="M72 74 Q84 80 96 74 Z" fill="#3b4046" stroke="none" />
                            <circle cx="84" cy="69" r="3.5" fill="#3b4046" stroke="none" />
                            <path d="M87 68 L92 60" stroke-width="1.2" />
                          </g>
                        </g>
                        <g v-else-if="profile.id === 'ink'" fill="none" stroke="#333840">
                          <ellipse class="ripple" style="--d:.35s" cx="60" cy="58" rx="32" ry="16" fill="rgba(50,56,62,.2)" />
                          <ellipse class="ripple" style="--d:.65s" cx="60" cy="58" rx="46" ry="24" stroke-width="1" opacity=".35" />
                          <circle class="ink-drop" cx="60" cy="24" r="5" fill="#333840" stroke="none" />
                        </g>
                        <g v-else-if="profile.id === 'color'">
                          <circle class="pop-dot" style="--d:.4s" cx="34" cy="66" r="12" fill="rgba(176,108,72,.5)" />
                          <circle class="pop-dot" style="--d:.58s" cx="62" cy="66" r="12" fill="rgba(72,118,128,.5)" />
                          <circle class="pop-dot" style="--d:.76s" cx="90" cy="66" r="12" fill="rgba(108,132,96,.5)" />
                          <path class="draw-line" pathLength="100" style="--d:0s" d="M14 46 Q42 22 68 42 T108 40" fill="none" stroke="#30343a" stroke-width="1.4" opacity=".6" />
                        </g>
                        <g v-else-if="profile.id === 'line'" fill="none" stroke="#30343a" stroke-linecap="round">
                          <path class="draw-line" pathLength="100" style="--d:0s" d="M12 72 C30 20 46 80 68 34 C82 8 96 56 110 30" stroke-width="2.4" />
                          <path class="draw-line" pathLength="100" style="--d:.7s" d="M16 26 L28 22 M84 74 L98 68" stroke-width="1" opacity=".4" />
                        </g>
                        <g v-else-if="profile.id === 'swirl'" fill="none" stroke="#30343a" stroke-linecap="round">
                          <path class="draw-line" pathLength="100" style="--d:0s" d="M22 68 C26 34 66 26 76 48 C84 66 56 76 48 58 C44 48 60 42 62 52" stroke-width="1.8" />
                          <path class="draw-line" pathLength="100" style="--d:.7s" d="M78 28 Q92 20 104 30" stroke-width="1.2" opacity=".5" />
                        </g>
                        <g v-else>
                          <rect x="30" y="18" width="60" height="60" rx="3" fill="#fbf8f1" stroke="#b8a890" />
                          <path class="draw-line" pathLength="100" style="--d:0s" d="M40 62 Q56 40 78 60" fill="none" stroke="#30343a" stroke-width="1.4" opacity=".7" />
                          <rect class="seal-drop" x="78" y="22" width="12" height="12" fill="#b8402c" />
                        </g>
                      </svg>
                    </div>
                    <p>{{ profile.story }}</p>
                    <button type="button" class="replay-story" @click="replayWithStory">▶ 让小墨童讲给我听</button>
                  </div>
                </section>

                <!-- 三个一眼能懂的特点，点一下舞台就重点演给你看 -->
                <section class="traits">
                  <div class="traits-head">一眼记住这三点 <small>点一下，舞台会重点演给你看</small></div>
                  <div class="trait-grid">
                    <button v-for="(tr, i) in profile.traits" :key="tr.title" type="button"
                      class="trait-card" :class="{ on: focus === i }" @click="focus = i">
                      <span class="trait-no">0{{ i + 1 }}</span>
                      <svg class="trait-icon" :key="`${activeLid}-${i}-${focus}`" viewBox="0 0 32 32" fill="none"
                        stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                        <path class="trait-path" :d="TRAIT_ICONS[tr.icon] || TRAIT_ICONS.wave" />
                      </svg>
                      <span class="trait-text">
                        <strong>{{ tr.title }}</strong>
                        <em class="trait-note">{{ tr.note }}</em>
                      </span>
                    </button>
                  </div>
                </section>
              </div>
            </transition>
          </aside>
        </div>

        <!-- ④ 完整解读与调笔试玩：平时收起，想看再点开 -->
        <details v-if="detail" class="deep-read">
          <summary>想看完整解读？简介 / 形式分析 / 意境 / 延伸知识都在这里</summary>
          <div class="deep-inner">
            <div class="deep-block">
              <h4>简介</h4>
              <p v-for="(para, i) in paragraphs(detail.intro || detail.summary)" :key="'i' + i">{{ para }}</p>
            </div>
            <div class="deep-block">
              <h4>形式分析</h4>
              <p v-for="(para, i) in paragraphs(detail.form_analyse || detail.form_analysis || detail.analysis)" :key="'f' + i">{{ para }}</p>
            </div>
            <div class="deep-block">
              <h4>意境解读</h4>
              <p v-for="(para, i) in paragraphs(detail.art_conception || detail.mood || detail.meaning)" :key="'m' + i">{{ para }}</p>
            </div>
            <div class="deep-block">
              <h4>延伸知识 · {{ knowledge.type }}</h4>
              <p><b>代表画家：</b>{{ knowledge.masters }}</p>
              <p><b>典型作品：</b>{{ knowledge.works }}</p>
              <p><b>历史渊源：</b>{{ knowledge.origin }}</p>
              <p><b>赏析要点：</b>{{ knowledge.points.join('；') }}</p>
            </div>
            <details class="deep-play">
              <summary>🎚 想自己调调笔墨？拖滑块试试示意画</summary>
              <div class="play-inner">
                <div class="sliders">
                  <div class="slider-row">
                    <label for="s-density"><span>线条疏密</span><b>{{ effDensity }}% · {{ densityHint }}</b></label>
                    <input id="s-density" v-model.number="densityAdj" type="range" min="0" max="100" />
                  </div>
                  <div class="slider-row">
                    <label for="s-dots"><span>点簇密度</span><b>{{ effDots }}% · {{ dotsHint }}</b></label>
                    <input id="s-dots" v-model.number="dotsAdj" type="range" min="0" max="100" />
                  </div>
                  <div class="slider-row">
                    <label for="s-blank"><span>留白比例</span><b>{{ effWhitespace }}% · {{ blankHint }}</b></label>
                    <input id="s-blank" v-model.number="whitespaceAdj" type="range" min="0" max="100" />
                  </div>
                  <button v-if="hasAdjustment" type="button" class="reset-btn" @click="resetAdjustment">↺ 恢复这个图式的样子</button>
                </div>
                <div class="sketch-mini">
                  <p class="sketch-caption">通用水墨示意（对照滑块变化）</p>
                  <BrushSketch :seed="activeLid" :kind="kindOf(detail)"
                    :density="effDensity" :dots="effDots" :whitespace="effWhitespace" />
                </div>
              </div>
            </details>
          </div>
        </details>
      </template>
    </div>

    <PaintingInfo :visible="!!activePid" :pid="activePid" @close="activePid = ''" />
  </div>
</template>

<style scoped>
.appreciation-page { position: relative; overflow: hidden; }

/* 页面背景动效：飘落花瓣 + 浮动墨点 */
.page-deco { position: fixed; inset: 0; z-index: 0; overflow: hidden; pointer-events: none; }
.petal {
  position: absolute; top: -24px; width: 12px; height: 8px;
  border-radius: 80% 0 80% 0;
  background: linear-gradient(135deg, rgba(206, 138, 124, .78), rgba(184, 64, 44, .32));
  animation: petalFall 22s linear infinite;
}
.p1 { left: 7%; animation-duration: 23s; animation-delay: -4s; }
.p2 { left: 26%; width: 8px; height: 6px; animation-duration: 27s; animation-delay: -12s; }
.p3 { left: 47%; animation-duration: 25s; animation-delay: -18s; }
.p4 { left: 69%; width: 9px; height: 6px; animation-duration: 29s; animation-delay: -8s; }
.p5 { left: 88%; animation-duration: 22s; animation-delay: -15s; }
@keyframes petalFall {
  0% { transform: translate(0, 0) rotate(0deg); opacity: 0; }
  8% { opacity: .6; }
  50% { transform: translate(44px, 48vh) rotate(160deg); opacity: .55; }
  90% { opacity: .45; }
  100% { transform: translate(-26px, 105vh) rotate(340deg); opacity: 0; }
}
.float-ink {
  position: absolute; border-radius: 50%;
  background: radial-gradient(circle, rgba(64, 68, 74, .14), rgba(64, 68, 74, 0) 70%);
  animation: inkFloat 12s ease-in-out infinite;
}
.i1 { width: 36px; height: 36px; left: 4%; top: 42%; }
.i2 { width: 22px; height: 22px; right: 5%; top: 26%; animation-delay: -4s; }
.i3 { width: 44px; height: 44px; right: 11%; top: 68%; animation-delay: -8s; }
.i4 { width: 18px; height: 18px; left: 13%; top: 76%; animation-delay: -6s; }
@keyframes inkFloat {
  0%, 100% { transform: translate(0, 0) scale(1); opacity: .5; }
  50% { transform: translate(14px, -18px) scale(1.3); opacity: .9; }
}

/* 卷首动态横幅 */
.banner {
  position: relative; z-index: 1; overflow: hidden; margin-bottom: 20px;
  border: 1px solid #e2d7c5; border-radius: 12px;
  background: linear-gradient(110deg, #fffdf8 0%, #f8f2e7 52%, #f1e8d9 100%);
}
.banner-art { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.mt-1 { animation: mtDrift 18s ease-in-out infinite alternate; }
.mt-2 { animation: mtDrift 13s ease-in-out infinite alternate-reverse; }
@keyframes mtDrift { from { transform: translateX(-18px); } to { transform: translateX(18px); } }
.wave-line { stroke-dasharray: 46 30; animation: waveFlow 5s linear infinite; }
.wave-line.w2 { animation-duration: 7.5s; animation-delay: -2s; }
@keyframes waveFlow { to { stroke-dashoffset: -152; } }
.drop-ring { transform-box: fill-box; transform-origin: center; animation: dropRing 3.8s ease-out infinite; }
.drop-ring.r2 { animation-delay: 1.5s; }
@keyframes dropRing {
  0% { transform: scale(.4); opacity: .75; }
  100% { transform: scale(5.2); opacity: 0; }
}
.boat { animation: boatDrift 32s linear infinite; }
.boat-bob { animation: boatBob 2.8s ease-in-out infinite; transform-box: fill-box; transform-origin: 13px 2px; }
@keyframes boatDrift {
  0% { transform: translate(-60px, 106px); opacity: 0; }
  6% { opacity: 1; }
  94% { opacity: 1; }
  100% { transform: translate(1260px, 102px); opacity: 0; }
}
@keyframes boatBob {
  0%, 100% { transform: translateY(0) rotate(-3deg); }
  50% { transform: translateY(-2px) rotate(3deg); }
}
.cloud { animation: cloudMove 22s linear infinite; }
.cloud-2 { animation-duration: 30s; animation-delay: -9s; }
@keyframes cloudMove { from { transform: translateX(-180px); } to { transform: translateX(1250px); } }
.bird { animation: birdFly 16s linear infinite; }
.bird-1 { top: 26px; }
.bird-2 { top: 44px; animation-duration: 21s; animation-delay: -7s; }
.bird-3 { top: 34px; animation-duration: 26s; animation-delay: -14s; }
@keyframes birdFly {
  0% { transform: translate(-40px, 0); opacity: 0; }
  8%, 88% { opacity: .75; }
  100% { transform: translate(1260px, -18px); opacity: 0; }
}
.ink-dust {
  position: absolute; border-radius: 50%; pointer-events: none;
  background: radial-gradient(circle, rgba(60, 64, 70, .22), rgba(60, 64, 70, 0) 70%);
  animation: dustFloat 9s ease-in-out infinite;
}
.d1 { width: 16px; height: 16px; left: 12%; top: 62%; }
.d2 { width: 10px; height: 10px; left: 46%; top: 24%; animation-delay: -3s; }
.d3 { width: 20px; height: 20px; right: 18%; top: 60%; animation-delay: -5s; }
.d4 { width: 9px; height: 9px; right: 34%; top: 30%; animation-delay: -7s; }
@keyframes dustFloat {
  0%, 100% { transform: translate(0, 0) scale(1); opacity: .5; }
  50% { transform: translate(18px, -14px) scale(1.35); opacity: .9; }
}
.banner-inner {
  position: relative; z-index: 1;
  display: flex; align-items: center; justify-content: space-between;
  gap: 16px; padding: 22px 28px;
}
.banner-eyebrow {
  display: inline-block; font-size: 11px; letter-spacing: 2px; color: #8c4b3e;
  margin-bottom: 4px; animation: inkAppear .6s ease both;
}
.page-title { font-family: var(--font-serif); font-size: 28px; margin: 0 0 4px; display: flex; flex-wrap: wrap; }
.title-ch {
  display: inline-block; animation: charInk .55s cubic-bezier(.2, .8, .3, 1) both;
}
@keyframes charInk {
  from { opacity: 0; transform: translateY(10px) scale(1.12); filter: blur(3px); }
  to { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
}
.page-subtitle { color: var(--color-muted); font-size: 13px; margin: 0; animation: inkAppear .8s .25s ease both; }
@keyframes inkAppear { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
.to-levels {
  flex: 0 0 auto; border: 1px solid var(--color-accent); background: var(--color-accent);
  color: #fff; border-radius: 999px; padding: 9px 18px; font-size: 14px; cursor: pointer;
  transition: opacity .2s, transform .2s, box-shadow .2s;
  animation: inkAppear .7s .35s ease both;
}
.to-levels:hover { opacity: .92; transform: translateY(-2px); box-shadow: 0 6px 16px rgba(140, 75, 62, .24); }

.stage { position: relative; z-index: 1; }

/* 笔法小剧场 */
.theater { margin-bottom: 18px; }
.theater-head {
  display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 10px;
}
.theater-head h2 { font-family: var(--font-serif); font-size: 16px; color: var(--color-accent); margin: 0; }
.theater-head h2 span { font-family: var(--font-sans); font-size: 11px; color: var(--color-muted); font-weight: 400; margin-left: 8px; }
.count-note { font-size: 11px; color: var(--color-muted); }
.theater-strip {
  display: grid; grid-auto-flow: column; grid-auto-columns: minmax(122px, 1fr); gap: 10px;
  overflow-x: auto; padding-bottom: 6px;
}
.theater-card {
  position: relative; padding: 5px 5px 7px; border-radius: 9px; text-align: left; cursor: pointer;
  border: 1px solid #e2d7c5; background: #fffdf8; color: inherit;
  transition: transform .22s, border-color .22s, box-shadow .22s;
}
.theater-card:hover { transform: translateY(-4px); border-color: #b98a76; box-shadow: 0 6px 16px rgba(60, 50, 35, .09); }
.theater-card.on {
  border-color: var(--color-accent); background: #fdf6ec;
  animation: cardGlow 2.6s ease-in-out infinite;
}
@keyframes cardGlow {
  0%, 100% { box-shadow: 0 0 0 2px rgba(140, 75, 62, .14), 0 6px 16px rgba(140, 75, 62, .1); }
  50% { box-shadow: 0 0 0 4px rgba(140, 75, 62, .1), 0 8px 22px rgba(140, 75, 62, .2); }
}
.tc-canvas { height: 66px; border-radius: 6px; overflow: hidden; border: 1px solid #eee6d8; }
.tc-foot { display: flex; align-items: center; justify-content: space-between; gap: 4px; padding: 6px 4px 0; }
.tc-foot strong { font-family: var(--font-serif); font-size: 12.5px; white-space: nowrap; }
.tc-foot span { font-size: 10px; color: var(--color-muted); }
.tc-live {
  position: absolute; left: 10px; top: 10px; width: 6px; height: 6px; border-radius: 50%;
  background: #b8402c; box-shadow: 0 0 0 3px rgba(184, 64, 44, .16);
  opacity: 0; transition: opacity .2s; pointer-events: none;
}
.theater-card.on .tc-live { opacity: 1; animation: liveBlink 1.4s ease-in-out infinite; }
@keyframes liveBlink { 50% { opacity: .35; } }
.tc-seal {
  position: absolute; right: 7px; top: 7px; width: 17px; height: 17px;
  display: grid; place-items: center; background: #b8402c; color: #fff;
  font-family: var(--font-serif); font-size: 10px; border-radius: 2px;
  animation: sealPop .35s cubic-bezier(.2, 1.5, .4, 1) both;
}
@keyframes sealPop { from { opacity: 0; transform: scale(1.8) rotate(-14deg); } to { opacity: 1; transform: scale(1) rotate(0); } }

/* 图式卷轴 */
.strip-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 0 0 8px; flex-wrap: wrap; }
.strip-title-wrap { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
.strip-title { font-family: var(--font-serif); font-size: 14px; color: var(--color-accent); }
.strip-title-wrap small { font-size: 11px; color: var(--color-muted); }
.strip-tools { display: flex; align-items: center; gap: 6px; }
.strip-arrow {
  width: 24px; height: 24px; border-radius: 50%; border: 1px solid #e2d7c5; background: #fffdf8;
  color: var(--color-ink-light); font-size: 15px; line-height: 1; cursor: pointer;
  display: grid; place-items: center; transition: all .2s;
}
.strip-arrow:hover { color: var(--color-accent); border-color: var(--color-accent); background: #fbf3ea; }
.strip-random {
  display: inline-flex; align-items: center; gap: 4px; font-size: 11.5px; color: var(--color-accent);
  background: #fbf3ea; border: 1px solid rgba(140, 75, 62, .3); border-radius: 999px;
  padding: 3px 10px; cursor: pointer; transition: background .2s, transform .2s;
}
.strip-random:hover { background: #f0e0d2; transform: translateY(-1px); }
.dice { display: inline-block; animation: diceSpin .55s cubic-bezier(.3, 1.4, .5, 1); }
@keyframes diceSpin { from { transform: rotate(-140deg) scale(.7); } to { transform: rotate(0) scale(1); } }
.scroll-strip {
  position: relative; display: flex; gap: 7px; overflow-x: auto;
  padding: 4px 2px 10px; margin-bottom: 14px; scroll-behavior: smooth;
  border-bottom: 1px solid var(--color-line);
}
.scroll-item {
  position: relative; flex: none; display: flex; align-items: center; gap: 6px;
  padding: 6px 12px; border-radius: 999px; cursor: pointer;
  border: 1px solid #e2d7c5; background: #fffdf8; color: var(--color-ink-light);
  font-size: 12.5px; transition: all .2s;
}
.scroll-item .num { font-size: 10px; color: var(--color-muted); }
.scroll-item:hover { border-color: #b98a76; color: var(--color-accent); transform: translateY(-2px); }
.scroll-item.active {
  border-color: var(--color-accent); background: var(--color-accent); color: #fff;
  box-shadow: 0 3px 10px rgba(140, 75, 62, .26);
}
.scroll-item.active .num { color: rgba(255, 255, 255, .75); }
.ink-underline {
  position: absolute; left: 12px; right: 12px; bottom: -1px; height: 2px;
  background: var(--color-accent); transform: scaleX(0); transform-origin: left;
  transition: transform .25s; border-radius: 2px;
}
.scroll-item.active .ink-underline { transform: scaleX(1); }

/* 主舞台两栏 */
.stage-grid { display: grid; grid-template-columns: minmax(0, 1.42fr) minmax(300px, 1fr); gap: 20px; align-items: start; }
.stage-main, .stage-side { position: relative; min-width: 0; }
.hint { position: absolute; top: 0; right: 0; z-index: 3; font-size: 12px; color: var(--color-muted); }
.main-inner, .side-inner { display: flex; flex-direction: column; gap: 16px; }

/* 会动的图式名片 */
.hero-card {
  position: relative; overflow: hidden;
  padding: 16px 18px; border-radius: 12px;
  border: 1px solid #e2d7c5; border-left: 4px solid var(--color-accent);
  background: linear-gradient(120deg, #fffdf8, #f7f1e6);
}
.hero-card::before {
  content: ''; position: absolute; right: -42px; top: -48px; width: 136px; height: 136px; border-radius: 50%;
  background: radial-gradient(circle, rgba(140, 75, 62, .15), rgba(140, 75, 62, 0) 70%);
  animation: heroBreath 5.2s ease-in-out infinite; pointer-events: none;
}
@keyframes heroBreath {
  0%, 100% { transform: scale(1); opacity: .75; }
  50% { transform: scale(1.28); opacity: 1; }
}
.hero-top { position: relative; display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; }
.group-pill {
  font-size: 11px; color: #8c4b3e; background: rgba(140, 75, 62, .1);
  border: 1px solid rgba(140, 75, 62, .28); border-radius: 4px; padding: 3px 9px;
}
.hero-seal {
  display: grid; place-items: center; width: 27px; height: 27px; flex: none;
  font-family: var(--font-serif); font-size: 15px; color: #fff; background: #b8402c;
  border-radius: 4px; box-shadow: 0 2px 7px rgba(184, 64, 44, .28);
  animation: sealStamp .6s cubic-bezier(.2, 1.5, .4, 1) both, sealSway 4.5s ease-in-out .7s infinite;
}
@keyframes sealStamp {
  0% { opacity: 0; transform: scale(2.1) rotate(-18deg); }
  60% { opacity: 1; transform: scale(.92) rotate(3deg); }
  100% { opacity: 1; transform: scale(1) rotate(0); }
}
@keyframes sealSway { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(4deg); } }
.hero-name {
  position: relative; font-family: var(--font-serif); font-size: 25px; margin: 0 0 8px;
  line-height: 1.3; letter-spacing: 1px;
}
.hero-char { display: inline-block; animation: charInk .5s cubic-bezier(.2, .8, .3, 1) both; }
.analogy {
  position: relative; font-family: var(--font-serif); font-size: 14.5px; font-weight: 600;
  color: #5a3b32; margin: 0 0 10px; line-height: 1.65; padding-left: 10px;
  border-left: 2px solid rgba(184, 64, 44, .38);
}
.action-chips { position: relative; display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 9px; }
.action-chip {
  font-size: 11.5px; color: #6d4a3b; background: #f6ecdf; border: 1px solid #e6d6c1;
  border-radius: 999px; padding: 3px 9px; animation: chipIn .42s cubic-bezier(.2, 1.3, .4, 1) both;
}
@keyframes chipIn { from { opacity: 0; transform: translateY(6px) scale(.86); } to { opacity: 1; transform: translateY(0) scale(1); } }
.origin {
  position: relative; font-size: 11.5px; color: var(--color-muted); margin: 0;
  display: flex; align-items: baseline; gap: 6px; line-height: 1.6;
}
.origin-dot {
  flex: none; width: 5px; height: 5px; border-radius: 50%; background: rgba(140, 75, 62, .6);
  position: relative; top: -1px; animation: liveBlink 2.2s ease-in-out infinite;
}

/* 来历小故事：默认折叠成一行 */
.story-card {
  border: 1px solid #e2d7c5; border-radius: 10px; background: #fffdf8; overflow: hidden;
  transition: border-color .25s, box-shadow .25s;
}
.story-card.open { border-color: rgba(140, 75, 62, .35); box-shadow: 0 4px 14px rgba(60, 50, 35, .06); }
.story-toggle {
  width: 100%; display: flex; align-items: center; gap: 10px; padding: 12px 14px;
  background: transparent; border: 0; cursor: pointer; text-align: left; color: inherit;
}
.story-ico { font-size: 17px; line-height: 1; display: inline-block; animation: scrollWiggle 3.2s ease-in-out infinite; }
@keyframes scrollWiggle {
  0%, 86%, 100% { transform: rotate(0deg) translateY(0); }
  90% { transform: rotate(-10deg) translateY(-2px); }
  95% { transform: rotate(8deg) translateY(0); }
}
.story-toggle-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.story-toggle-text strong { font-family: var(--font-serif); font-size: 13.5px; color: var(--color-accent); }
.story-toggle-text small { font-size: 11px; color: var(--color-muted); }
.story-arrow { color: var(--color-accent); font-size: 12px; transition: transform .25s; }
.story-card.open .story-arrow { transform: rotate(180deg); }
.story-body {
  padding: 0 14px 14px; display: flex; flex-direction: column; gap: 10px;
  animation: storyIn .32s ease both;
}
@keyframes storyIn { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: translateY(0); } }
.story-art { display: flex; justify-content: flex-start; }
.story-svg { width: 132px; height: 98px; }
.draw-line { stroke-dasharray: 100; stroke-dashoffset: 100; animation: drawSelf 1.1s ease-out var(--d, 0s) forwards; }
@keyframes drawSelf { to { stroke-dashoffset: 0; } }
.pop-dot { transform-box: fill-box; transform-origin: center; transform: scale(0); animation: dotPop .45s cubic-bezier(.2, 1.5, .4, 1) var(--d, 0s) forwards; }
@keyframes dotPop { to { transform: scale(1); } }
.chop-sweep { stroke-dasharray: 100; stroke-dashoffset: 100; animation: drawSelf .5s ease-out var(--d, .5s) forwards; }
.sway-boat { animation: boatSway 3s ease-in-out infinite; transform-origin: 84px 74px; }
@keyframes boatSway { 0%, 100% { transform: translateY(0) rotate(-2deg); } 50% { transform: translateY(-2px) rotate(2deg); } }
.ripple { transform-box: fill-box; transform-origin: center; transform: scale(.2); opacity: 0; animation: rippleOut 1.2s ease-out var(--d, .3s) infinite; }
@keyframes rippleOut { 0% { transform: scale(.2); opacity: 0; } 35% { opacity: 1; } 100% { transform: scale(1.25); opacity: 0; } }
.ink-drop { animation: inkFall 1.4s ease-in var(--d, 0s) infinite; }
@keyframes inkFall { 0%, 12% { transform: translateY(-16px); opacity: 0; } 30% { opacity: 1; } 55% { transform: translateY(30px); opacity: 1; } 60%, 100% { transform: translateY(34px); opacity: 0; } }
.seal-drop { animation: sealDrop .6s cubic-bezier(.2, 1.5, .4, 1) 1s both; transform-origin: center; }
@keyframes sealDrop { from { transform: translateY(-24px) scale(1.5); opacity: 0; } to { transform: translateY(0) scale(1); opacity: 1; } }
.story-body p { margin: 0; font-size: 12.5px; line-height: 1.8; color: var(--color-ink-light); }
.replay-story {
  align-self: flex-start; font-size: 11.5px; padding: 5px 11px; border-radius: 999px; cursor: pointer;
  color: var(--color-accent); background: #f7efe7; border: 1px solid rgba(140, 75, 62, .3);
  transition: background .2s, transform .2s;
}
.replay-story:hover { background: #ecdfd2; transform: translateY(-1px); }

/* 滑块（收进完整解读里） */
.sliders { padding: 13px 16px; border: 1px solid var(--color-line); border-radius: 10px; background: var(--color-card); }
.slider-row { margin-bottom: 9px; }
.slider-row:last-of-type { margin-bottom: 4px; }
.slider-row label { display: flex; justify-content: space-between; font-size: 12px; color: var(--color-ink-light); margin-bottom: 3px; }
.slider-row label b { color: var(--color-accent); font-weight: 500; font-variant-numeric: tabular-nums; }
.slider-row input[type='range'] { width: 100%; accent-color: var(--color-accent); cursor: pointer; }
.reset-btn {
  margin-top: 4px; padding: 5px 12px; font-size: 12px; color: var(--color-muted);
  background: transparent; border: 1px solid var(--color-line); border-radius: 6px; cursor: pointer;
}
.reset-btn:hover { color: var(--color-accent); border-color: var(--color-accent); }

/* 三个特点：放在右栏竖排，紧挨名片与故事 */
.traits-head { font-family: var(--font-serif); font-size: 14.5px; color: var(--color-accent); margin-bottom: 8px; }
.traits-head small { font-family: inherit; font-size: 10.5px; color: var(--color-muted); margin-left: 6px; }
.trait-grid { display: grid; grid-template-columns: 1fr; gap: 8px; }
.trait-card {
  position: relative; display: flex; align-items: center; gap: 10px;
  padding: 10px 22px 10px 12px; border-radius: 9px; text-align: left; cursor: pointer;
  border: 1px solid #e2d7c5; background: #fffdf8; color: inherit;
  transition: transform .2s, border-color .2s, box-shadow .2s;
}
.trait-card:hover { transform: translateY(-2px); border-color: #b98a76; }
.trait-card.on { border-color: var(--color-accent); background: #fbf3ea; box-shadow: 0 3px 0 rgba(140, 75, 62, .12); }
.trait-card.on::after {
  content: ''; position: absolute; left: 12px; bottom: 0; width: 28px; height: 2.5px;
  border-radius: 2px; background: var(--color-accent); animation: sealPop .3s ease both;
}
.trait-no { position: absolute; right: 9px; top: 6px; font-size: 10.5px; color: var(--color-muted); }
.trait-icon { width: 24px; height: 24px; flex: none; color: #8c4b3e; }
.trait-path { stroke-dasharray: 100; stroke-dashoffset: 100; animation: drawSelf .8s ease-out forwards; }
.trait-text { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.trait-text strong { font-family: var(--font-serif); font-size: 13.5px; line-height: 1.35; }
.trait-note { font-style: normal; font-size: 11px; color: var(--color-ink-light); line-height: 1.55; }

/* 真迹寻笔：放大镜 */
.real-link {
  display: flex; align-items: center; gap: 16px; padding: 13px 16px;
  border: 1px solid #e2d7c5; border-radius: 10px; background: #faf6ef;
}
.real-frame {
  position: relative; flex: none; width: 140px; height: 100px; cursor: zoom-in;
  overflow: hidden; border-radius: 6px; border: 1px solid #e2d7c5; background: #f3ecdf;
}
.real-frame img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .4s; }
.real-frame:hover img { transform: scale(1.03); }
.real-empty { display: grid; place-items: center; width: 100%; height: 100%; font-family: var(--font-serif); color: var(--color-muted); }
.lens {
  position: absolute; width: 64px; height: 64px; border-radius: 50%;
  transform: translate(-50%, -50%) scale(.4); opacity: 0; pointer-events: none;
  border: 2px solid rgba(255, 253, 248, .92);
  box-shadow: 0 4px 14px rgba(40, 35, 30, .35), 0 0 0 1px rgba(140, 75, 62, .5);
  background-repeat: no-repeat; z-index: 3;
  transition: opacity .18s, transform .22s cubic-bezier(.2, 1.2, .4, 1);
}
.lens.on { opacity: 1; transform: translate(-50%, -50%) scale(1); }
.seek-ring {
  position: absolute; left: 22%; top: 24%; width: 46px; height: 46px; border-radius: 50%;
  border: 2px dashed rgba(184, 64, 44, .85); box-shadow: 0 0 0 3px rgba(255, 253, 248, .55);
  animation: seekMove 6s ease-in-out infinite; pointer-events: none; transition: opacity .2s;
}
.real-frame.zooming .seek-ring { opacity: .35; }
@keyframes seekMove {
  0%, 100% { transform: translate(0, 0) scale(.92); }
  25% { transform: translate(38px, 14px) scale(1.15); }
  55% { transform: translate(16px, 34px) scale(.85); }
  80% { transform: translate(52px, 26px) scale(1.05); }
}
.seek-tag {
  position: absolute; right: 5px; top: 5px; font-size: 10px; color: #fff;
  background: rgba(140, 75, 62, .85); padding: 2px 6px; border-radius: 3px; pointer-events: none;
  animation: tagBlink 2.4s ease-in-out infinite;
}
@keyframes tagBlink { 0%, 100% { opacity: 1; } 50% { opacity: .55; } }
.real-text h3 { font-family: var(--font-serif); font-size: 15px; color: var(--color-accent); margin: 0 0 6px; }
.real-text p { margin: 0 0 8px; font-size: 12.5px; color: var(--color-ink-light); line-height: 1.6; }
.real-text button {
  font-size: 12px; padding: 5px 12px; border-radius: 999px; cursor: pointer;
  color: #fff; background: var(--color-accent); border: 1px solid var(--color-accent);
  transition: opacity .2s, transform .2s;
}
.real-text button:hover { opacity: .9; transform: translateY(-1px); }

/* 折叠的完整解读 */
.deep-read {
  margin-top: 20px; border: 1px solid var(--color-line); border-radius: 10px;
  background: var(--color-card); padding: 12px 18px;
}
.deep-read > summary { cursor: pointer; font-size: 13px; color: var(--color-accent); }
.deep-inner { padding-top: 14px; display: flex; flex-direction: column; gap: 16px; }
.deep-block h4 {
  font-family: var(--font-serif); font-size: 14px; color: var(--color-accent);
  margin: 0 0 6px; padding-left: 8px; border-left: 2px solid var(--color-accent);
}
.deep-block p { margin: 0 0 6px; font-size: 13px; line-height: 1.8; color: var(--color-ink-light); }
.deep-play { border-top: 1px dashed var(--color-line); padding-top: 12px; }
.deep-play > summary { cursor: pointer; font-size: 12.5px; color: var(--color-accent); }
.play-inner {
  display: grid; grid-template-columns: minmax(0, 1fr) 200px; gap: 18px;
  align-items: center; padding-top: 12px;
}
.sketch-mini { max-width: 200px; margin: 0 auto; }
.sketch-caption { text-align: center; font-size: 11px; color: var(--color-muted); margin: 0 0 8px; }

.fade-slide-enter-active, .fade-slide-leave-active { transition: opacity .24s ease, transform .24s ease; }
.fade-slide-enter-from, .fade-slide-leave-to { opacity: 0; transform: translateY(8px); }

@media (max-width: 1080px) {
  .theater-strip { grid-auto-columns: 124px; }
  .stage-grid { grid-template-columns: 1fr; }
}
@media (max-width: 600px) {
  .page { padding: 18px 14px 40px; }
  .banner-inner { flex-direction: column; align-items: flex-start; padding: 18px; }
  .page-title { font-size: 22px; }
  .trait-grid { grid-template-columns: 1fr; }
  .real-link { flex-direction: column; align-items: flex-start; }
  .play-inner { grid-template-columns: 1fr; }
}
@media (prefers-reduced-motion: reduce) {
  .petal, .float-ink, .wave-line, .drop-ring, .boat, .boat-bob,
  .cloud, .bird, .ink-dust, .mt-1, .mt-2, .seek-ring,
  .ripple, .ink-drop, .sway-boat, .tc-live, .story-ico,
  .title-ch, .hero-char, .action-chip, .hero-seal, .dice, .draw-line, .pop-dot, .chop-sweep {
    animation: none !important;
  }
}
</style>

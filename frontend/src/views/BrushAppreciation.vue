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
    <!-- 页面背景：宣纸底色 + 缓缓流动的淡彩光晕、纸面流光、远处水纹与花瓣（不放墨点，保持干净） -->
    <div class="page-deco" aria-hidden="true">
      <span class="soft-glow g1"></span>
      <span class="soft-glow g2"></span>
      <span class="soft-glow g3"></span>
      <span class="paper-sheen"></span>
      <svg class="bg-water" viewBox="0 0 1200 160" preserveAspectRatio="none">
        <defs>
          <pattern id="bgWaveTile" width="100" height="24" patternUnits="userSpaceOnUse">
            <path d="M0 12 q25 -8 50 0 t50 0" fill="none" stroke="rgba(96,132,138,.3)" stroke-width="1.3" />
          </pattern>
        </defs>
        <g class="bg-wave bw1"><rect x="-100" y="56" width="1400" height="24" fill="url(#bgWaveTile)" /></g>
        <g class="bg-wave bw2"><rect x="-100" y="92" width="1400" height="24" fill="url(#bgWaveTile)" /></g>
        <g class="bg-wave bw3"><rect x="-100" y="126" width="1400" height="24" fill="url(#bgWaveTile)" /></g>
      </svg>
      <span v-for="n in 6" :key="'p' + n" class="petal-wrap" :class="'pw' + n">
        <span class="petal" :class="'p' + n"></span>
      </span>
    </div>

    <!-- 卷首：会呼吸的水墨横幅 -->
    <header class="banner">
      <svg class="banner-art" viewBox="0 0 1200 150" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="apMount" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#8d999f" stop-opacity=".24" />
            <stop offset="100%" stop-color="#8d999f" stop-opacity="0" />
          </linearGradient>
          <linearGradient id="apWater" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#9db3b8" stop-opacity="0" />
            <stop offset="100%" stop-color="#9db3b8" stop-opacity=".16" />
          </linearGradient>
        </defs>
        <path class="mt mt-1" d="M0 104 Q120 38 250 86 Q380 26 520 82 Q660 34 810 90 Q960 40 1200 88 L1200 150 L0 150Z" fill="url(#apMount)" />
        <path class="mt mt-2" d="M0 112 Q160 66 320 104 Q480 56 640 102 Q820 58 1000 106 Q1120 74 1200 98 L1200 150 L0 150Z" fill="rgba(90,102,108,.12)" />
        <!-- 水面与流动水波 -->
        <rect y="108" width="1200" height="42" fill="url(#apWater)" />
        <path class="wave-line w1" d="M-40 119 Q20 113 80 119 T200 119 T320 119 T440 119 T560 119 T680 119 T800 119 T920 119 T1040 119 T1160 119 T1280 119" fill="none" stroke="rgba(72,100,110,.48)" stroke-width="1.7" />
        <path class="wave-line w2" d="M-40 127 Q30 122 100 127 T240 127 T380 127 T520 127 T660 127 T800 127 T940 127 T1080 127 T1220 127 T1360 127" fill="none" stroke="rgba(72,100,110,.34)" stroke-width="1.4" />
        <path class="wave-line w3" d="M-40 136 Q40 132 120 136 T280 136 T440 136 T600 136 T760 136 T920 136 T1080 136 T1240 136" fill="none" stroke="rgba(72,100,110,.22)" stroke-width="1.2" />
        <!-- 落水涟漪：水滴落下，水圈一圈圈荡开 -->
        <g class="ripple-spot rs-1" transform="translate(865 120)">
          <circle class="water-drop" r="2.6" fill="rgba(62,86,96,.62)" />
          <ellipse class="drop-ring dr1" rx="9" ry="3.2" fill="none" stroke="rgba(70,98,108,.62)" stroke-width="1.4" />
          <ellipse class="drop-ring dr2" rx="9" ry="3.2" fill="none" stroke="rgba(70,98,108,.48)" stroke-width="1.2" />
          <ellipse class="drop-ring dr3" rx="9" ry="3.2" fill="none" stroke="rgba(70,98,108,.34)" stroke-width="1" />
        </g>
        <g class="ripple-spot rs-2" transform="translate(430 131) scale(.85)">
          <circle class="water-drop" r="2.2" fill="rgba(62,86,96,.52)" />
          <ellipse class="drop-ring dr1" rx="8" ry="2.8" fill="none" stroke="rgba(70,98,108,.52)" stroke-width="1.3" />
          <ellipse class="drop-ring dr2" rx="8" ry="2.8" fill="none" stroke="rgba(70,98,108,.38)" stroke-width="1.1" />
          <ellipse class="drop-ring dr3" rx="8" ry="2.8" fill="none" stroke="rgba(70,98,108,.26)" stroke-width="1" />
        </g>
        <g class="cloud cloud-1"><ellipse cx="220" cy="62" rx="120" ry="18" fill="rgba(255,253,248,.6)" /><ellipse cx="300" cy="70" rx="90" ry="14" fill="rgba(255,253,248,.55)" /></g>
        <g class="cloud cloud-2"><ellipse cx="760" cy="48" rx="150" ry="20" fill="rgba(255,253,248,.58)" /><ellipse cx="860" cy="58" rx="96" ry="14" fill="rgba(255,253,248,.5)" /></g>
        <!-- 三只飞鸟：各自高度、速度不同，翅膀会扇动 -->
        <g class="bird bird-1"><g class="wing-flap"><path d="M0 0 Q7 -8 14 0 Q21 -8 28 0" fill="none" stroke="rgba(44,50,56,.78)" stroke-width="2" stroke-linecap="round" /></g></g>
        <g class="bird bird-2"><g class="wing-flap"><path d="M0 0 Q6 -6 12 0 Q18 -6 24 0" fill="none" stroke="rgba(44,50,56,.66)" stroke-width="1.8" stroke-linecap="round" /></g></g>
        <g class="bird bird-3"><g class="wing-flap"><path d="M0 0 Q5.5 -5.5 11 0 Q16.5 -5.5 22 0" fill="none" stroke="rgba(44,50,56,.64)" stroke-width="1.6" stroke-linecap="round" /></g></g>
        <!-- 一叶小舟：乌篷船、船夫撑篙，带水痕缓缓漂过 -->
        <g class="boat">
          <g class="boat-bob">
            <path class="boat-wake" d="M-30 11 Q-18 7 -6 10" fill="none" stroke="rgba(70,98,108,.4)" stroke-width="1.4" stroke-linecap="round" />
            <path d="M0 5 Q27 16 58 4 L51 12 Q28 19 9 12 Z" fill="rgba(44,50,56,.8)" />
            <path d="M31 5 L31 -24" fill="none" stroke="rgba(44,50,56,.78)" stroke-width="1.7" stroke-linecap="round" />
            <path d="M33 -23 Q48 -12 45 1 L33 1 Z" fill="rgba(120,132,132,.38)" stroke="rgba(44,50,56,.5)" stroke-width="1" />
            <path d="M18 1 L18 -1 M14 1 Q18 -7 23 1 Z" fill="rgba(44,50,56,.85)" stroke="rgba(44,50,56,.85)" stroke-width="1.2" stroke-linejoin="round" />
            <circle cx="18.5" cy="-1.5" r="2.6" fill="rgba(44,50,56,.82)" />
            <path d="M21 2 L39 -13" fill="none" stroke="rgba(44,50,56,.62)" stroke-width="1.4" stroke-linecap="round" />
          </g>
        </g>
      </svg>
      <div class="banner-inner">
        <div>
          <span class="banner-eyebrow">会动的笔墨小课堂 · 一点就开演</span>
          <h1 class="page-title" aria-label="笔墨图式交互赏析">
            <span class="title-chars">
              <span v-for="(ch, i) in TITLE_CHARS" :key="i" class="title-ch"
                :style="{ animationDelay: (0.15 + i * 0.11) + 's' }" aria-hidden="true">{{ ch }}</span>
            </span>
            <svg class="title-stroke" viewBox="0 0 240 12" preserveAspectRatio="none" aria-hidden="true">
              <path class="title-stroke-path" pathLength="100" d="M3 8 Q42 3 88 6 T168 6 T236 5" fill="none" stroke="rgba(140,75,62,.72)" stroke-width="2.6" stroke-linecap="round" />
            </svg>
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

                <!-- 对照真迹：直接点开名画大图，对照当前笔法 -->
                <section v-if="relatePainting || relatePainting === null && detail.relate_pid" class="real-link">
                  <button type="button" class="real-frame"
                    :aria-label="relatePainting ? `打开真迹《${relatePainting.name}》对照` : '打开真迹对照'"
                    @click="detail.relate_pid && (activePid = detail.relate_pid)">
                    <img v-if="relatePainting?.img_url" :src="relatePainting.img_url" :alt="relatePainting.name" />
                    <span v-else class="real-empty">名迹</span>
                    <span class="real-badge" aria-hidden="true">真迹</span>
                  </button>
                  <div class="real-text">
                    <h3>对照真迹看一看</h3>
                    <p v-if="relatePainting">看《{{ relatePainting.name }}》里「{{ profile.traits[0].title }}」落在哪儿，点开大图慢慢对照。</p>
                    <p v-else>打开相关名作，对照「{{ profile.traits[0].title }}」。</p>
                    <button v-if="detail.relate_pid" type="button" @click="activePid = detail.relate_pid">打开《{{ relatePainting?.name || '真迹' }}》对照 →</button>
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
                    <span class="hero-seal-wrap"><span class="hero-seal" aria-hidden="true">{{ groupSeal }}</span></span>
                  </div>
                  <h2 class="hero-name" :aria-label="titleOf(detail)">
                    <span v-for="(ch, i) in titleChars" :key="i" class="hero-char"
                      :style="{ animationDelay: (0.15 + i * 0.085) + 's' }" aria-hidden="true">{{ ch }}</span>
                  </h2>
                  <div class="analogy-bar">
                    <p class="analogy">{{ profile.analogy }}</p>
                  </div>
                  <div class="action-chips">
                    <span v-for="(step, i) in actionSteps" :key="i" class="action-chip"
                      :style="{ animationDelay: (1.45 + i * 0.22) + 's' }">{{ step }}</span>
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

/* 页面背景：暖宣纸底 + 缓慢流动的淡彩光晕、纸面流光、底部水纹与飘落花瓣 */
.page-deco {
  position: fixed; inset: 0; z-index: 0; overflow: hidden; pointer-events: none;
  background:
    radial-gradient(ellipse at 50% 0%, rgba(255, 253, 247, .9), transparent 60%),
    linear-gradient(180deg, #fbf7ef 0%, #f7f1e6 46%, #f3ebdc 100%);
}
.soft-glow {
  position: absolute; border-radius: 50%; filter: blur(70px);
  will-change: transform, opacity;
}
.g1 {
  width: 50vw; height: 50vw; left: -14vw; top: -12vh;
  background: radial-gradient(circle, rgba(148, 186, 186, .5) 0%, rgba(148, 186, 186, 0) 70%);
  animation: glowDriftA 24s ease-in-out infinite alternate;
}
.g2 {
  width: 46vw; height: 46vw; right: -15vw; top: 24vh;
  background: radial-gradient(circle, rgba(228, 193, 146, .5) 0%, rgba(228, 193, 146, 0) 70%);
  animation: glowDriftB 28s ease-in-out infinite alternate;
}
.g3 {
  width: 42vw; height: 42vw; left: 24vw; bottom: -22vh;
  background: radial-gradient(circle, rgba(208, 152, 132, .32) 0%, rgba(208, 152, 132, 0) 70%);
  animation: glowDriftC 32s ease-in-out infinite alternate;
}
@keyframes glowDriftA {
  0% { transform: translate3d(0, 0, 0) scale(1); opacity: .7; }
  50% { transform: translate3d(10vw, 7vh, 0) scale(1.16); opacity: 1; }
  100% { transform: translate3d(3vw, -4vh, 0) scale(.92); opacity: .72; }
}
@keyframes glowDriftB {
  0% { transform: translate3d(0, 0, 0) scale(1); opacity: .65; }
  50% { transform: translate3d(-9vw, -8vh, 0) scale(1.18); opacity: 1; }
  100% { transform: translate3d(-3vw, 6vh, 0) scale(.94); opacity: .68; }
}
@keyframes glowDriftC {
  0% { transform: translate3d(0, 0, 0) scale(1); opacity: .55; }
  50% { transform: translate3d(-11vw, -6vh, 0) scale(1.22); opacity: .98; }
  100% { transform: translate3d(6vw, 3vh, 0) scale(.9); opacity: .58; }
}
/* 一道柔和的纸面流光缓缓斜扫而过 */
.paper-sheen {
  position: absolute; top: -20%; bottom: -20%; left: -45%; width: 34vw;
  background: linear-gradient(100deg, rgba(255, 255, 255, 0), rgba(255, 255, 255, .5) 50%, rgba(255, 255, 255, 0));
  transform: rotate(9deg); filter: blur(14px); opacity: 0;
  animation: sheenSweep 16s ease-in-out infinite;
}
@keyframes sheenSweep {
  0% { transform: translateX(0) rotate(9deg); opacity: 0; }
  10% { opacity: .85; }
  62% { opacity: .5; }
  100% { transform: translateX(200vw) rotate(9deg); opacity: 0; }
}
/* 底部远水：三道极淡的水纹缓缓横移，周期化图案可无缝循环 */
.bg-water {
  position: absolute; left: 0; right: 0; bottom: -6px; width: 100%; height: 168px;
  opacity: .55;
}
.bg-wave { animation: bgWaveMove 20s linear infinite; will-change: transform; }
.bg-wave.bw2 { animation-duration: 28s; animation-direction: reverse; opacity: .72; }
.bg-wave.bw3 { animation-duration: 36s; animation-delay: -6s; opacity: .48; }
@keyframes bgWaveMove { from { transform: translateX(0); } to { transform: translateX(-100px); } }
.petal-wrap {
  position: absolute; top: -34px; left: var(--x, 6%);
  animation: petalFall var(--t, 22s) linear var(--dl, 0s) infinite;
  will-change: transform;
}
.petal {
  display: block; width: var(--w, 12px); height: var(--h, 8px);
  border-radius: 80% 0 80% 0;
  background: linear-gradient(135deg, #f8ddd6 0%, #eab3a7 46%, #cd7e6f 100%);
  box-shadow: 0 0 4px rgba(184, 74, 60, .1);
  animation: petalSway 3.8s ease-in-out infinite alternate;
}
@keyframes petalFall {
  0% { transform: translate3d(0, -10px, 0) rotate(0deg); opacity: 0; }
  8% { opacity: .72; }
  50% { transform: translate3d(var(--dx, 34px), 52vh, 0) rotate(170deg); opacity: .66; }
  92% { opacity: .55; }
  100% { transform: translate3d(calc(var(--dx, 34px) * -.5), calc(100vh + 50px), 0) rotate(360deg); opacity: .12; }
}
@keyframes petalSway {
  from { transform: translateX(-5px) rotate(-15deg) scaleX(1); }
  to { transform: translateX(5px) rotate(18deg) scaleX(.76); }
}
/* 只在两侧留白各飘三片，不往内容里堆 */
.pw1 { --x: 1.6%; --w: 14px; --h: 10px; --t: 21s; --dl: -4s; --dx: 26px; }
.pw2 { --x: 4.4%; --w: 10px; --h: 7px; --t: 27s; --dl: -15s; --dx: 32px; }
.pw3 { --x: 2.8%; --w: 12px; --h: 8px; --t: 24s; --dl: -23s; --dx: 22px; }
.pw4 { --x: 95.6%; --w: 13px; --h: 9px; --t: 22s; --dl: -8s; --dx: 28px; }
.pw5 { --x: 97.4%; --w: 10px; --h: 7px; --t: 28s; --dl: -18s; --dx: 24px; }
.pw6 { --x: 92.8%; --w: 11px; --h: 8px; --t: 25s; --dl: -12s; --dx: 34px; }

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
.wave-line { stroke-dasharray: 54 28; animation: waveFlow 4.2s linear infinite; }
.wave-line.w2 { animation-duration: 6.4s; animation-direction: reverse; animation-delay: -2s; }
.wave-line.w3 { animation-duration: 8.6s; animation-delay: -1.2s; }
@keyframes waveFlow { to { stroke-dashoffset: -164; } }
/* 落水涟漪：水滴落下，三圈水纹依次荡开 */
.water-drop { transform-box: fill-box; transform-origin: center; animation: dropFall 2.8s ease-in infinite; }
@keyframes dropFall {
  0% { transform: translateY(-22px) scale(.6); opacity: 0; }
  14% { opacity: 1; }
  23% { transform: translateY(0) scale(1); opacity: 1; }
  27% { transform: translateY(1px) scale(.45); opacity: 0; }
  100% { transform: translateY(1px) scale(.45); opacity: 0; }
}
.drop-ring { transform-box: fill-box; transform-origin: center; animation: ringWave 2.8s ease-out infinite; opacity: 0; }
@keyframes ringWave {
  0%, 24% { transform: scale(.35); opacity: 0; }
  29% { opacity: .95; }
  64% { transform: scale(4.8); opacity: 0; }
  100% { transform: scale(4.8); opacity: 0; }
}
.rs-1 .water-drop { animation-delay: -.5s; }
.rs-1 .dr1 { animation-delay: .15s; }
.rs-1 .dr2 { animation-delay: .41s; }
.rs-1 .dr3 { animation-delay: .67s; }
.rs-2 .water-drop { animation-delay: -1.8s; }
.rs-2 .dr1 { animation-delay: -1.15s; }
.rs-2 .dr2 { animation-delay: -.89s; }
.rs-2 .dr3 { animation-delay: -.63s; }
/* 小舟缓缓横渡，随波轻晃 */
.boat { animation: boatDrift 26s linear -5s infinite; }
.boat-bob { animation: boatBob 2.8s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
@keyframes boatDrift {
  0% { transform: translate(-90px, 128px); opacity: 0; }
  5% { opacity: 1; }
  95% { opacity: 1; }
  100% { transform: translate(1280px, 124px); opacity: 0; }
}
@keyframes boatBob {
  0%, 100% { transform: translateY(0) rotate(-3.5deg); }
  50% { transform: translateY(-2.5px) rotate(3.5deg); }
}
.boat-wake { animation: wakeFade 1.6s ease-in-out infinite alternate; }
@keyframes wakeFade { from { opacity: .25; } to { opacity: .85; } }
.cloud { animation: cloudMove 22s linear infinite; }
.cloud-2 { animation-duration: 30s; animation-delay: -9s; }
@keyframes cloudMove { from { transform: translateX(-180px); } to { transform: translateX(1250px); } }
/* 三只飞鸟：高度、速度、翅膀扇动各不相同（SVG 内用 --by 控制高度） */
.bird { animation: birdFly var(--t, 16s) linear var(--dl, 0s) infinite; }
.bird-1 { --by: 34px; --t: 14s; --dl: -2s; }
.bird-2 { --by: 52px; --t: 18s; --dl: -9s; }
.bird-3 { --by: 24px; --t: 23s; --dl: -15s; }
@keyframes birdFly {
  0% { transform: translate(-34px, var(--by, 30px)); opacity: 0; }
  5% { opacity: 1; }
  93% { opacity: 1; }
  100% { transform: translate(1260px, calc(var(--by, 30px) - 6px)); opacity: 0; }
}
.wing-flap { transform-box: fill-box; transform-origin: center; animation: wingFlap .62s ease-in-out infinite alternate; }
@keyframes wingFlap { from { transform: scaleY(1); } to { transform: scaleY(.42); } }
.banner-inner {
  position: relative; z-index: 1;
  display: flex; align-items: center; justify-content: space-between;
  gap: 16px; padding: 22px 28px;
}
.banner-eyebrow {
  display: inline-block; font-size: 11px; letter-spacing: 2px; color: #8c4b3e;
  margin-bottom: 4px; animation: inkAppear .6s ease both;
}
.page-title {
  position: relative; font-family: var(--font-serif); font-size: 28px; margin: 0 0 4px;
  display: flex; flex-direction: column; align-items: flex-start;
}
.title-chars { display: flex; flex-wrap: wrap; }
.title-ch {
  display: inline-block; transform-origin: 30% 75%;
  animation: titleInk 1s cubic-bezier(.18, .75, .25, 1) both;
}
@keyframes titleInk {
  0% { opacity: 0; transform: translateY(12px) scale(1.45) rotate(-5deg); filter: blur(11px); }
  45% { opacity: .55; filter: blur(4px); }
  72% { opacity: .95; filter: blur(.8px); }
  100% { opacity: 1; transform: translateY(0) scale(1) rotate(0); filter: blur(0); }
}
.title-stroke { display: block; width: 238px; max-width: 96%; height: 11px; margin-top: -2px; overflow: visible; }
.title-stroke-path { stroke-dasharray: 100; stroke-dashoffset: 100; animation: titleStroke .95s cubic-bezier(.4, 0, .2, 1) 1.8s forwards; }
@keyframes titleStroke { to { stroke-dashoffset: 0; } }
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
  background: linear-gradient(120deg, #fffdf8 0%, #f8f1e4 30%, #fdf7ec 52%, #f2e7d4 76%, #fffdf8 100%);
  background-size: 240% 100%;
  animation: cardBreath 7s ease-in-out infinite;
}
@keyframes cardBreath {
  0%, 100% {
    background-position: 0% 50%;
    border-color: #e2d7c5; border-left-color: var(--color-accent);
    box-shadow: 0 2px 8px rgba(60, 50, 35, .04), 0 0 0 0 rgba(140, 75, 62, 0);
  }
  50% {
    background-position: 100% 50%;
    border-color: rgba(140, 75, 62, .38); border-left-color: var(--color-accent);
    box-shadow: 0 8px 22px rgba(140, 75, 62, .14), 0 0 0 3px rgba(140, 75, 62, .06);
  }
}
.hero-card::before {
  content: ''; position: absolute; right: -56px; top: -64px; width: 190px; height: 190px; border-radius: 50%;
  background: radial-gradient(circle, rgba(140, 75, 62, .22), rgba(140, 75, 62, 0) 68%);
  animation: heroBreath 5.5s ease-in-out infinite; pointer-events: none;
}
.hero-card::after {
  content: ''; position: absolute; left: -60px; bottom: -76px; width: 190px; height: 190px; border-radius: 50%;
  background: radial-gradient(circle, rgba(86, 104, 112, .18), rgba(86, 104, 112, 0) 68%);
  animation: heroBreath 6.5s ease-in-out .8s infinite reverse; pointer-events: none;
}
@keyframes heroBreath {
  0%, 100% { transform: scale(.82) translate(0, 0); opacity: .5; }
  50% { transform: scale(1.25) translate(-8px, 10px); opacity: 1; }
}
.hero-top { position: relative; display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; }
.group-pill {
  font-size: 11px; color: #8c4b3e; background: rgba(140, 75, 62, .1);
  border: 1px solid rgba(140, 75, 62, .28); border-radius: 4px; padding: 3px 9px;
}
.hero-seal-wrap {
  display: inline-grid; place-items: center; flex: none; transform-origin: 50% 60%;
  animation: sealSway 3.3s ease-in-out 1.4s infinite;
}
.hero-seal {
  display: grid; place-items: center; width: 32px; height: 32px;
  font-family: var(--font-serif); font-size: 17px; color: #fff9f2;
  background: radial-gradient(circle at 32% 28%, #cf5a42, #b8402c 56%, #9b3121);
  border-radius: 4px; box-shadow: 0 3px 9px rgba(184, 64, 44, .36), inset 0 0 0 2px rgba(255, 245, 232, .3);
  animation: sealStamp .75s cubic-bezier(.2, 1.55, .35, 1) .65s both;
}
@keyframes sealStamp {
  0% { opacity: 0; transform: scale(2.7) rotate(-24deg); }
  55% { opacity: 1; transform: scale(.85) rotate(5deg); }
  76% { transform: scale(1.08) rotate(-2deg); }
  100% { opacity: 1; transform: scale(1) rotate(0); }
}
@keyframes sealSway {
  0%, 100% { transform: rotate(0deg) translateY(0); }
  25% { transform: rotate(-6deg) translateY(-1px); }
  75% { transform: rotate(6deg) translateY(-1px); }
}
.hero-name {
  position: relative; font-family: var(--font-serif); font-size: 25px; margin: 0 0 8px;
  line-height: 1.3; letter-spacing: 1px;
}
.hero-char {
  display: inline-block; transform-origin: 30% 75%;
  animation: heroInk .8s cubic-bezier(.18, .75, .25, 1) both;
}
@keyframes heroInk {
  0% { opacity: 0; transform: translateY(10px) scale(1.42) rotate(-4deg); filter: blur(9px); }
  48% { opacity: .6; filter: blur(3px); }
  100% { opacity: 1; transform: translateY(0) scale(1) rotate(0); filter: blur(0); }
}
/* 比喻放在一条浓墨条上，墨条从左往右铺开 */
.analogy-bar {
  position: relative; margin: 0 0 11px; padding: 9px 15px 9px 16px;
  border-radius: 5px 16px 13px 6px / 11px 9px 12px 7px;
  background:
    radial-gradient(ellipse at 92% 28%, rgba(255, 255, 255, .16), transparent 46%),
    linear-gradient(92deg, #34393d 0%, #464b4e 46%, #59524b 80%, #6f5c4e 100%);
  box-shadow: 0 3px 10px rgba(36, 40, 44, .2), inset 0 0 0 1px rgba(255, 255, 255, .07);
  overflow: hidden;
  clip-path: inset(0 100% 0 0);
  animation: inkBarIn .85s cubic-bezier(.3, .7, .25, 1) .95s forwards;
}
@keyframes inkBarIn {
  from { clip-path: inset(0 100% 0 0); }
  to { clip-path: inset(0 0 0 0); }
}
.analogy-bar::before {
  content: ''; position: absolute; right: -14px; top: -14px; width: 68px; height: 68px; border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 255, 255, .16), transparent 66%); pointer-events: none;
}
.analogy-bar::after {
  content: ''; position: absolute; left: 9px; right: 20px; bottom: 2px; height: 1px;
  background: linear-gradient(90deg, transparent, rgba(255, 248, 238, .3), transparent); pointer-events: none;
}
.analogy {
  position: relative; z-index: 1;
  font-family: var(--font-serif); font-size: 14.5px; font-weight: 600;
  color: #fff8ee; margin: 0; line-height: 1.65; letter-spacing: .3px;
  text-shadow: 0 1px 2px rgba(0, 0, 0, .28);
  animation: analogyText .7s ease 1.35s both;
}
@keyframes analogyText {
  from { opacity: 0; transform: translateX(-8px); filter: blur(4px); }
  to { opacity: 1; transform: translateX(0); filter: blur(0); }
}
.action-chips { position: relative; display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 9px; }
.action-chip {
  font-size: 11.5px; color: #6d4a3b; background: #f6ecdf; border: 1px solid #e6d6c1;
  border-radius: 999px; padding: 4px 10px; transform-origin: 20% 60%;
  animation: chipPop .55s cubic-bezier(.2, 1.35, .4, 1) both;
}
@keyframes chipPop {
  0% { opacity: 0; transform: translateY(8px) scale(.55) rotate(-3deg); }
  60% { opacity: 1; transform: translateY(-2px) scale(1.12) rotate(1deg); }
  100% { opacity: 1; transform: translateY(0) scale(1) rotate(0); }
}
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

/* 对照真迹：点缩略图或按钮打开名画大图 */
.real-link {
  display: flex; align-items: center; gap: 16px; padding: 13px 16px;
  border: 1px solid #e2d7c5; border-radius: 10px; background: #faf6ef;
}
.real-frame {
  position: relative; flex: none; width: 152px; height: 104px; padding: 0; cursor: pointer;
  overflow: hidden; border-radius: 6px; border: 1px solid #e2d7c5; background: #f3ecdf;
  appearance: none; transition: border-color .22s, box-shadow .22s, transform .22s;
}
.real-frame:hover, .real-frame:focus-visible {
  border-color: #b98a76; transform: translateY(-2px); box-shadow: 0 5px 14px rgba(60, 50, 35, .12); outline: none;
}
.real-frame img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .45s ease; }
.real-frame:hover img, .real-frame:focus-visible img { transform: scale(1.08); }
.real-empty { display: grid; place-items: center; width: 100%; height: 100%; font-family: var(--font-serif); color: var(--color-muted); }
.real-badge {
  position: absolute; left: 6px; top: 6px; font-family: var(--font-serif); font-size: 10px; color: #fff9f2;
  background: rgba(184, 64, 44, .9); padding: 1px 5px; border-radius: 3px; pointer-events: none;
  box-shadow: 0 1px 4px rgba(60, 30, 20, .25);
}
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
  .soft-glow, .paper-sheen, .bg-wave, .petal-wrap, .petal, .wave-line, .water-drop, .drop-ring, .boat, .boat-bob, .boat-wake,
  .cloud, .bird, .wing-flap, .mt-1, .mt-2,
  .ripple, .ink-drop, .sway-boat, .tc-live, .story-ico,
  .title-ch, .title-stroke-path, .hero-card, .hero-char, .analogy-bar, .analogy,
  .action-chip, .hero-seal, .hero-seal-wrap, .dice, .draw-line, .pop-dot, .chop-sweep {
    animation: none !important;
  }
  .analogy-bar { clip-path: none !important; }
  .title-stroke-path { stroke-dashoffset: 0 !important; }
}
</style>

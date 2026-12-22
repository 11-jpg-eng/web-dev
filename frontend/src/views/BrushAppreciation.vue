<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import LoadingMask from '@/components/LoadingMask.vue'
import EmptyTip from '@/components/EmptyTip.vue'
import BrushShowcase from '@/components/BrushShowcase.vue'
import BrushMiniDemo from '@/components/BrushMiniDemo.vue'
import BrushSketch from '@/components/BrushSketch.vue'
import BrushMetrics from '@/components/BrushMetrics.vue'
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
        <g class="cloud cloud-1"><ellipse cx="220" cy="62" rx="120" ry="18" fill="rgba(255,253,248,.6)" /><ellipse cx="300" cy="70" rx="90" ry="14" fill="rgba(255,253,248,.55)" /></g>
        <g class="cloud cloud-2"><ellipse cx="760" cy="48" rx="150" ry="20" fill="rgba(255,253,248,.58)" /><ellipse cx="860" cy="58" rx="96" ry="14" fill="rgba(255,253,248,.5)" /></g>
        <g class="bird bird-1"><path d="M0 0 Q6 -6 12 0 Q18 -6 24 0" fill="none" stroke="rgba(62,66,72,.45)" stroke-width="1.5" stroke-linecap="round" /></g>
        <g class="bird bird-2"><path d="M0 0 Q5 -5 10 0 Q15 -5 20 0" fill="none" stroke="rgba(62,66,72,.32)" stroke-width="1.3" stroke-linecap="round" /></g>
      </svg>
      <span class="ink-dust d1" aria-hidden="true"></span>
      <span class="ink-dust d2" aria-hidden="true"></span>
      <span class="ink-dust d3" aria-hidden="true"></span>
      <span class="ink-dust d4" aria-hidden="true"></span>
      <div class="banner-inner">
        <div>
          <span class="banner-eyebrow">一笔一故事 · 一图一乾坤</span>
          <h1 class="page-title">笔墨图式交互赏析</h1>
          <p class="page-subtitle">看一遍怎么画，记住一个特点，再去名画里找它</p>
        </div>
        <button type="button" class="to-levels" @click="goLevels">用图式闯关 →</button>
      </div>
    </header>

    <div class="stage">
      <LoadingMask :visible="listLoading" />
      <EmptyTip v-if="listError" type="error" :message="listError" retryable @retry="loadList" />
      <EmptyTip v-else-if="listEmpty" message="暂无图式条目" />

      <template v-else>
        <!-- ① 笔法小剧场：每张类别卡都在实时画自己的笔法 -->
        <section class="theater" aria-label="笔法类别">
          <div class="theater-head">
            <h2>笔法小剧场 <span>每张卡都在演示，点一下就换台</span></h2>
            <span class="count-note">共 {{ items.length }} 种图式</span>
          </div>
          <div class="theater-strip">
            <button v-for="(g, idx) in groupedItems" :key="g.id" type="button"
              class="theater-card" :class="{ on: activeGroup === g.id }" @click="selectGroup(g.id)">
              <div class="tc-canvas"><BrushMiniDemo :profile-id="g.id" :seed="idx + 1" /></div>
              <div class="tc-foot"><strong>{{ g.label }}</strong><span>{{ g.items.length }} 种</span></div>
              <span v-if="activeGroup === g.id" class="tc-seal">赏</span>
            </button>
            <button type="button" class="theater-card all-card" :class="{ on: activeGroup === 'all' }" @click="activeGroup = 'all'">
              <div class="tc-canvas"><BrushMiniDemo profile-id="composite" :seed="99" /></div>
              <div class="tc-foot"><strong>全部图式</strong><span>{{ items.length }} 种</span></div>
              <span v-if="activeGroup === 'all'" class="tc-seal">赏</span>
            </button>
          </div>
        </section>

        <!-- ② 图式横卷：不再是一整列单边清单，改成一排可横向展开的卷轴 -->
        <div class="strip-head">
          <span class="strip-title">{{ currentGroupLabel }} · 图式卷轴</span>
          <small>选一个，下面的舞台立刻画给你看</small>
        </div>
        <div class="scroll-strip" role="tablist" aria-label="图式条目">
          <button v-for="item in shownItems" :key="item.lid" type="button" role="tab"
            :aria-selected="String(item.lid) === String(activeLid)"
            class="scroll-item" :class="{ active: String(item.lid) === String(activeLid) }"
            @click="select(item.lid)">
            <span class="num">{{ item.lid }}</span>
            <span class="name">{{ titleOf(item) }}</span>
            <span class="ink-underline" aria-hidden="true"></span>
          </button>
        </div>

        <!-- ③ 主舞台：左大动态演示台 + 右故事与解读，左右均衡 -->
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

                <!-- 三个一眼能懂的特点，点击切换演示重点 -->
                <section class="traits">
                  <div class="traits-head">一眼记住这三点 <small>点一下，演示会着重给你看</small></div>
                  <div class="trait-grid">
                    <button v-for="(tr, i) in profile.traits" :key="tr.title" type="button"
                      class="trait-card" :class="{ on: focus === i }" @click="focus = i">
                      <span class="trait-no">0{{ i + 1 }}</span>
                      <svg class="trait-icon" :key="`${activeLid}-${i}-${focus}`" viewBox="0 0 32 32" fill="none"
                        stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                        <path class="trait-path" :d="TRAIT_ICONS[tr.icon] || TRAIT_ICONS.wave" />
                      </svg>
                      <strong>{{ tr.title }}</strong>
                      <span>{{ tr.note }}</span>
                    </button>
                  </div>
                </section>

                <!-- 真迹寻笔：光圈在名画上慢慢巡游 -->
                <section v-if="relatePainting || relatePainting === null && detail.relate_pid" class="real-link">
                  <div class="real-frame" @click="detail.relate_pid && (activePid = detail.relate_pid)">
                    <img v-if="relatePainting?.img_url" :src="relatePainting.img_url" :alt="relatePainting.name" />
                    <span v-else class="real-empty">名迹</span>
                    <span class="seek-ring" aria-hidden="true"></span>
                    <span class="seek-tag" aria-hidden="true">寻笔中</span>
                  </div>
                  <div class="real-text">
                    <h3>去真迹里找找它</h3>
                    <p v-if="relatePainting">在《{{ relatePainting.name }}》里，试着找出这种「{{ profile.traits[0].title }}」的笔法。</p>
                    <p v-else>对照这幅名作，看看这种笔法落在了哪里。</p>
                    <button v-if="detail.relate_pid" type="button" @click="activePid = detail.relate_pid">打开这幅作品 →</button>
                  </div>
                </section>
              </div>
            </transition>
          </div>

          <aside class="stage-side">
            <transition name="fade-slide" mode="out-in">
              <div v-if="detail" :key="activeLid" class="side-inner">
                <!-- 一眼记住 -->
                <header class="hero-card">
                  <div class="hero-title-row">
                    <span class="group-pill">{{ profile.groupLabel }}</span>
                    <h2>{{ titleOf(detail) }}</h2>
                  </div>
                  <p class="analogy">「{{ profile.analogy }}」</p>
                  <p class="action">{{ profile.action }}</p>
                  <span class="origin">名字由来 · {{ originNote }}</span>
                </header>

                <!-- 故事性：插画会逐笔自绘 -->
                <section class="story-card">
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
                  <div class="story-body">
                    <h3>这个画法是怎么来的？ <span class="story-quest">闯关第 1 关 · 来历</span></h3>
                    <p>{{ profile.story }}</p>
                    <button type="button" class="replay-story" @click="replayWithStory">▶ 带着故事闯关看一遍</button>
                  </div>
                </section>

                <!-- 滑块：实时改变中央演示 -->
                <div class="sliders">
                  <div class="sliders-head">动手调一调 <small>拉动滑块，左边的大演示立刻变</small></div>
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
              </div>
            </transition>
          </aside>
        </div>

        <!-- ④ 原文字与数据收进折叠，想深入时仍有 -->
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
            <BrushMetrics :density="effDensity" :dots="effDots" :whitespace="effWhitespace" />
            <div class="deep-block">
              <h4>延伸知识 · {{ knowledge.type }}</h4>
              <p><b>代表画家：</b>{{ knowledge.masters }}</p>
              <p><b>典型作品：</b>{{ knowledge.works }}</p>
              <p><b>历史渊源：</b>{{ knowledge.origin }}</p>
              <p><b>赏析要点：</b>{{ knowledge.points.join('；') }}</p>
            </div>
            <div class="sketch-mini">
              <p class="sketch-caption">通用水墨示意（对照滑块调节）</p>
              <BrushSketch :seed="activeLid" :kind="kindOf(detail)"
                :density="effDensity" :dots="effDots" :whitespace="effWhitespace" />
            </div>
          </div>
        </details>
      </template>
    </div>

    <PaintingInfo :visible="!!activePid" :pid="activePid" @close="activePid = ''" />
  </div>
</template>

<style scoped>
.appreciation-page { position: relative; overflow: hidden; }

/* 卷首动态横幅 */
.banner {
  position: relative; overflow: hidden; margin-bottom: 20px;
  border: 1px solid #e2d7c5; border-radius: 12px;
  background: linear-gradient(110deg, #fffdf8 0%, #f8f2e7 52%, #f1e8d9 100%);
}
.banner-art { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.mt-1 { animation: mtDrift 18s ease-in-out infinite alternate; }
.mt-2 { animation: mtDrift 13s ease-in-out infinite alternate-reverse; }
@keyframes mtDrift { from { transform: translateX(-18px); } to { transform: translateX(18px); } }
.cloud { animation: cloudMove 22s linear infinite; }
.cloud-2 { animation-duration: 30s; animation-delay: -9s; }
@keyframes cloudMove { from { transform: translateX(-180px); } to { transform: translateX(1250px); } }
.bird { animation: birdFly 16s linear infinite; }
.bird-1 { top: 26px; }
.bird-2 { top: 44px; animation-duration: 21s; animation-delay: -7s; }
@keyframes birdFly {
  0% { transform: translate(-40px, 0); opacity: 0; }
  8%, 88% { opacity: .75; }
  100% { transform: translate(1260px, -18px); opacity: 0; }
}
.ink-dust {
  position: absolute; border-radius: 50%; pointer-events: none;
  background: radial-gradient(circle, rgba(60,64,70,.22), rgba(60,64,70,0) 70%);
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
  display: inline-block; font-size: 11px; letter-spacing: 3px; color: #8c4b3e;
  margin-bottom: 4px; animation: inkAppear .6s ease both;
}
.page-title { font-family: var(--font-serif); font-size: 28px; margin: 0 0 4px; animation: inkAppear .7s .1s ease both; }
.page-subtitle { color: var(--color-muted); font-size: 13px; margin: 0; animation: inkAppear .8s .2s ease both; }
@keyframes inkAppear { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
.to-levels {
  flex: 0 0 auto; border: 1px solid var(--color-accent); background: var(--color-accent);
  color: #fff; border-radius: 999px; padding: 9px 18px; font-size: 14px; cursor: pointer;
  transition: opacity .2s, transform .2s;
}
.to-levels:hover { opacity: .88; transform: translateY(-2px); }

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
.theater-card:hover { transform: translateY(-4px); border-color: #b98a76; box-shadow: 0 6px 16px rgba(60,50,35,.09); }
.theater-card.on {
  border-color: var(--color-accent); background: #fdf6ec;
  box-shadow: 0 0 0 2px rgba(140,75,62,.14), 0 6px 16px rgba(140,75,62,.1);
}
.tc-canvas { height: 66px; border-radius: 6px; overflow: hidden; border: 1px solid #eee6d8; }
.tc-foot { display: flex; align-items: center; justify-content: space-between; gap: 4px; padding: 6px 4px 0; }
.tc-foot strong { font-family: var(--font-serif); font-size: 12.5px; white-space: nowrap; }
.tc-foot span { font-size: 10px; color: var(--color-muted); }
.tc-seal {
  position: absolute; right: 7px; top: 7px; width: 17px; height: 17px;
  display: grid; place-items: center; background: #b8402c; color: #fff;
  font-family: var(--font-serif); font-size: 10px; border-radius: 2px;
  animation: sealPop .35s cubic-bezier(.2, 1.5, .4, 1) both;
}
@keyframes sealPop { from { opacity: 0; transform: scale(1.8) rotate(-14deg); } to { opacity: 1; transform: scale(1) rotate(0); } }

/* 图式横卷 */
.strip-head { display: flex; align-items: baseline; gap: 10px; margin: 0 0 8px; }
.strip-title { font-family: var(--font-serif); font-size: 14px; color: var(--color-accent); }
.strip-head small { font-size: 11px; color: var(--color-muted); }
.scroll-strip {
  display: flex; gap: 7px; overflow-x: auto; padding: 4px 2px 10px; margin-bottom: 14px;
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
.scroll-item.active { border-color: var(--color-accent); background: var(--color-accent); color: #fff; }
.scroll-item.active .num { color: rgba(255,255,255,.75); }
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

/* 一眼记住 */
.hero-card {
  padding: 16px 18px; border-radius: 10px;
  border: 1px solid #e2d7c5; border-left: 4px solid var(--color-accent);
  background: linear-gradient(120deg, #fffdf8, #f7f1e6);
}
.hero-title-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.hero-title-row h2 { font-family: var(--font-serif); font-size: 22px; margin: 0; }
.group-pill {
  font-size: 11px; color: #8c4b3e; background: rgba(140,75,62,.1);
  border: 1px solid rgba(140,75,62,.28); border-radius: 4px; padding: 3px 9px;
}
.analogy { font-family: var(--font-serif); font-size: 16px; font-weight: 600; color: #5a3b32; margin: 10px 0 6px; line-height: 1.6; }
.action { margin: 0 0 8px; color: var(--color-ink-light); font-size: 13px; }
.origin { font-size: 11.5px; color: var(--color-muted); }

/* 故事卡：插画逐笔自绘 */
.story-card {
  display: grid; grid-template-columns: 104px minmax(0, 1fr); gap: 14px; align-items: center;
  padding: 14px 16px; border: 1px solid #e2d7c5; border-radius: 10px; background: #fffdf8;
}
.story-art { display: flex; justify-content: center; }
.story-svg { width: 102px; height: 82px; }
.draw-line { stroke-dasharray: 100; stroke-dashoffset: 100; animation: drawSelf 1.1s ease-out var(--d, 0s) forwards; }
@keyframes drawSelf { to { stroke-dashoffset: 0; } }
.pop-dot { transform-box: fill-box; transform-origin: center; transform: scale(0); animation: dotPop .45s cubic-bezier(.2,1.5,.4,1) var(--d, 0s) forwards; }
@keyframes dotPop { to { transform: scale(1); } }
.chop-sweep { stroke-dasharray: 100; stroke-dashoffset: 100; animation: drawSelf .5s ease-out var(--d, .5s) forwards; }
.sway-boat { animation: boatSway 3s ease-in-out infinite; transform-origin: 84px 74px; }
@keyframes boatSway { 0%,100% { transform: translateY(0) rotate(-2deg); } 50% { transform: translateY(-2px) rotate(2deg); } }
.ripple { transform-box: fill-box; transform-origin: center; transform: scale(.2); opacity: 0; animation: rippleOut 1.2s ease-out var(--d, .3s) infinite; }
@keyframes rippleOut { 0% { transform: scale(.2); opacity: 0; } 35% { opacity: 1; } 100% { transform: scale(1.25); opacity: 0; } }
.ink-drop { animation: inkFall 1.4s ease-in var(--d, 0s) infinite; }
@keyframes inkFall { 0%, 12% { transform: translateY(-16px); opacity: 0; } 30% { opacity: 1; } 55% { transform: translateY(30px); opacity: 1; } 60%, 100% { transform: translateY(34px); opacity: 0; } }
.seal-drop { animation: sealDrop .6s cubic-bezier(.2,1.5,.4,1) 1s both; transform-origin: center; }
@keyframes sealDrop { from { transform: translateY(-24px) scale(1.5); opacity: 0; } to { transform: translateY(0) scale(1); opacity: 1; } }
.story-body h3 { font-family: var(--font-serif); font-size: 14px; color: var(--color-accent); margin: 0 0 6px; display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
.story-quest {
  font-family: var(--font-sans); font-size: 10px; font-weight: 400; color: #8c4b3e;
  background: rgba(184, 64, 44, .08); border: 1px solid rgba(184, 64, 44, .22);
  border-radius: 999px; padding: 1px 7px;
}
.story-body p { margin: 0 0 9px; font-size: 12.5px; line-height: 1.8; color: var(--color-ink-light); }
.replay-story {
  font-size: 11.5px; padding: 5px 11px; border-radius: 999px; cursor: pointer;
  color: var(--color-accent); background: #f7efe7; border: 1px solid rgba(140,75,62,.3);
  transition: background .2s;
}
.replay-story:hover { background: #ecdfd2; }

/* 滑块 */
.sliders {
  padding: 13px 16px; border: 1px solid var(--color-line);
  border-radius: 10px; background: var(--color-card);
}
.sliders-head { font-family: var(--font-serif); font-size: 13.5px; color: var(--color-accent); margin-bottom: 10px; }
.sliders-head small { font-family: var(--font-sans); font-size: 11px; color: var(--color-muted); margin-left: 6px; }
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

/* 三个特点 */
.traits-head { font-family: var(--font-serif); font-size: 15px; color: var(--color-accent); margin-bottom: 10px; }
.traits-head small { font-family: inherit; font-size: 11px; color: var(--color-muted); margin-left: 8px; }
.trait-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.trait-card {
  position: relative; display: flex; flex-direction: column; align-items: flex-start;
  padding: 13px 14px; border-radius: 9px; text-align: left; cursor: pointer;
  border: 1px solid #e2d7c5; background: #fffdf8; color: inherit;
  transition: transform .2s, border-color .2s, box-shadow .2s;
}
.trait-card:hover { transform: translateY(-3px); border-color: #b98a76; }
.trait-card.on { border-color: var(--color-accent); background: #fbf3ea; box-shadow: 0 3px 0 rgba(140,75,62,.12); }
.trait-no { position: absolute; right: 10px; top: 8px; font-size: 11px; color: var(--color-muted); }
.trait-icon { width: 26px; height: 26px; color: #8c4b3e; margin-bottom: 7px; }
.trait-path { stroke-dasharray: 100; stroke-dashoffset: 100; animation: drawSelf .8s ease-out forwards; }
.trait-card strong { font-family: var(--font-serif); font-size: 14px; margin-bottom: 4px; }
.trait-card span { font-size: 11.5px; color: var(--color-ink-light); line-height: 1.6; }

/* 真迹寻笔 */
.real-link {
  display: flex; align-items: center; gap: 16px; padding: 13px 16px;
  border: 1px solid #e2d7c5; border-radius: 10px; background: #faf6ef;
}
.real-frame { position: relative; flex: none; width: 140px; height: 100px; cursor: pointer; overflow: hidden; border-radius: 6px; border: 1px solid #e2d7c5; }
.real-frame img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .4s; }
.real-frame:hover img { transform: scale(1.06); }
.real-empty { display: grid; place-items: center; width: 100%; height: 100%; font-family: var(--font-serif); color: var(--color-muted); }
.seek-ring {
  position: absolute; left: 22%; top: 24%; width: 46px; height: 46px; border-radius: 50%;
  border: 2px dashed rgba(184,64,44,.85); box-shadow: 0 0 0 3px rgba(255,253,248,.55);
  animation: seekMove 6s ease-in-out infinite; pointer-events: none;
}
@keyframes seekMove {
  0%, 100% { transform: translate(0, 0) scale(.92); }
  25% { transform: translate(38px, 14px) scale(1.15); }
  55% { transform: translate(16px, 34px) scale(.85); }
  80% { transform: translate(52px, 26px) scale(1.05); }
}
.seek-tag {
  position: absolute; right: 5px; top: 5px; font-size: 10px; color: #fff;
  background: rgba(140,75,62,.85); padding: 2px 6px; border-radius: 3px; pointer-events: none;
  animation: tagBlink 2.4s ease-in-out infinite;
}
@keyframes tagBlink { 0%,100% { opacity: 1; } 50% { opacity: .55; } }
.real-text h3 { font-family: var(--font-serif); font-size: 15px; color: var(--color-accent); margin: 0 0 6px; }
.real-text p { margin: 0 0 8px; font-size: 12.5px; color: var(--color-ink-light); line-height: 1.6; }
.real-text button {
  font-size: 12px; padding: 5px 12px; border-radius: 999px; cursor: pointer;
  color: #fff; background: var(--color-accent); border: 1px solid var(--color-accent);
}
.real-text button:hover { opacity: .88; }

/* 折叠的完整解读 */
.deep-read {
  margin-top: 20px; border: 1px solid var(--color-line); border-radius: 10px;
  background: var(--color-card); padding: 12px 18px;
}
.deep-read summary { cursor: pointer; font-size: 13px; color: var(--color-accent); }
.deep-inner { padding-top: 14px; display: flex; flex-direction: column; gap: 16px; }
.deep-block h4 {
  font-family: var(--font-serif); font-size: 14px; color: var(--color-accent);
  margin: 0 0 6px; padding-left: 8px; border-left: 2px solid var(--color-accent);
}
.deep-block p { margin: 0 0 6px; font-size: 13px; line-height: 1.8; color: var(--color-ink-light); }
.sketch-mini { max-width: 220px; margin: 0 auto; }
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
  .story-card { grid-template-columns: 1fr; }
  .real-link { flex-direction: column; align-items: flex-start; }
}
@media (prefers-reduced-motion: reduce) {
  .cloud, .bird, .ink-dust, .mt-1, .mt-2, .seek-ring, .ripple, .ink-drop, .sway-boat { animation: none !important; }
}
</style>

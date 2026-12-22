<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import LoadingMask from '@/components/LoadingMask.vue'
import EmptyTip from '@/components/EmptyTip.vue'
import BrushShowcase from '@/components/BrushShowcase.vue'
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
const activeGroup = ref('all')
const groupedItems = computed(() => {
  const map = new Map()
  items.value.forEach((it) => {
    const g = groupOf(it)
    if (!map.has(g)) map.set(g, [])
    map.get(g).push(it)
  })
  return GROUP_TABS.map((t) => ({ ...t, items: map.get(t.id) || [] })).filter((g) => g.items.length)
})
const shownGroups = computed(() =>
  activeGroup.value === 'all' ? groupedItems.value : groupedItems.value.filter((g) => g.id === activeGroup.value)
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
  if (focusLid && list.some((i) => String(i.lid) === String(focusLid))) {
    activeLid.value = focusLid
    activeGroup.value = 'all'
  } else if (!list.some((i) => String(i.lid) === String(activeLid.value))) {
    activeLid.value = list[0].lid
  }
  loadDetail(activeLid.value)
}
watch(items, (list) => {
  if (!list.length) { activeLid.value = ''; detail.value = null; return }
  applyFocus(list)
}, { immediate: true })

function replayWithStory() {
  document.querySelector('.demo-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  showcase.value?.restart()
}
const showcase = ref(null)
function goLevels() { router.push({ name: 'LevelList' }) }
loadList()
</script>

<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h1 class="page-title">笔墨图式交互赏析</h1>
        <p class="page-subtitle">看一遍怎么画，记住一个特点，再去名画里找它</p>
      </div>
      <button type="button" class="to-levels" @click="goLevels">用图式闯关 →</button>
    </div>

    <!-- 类别筛选，不再是一长列 -->
    <div class="cat-bar" role="tablist" aria-label="图式类别">
      <button type="button" class="cat" :class="{ on: activeGroup === 'all' }" @click="activeGroup = 'all'">
        全部 <span>{{ items.length }}</span>
      </button>
      <button v-for="g in groupedItems" :key="g.id" type="button" class="cat"
        :class="{ on: activeGroup === g.id }" @click="selectGroup(g.id)">
        {{ g.label }} <span>{{ g.items.length }}</span>
      </button>
    </div>

    <div class="stage">
      <LoadingMask :visible="listLoading" />
      <EmptyTip v-if="listError" type="error" :message="listError" retryable @retry="loadList" />
      <EmptyTip v-else-if="listEmpty" message="暂无图式条目" />

      <div v-else class="layout">
        <aside class="selector" aria-label="图式条目">
          <div v-for="g in shownGroups" :key="g.id" class="sel-group">
            <div class="sel-group-title">{{ g.label }} <em>{{ g.desc }}</em></div>
            <button v-for="item in g.items" :key="item.lid" type="button" class="item"
              :class="{ active: String(item.lid) === String(activeLid) }" @click="select(item.lid)">
              <span class="num">{{ item.lid }}</span>
              <span class="name">{{ titleOf(item) }}</span>
            </button>
          </div>
        </aside>

        <section class="detail">
          <div v-if="detailLoading" class="hint" role="status">正在切换图式…</div>
          <EmptyTip v-if="detailError" type="error" :message="detailError" retryable @retry="loadDetail(activeLid)" />
          <EmptyTip v-else-if="!detail && !detailLoading" message="暂无相关内容" />

          <transition v-else-if="detail" name="fade-slide" mode="out-in">
            <div :key="activeLid" class="content">
              <!-- ① 一眼记住：名称 + 大白话比喻 -->
              <header class="hero-card">
                <div class="hero-title-row">
                  <span class="group-pill">{{ profile.groupLabel }}</span>
                  <h2>{{ titleOf(detail) }}</h2>
                </div>
                <p class="analogy">「{{ profile.analogy }}」</p>
                <p class="action">{{ profile.action }}</p>
                <span class="origin">名字由来 · {{ originNote }}</span>
              </header>

              <!-- ② 故事性：这个画法是怎么来的 -->
              <section class="story-card">
                <div class="story-art" aria-hidden="true">
                  <svg viewBox="0 0 120 96" class="story-svg">
                    <rect x="2" y="2" width="116" height="92" rx="6" fill="#f6f0e4" stroke="#e2d7c5" />
                    <g v-if="profile.id === 'longline'" stroke="#3b4046" fill="none" stroke-linecap="round">
                      <path d="M8 66 Q34 30 60 56 Q84 34 112 62" stroke-width="1.6" opacity=".5" />
                      <path d="M26 48 Q22 66 20 80 M38 44 Q34 64 32 80 M52 50 Q48 68 46 80 M68 46 Q64 66 62 80 M84 52 Q80 68 78 80" stroke-width="1.3" opacity=".7" />
                      <circle cx="94" cy="24" r="7" fill="#8c4b3e" stroke="none" opacity=".8" />
                    </g>
                    <g v-else-if="profile.id === 'chop'" stroke="#30343a" stroke-linecap="round">
                      <path d="M10 78 L36 28 L58 52 L82 22 L110 76" fill="rgba(60,66,72,.16)" stroke-width="1.6" />
                      <path d="M38 34 L52 46 M84 28 L98 44" stroke-width="5" opacity=".65" />
                    </g>
                    <g v-else-if="profile.id === 'dot'" fill="#30343a">
                      <circle cx="30" cy="50" r="4" /><circle cx="40" cy="44" r="3" /><circle cx="46" cy="54" r="5" />
                      <circle cx="56" cy="48" r="2.6" /><circle cx="74" cy="40" r="4.5" /><circle cx="84" cy="48" r="3" />
                      <path d="M8 72 Q36 58 60 70 T112 68" fill="none" stroke="#6b7076" stroke-width="1.4" opacity=".5" />
                    </g>
                    <g v-else-if="profile.id === 'blank'" stroke="#3b4046" fill="none">
                      <path d="M10 70 Q28 34 46 64" stroke-width="1.6" />
                      <path d="M0 78 H120" stroke-width="1" opacity=".4" />
                      <path d="M72 74 Q84 80 96 74 Z" fill="#3b4046" stroke="none" />
                      <circle cx="84" cy="69" r="3.5" fill="#3b4046" stroke="none" />
                      <path d="M87 68 L92 60" stroke-width="1.2" />
                    </g>
                    <g v-else-if="profile.id === 'ink'" fill="none" stroke="#333840">
                      <ellipse cx="60" cy="58" rx="32" ry="16" fill="rgba(50,56,62,.2)" />
                      <ellipse cx="60" cy="58" rx="46" ry="24" stroke-width="1" opacity=".3" />
                      <circle cx="60" cy="24" r="5" fill="#333840" stroke="none" />
                    </g>
                    <g v-else-if="profile.id === 'color'">
                      <circle cx="34" cy="66" r="12" fill="rgba(176,108,72,.45)" />
                      <circle cx="62" cy="66" r="12" fill="rgba(72,118,128,.45)" />
                      <circle cx="90" cy="66" r="12" fill="rgba(108,132,96,.45)" />
                      <path d="M14 46 Q42 22 68 42 T108 40" fill="none" stroke="#30343a" stroke-width="1.4" opacity=".6" />
                    </g>
                    <g v-else-if="profile.id === 'line'" fill="none" stroke="#30343a" stroke-linecap="round">
                      <path d="M12 72 C30 20 46 80 68 34 C82 8 96 56 110 30" stroke-width="2.4" />
                      <path d="M16 26 L28 22 M84 74 L98 68" stroke-width="1" opacity=".4" />
                    </g>
                    <g v-else-if="profile.id === 'swirl'" fill="none" stroke="#30343a" stroke-linecap="round">
                      <path d="M22 68 C26 34 66 26 76 48 C84 66 56 76 48 58 C44 48 60 42 62 52" stroke-width="1.8" />
                      <path d="M78 28 Q92 20 104 30" stroke-width="1.2" opacity=".5" />
                    </g>
                    <g v-else>
                      <rect x="30" y="18" width="60" height="60" rx="3" fill="#fbf8f1" stroke="#b8a890" />
                      <path d="M40 62 Q56 40 78 60" fill="none" stroke="#30343a" stroke-width="1.4" opacity=".7" />
                      <rect x="78" y="22" width="12" height="12" fill="#b8402c" />
                    </g>
                  </svg>
                </div>
                <div class="story-body">
                  <h3>这个画法是怎么来的？</h3>
                  <p>{{ profile.story }}</p>
                  <button type="button" class="replay-story" @click="replayWithStory">▶ 带着故事再看一遍</button>
                </div>
              </section>

              <!-- ③ 动态演示台 + 实时参数 -->
              <section class="demo-section">
                <BrushShowcase ref="showcase" :profile="profile" :name="titleOf(detail)"
                  :density="effDensity" :dots="effDots" :whitespace="effWhitespace"
                  :focus="focus" @try-stroke="triedCount = $event" />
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
              </section>

              <!-- ④ 三个一眼能懂的特点，点击切换演示重点 -->
              <section class="traits">
                <div class="traits-head">一眼记住这三点 <small>点一下，演示会着重给你看</small></div>
                <div class="trait-grid">
                  <button v-for="(tr, i) in profile.traits" :key="tr.title" type="button"
                    class="trait-card" :class="{ on: focus === i }" @click="focus = i">
                    <span class="trait-no">0{{ i + 1 }}</span>
                    <svg class="trait-icon" viewBox="0 0 32 32" fill="none" stroke="currentColor"
                      stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                      <path :d="TRAIT_ICONS[tr.icon] || TRAIT_ICONS.wave" />
                    </svg>
                    <strong>{{ tr.title }}</strong>
                    <span>{{ tr.note }}</span>
                  </button>
                </div>
              </section>

              <!-- ⑤ 去真迹里找一找 -->
              <section v-if="relatePainting || relatePainting === null && detail.relate_pid" class="real-link">
                <img v-if="relatePainting?.img_url" :src="relatePainting.img_url" :alt="relatePainting.name" />
                <div class="real-text">
                  <h3>去真迹里找找它</h3>
                  <p v-if="relatePainting">在《{{ relatePainting.name }}》里，试着找出这种「{{ profile.traits[0].title }}」的笔法。</p>
                  <p v-else>对照这幅名作，看看这种笔法落在了哪里。</p>
                  <button v-if="detail.relate_pid" type="button" @click="activePid = detail.relate_pid">打开这幅作品 →</button>
                </div>
              </section>

              <!-- ⑥ 原文字与数据收进折叠，想深入时仍有 -->
              <details class="deep-read">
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
            </div>
          </transition>
        </section>
      </div>
    </div>

    <PaintingInfo :visible="!!activePid" :pid="activePid" @close="activePid = ''" />
  </div>
</template>

<style scoped>
.page-head {
  display: flex; align-items: center; justify-content: space-between;
  gap: 16px; margin-bottom: 16px;
}
.page-title { font-family: var(--font-serif); font-size: 28px; margin: 0 0 4px; }
.page-subtitle { color: var(--color-muted); font-size: 13px; margin: 0; }
.to-levels {
  flex: 0 0 auto; border: 1px solid var(--color-accent); background: var(--color-accent);
  color: #fff; border-radius: 999px; padding: 9px 18px; font-size: 14px; cursor: pointer;
  transition: opacity .2s;
}
.to-levels:hover { opacity: .85; }

/* 类别条 */
.cat-bar {
  display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 18px;
  padding-bottom: 14px; border-bottom: 1px solid var(--color-line);
}
.cat {
  font-size: 13px; padding: 6px 13px; border-radius: 999px;
  border: 1px solid var(--color-line); background: var(--color-card);
  color: var(--color-ink-light); cursor: pointer; transition: all .2s;
}
.cat span { font-size: 11px; color: var(--color-muted); margin-left: 4px; }
.cat:hover { border-color: var(--color-accent); color: var(--color-accent); }
.cat.on { background: var(--color-accent); border-color: var(--color-accent); color: #fff; }
.cat.on span { color: rgba(255,255,255,.8); }

.stage { position: relative; min-height: 320px; }
.layout { display: grid; grid-template-columns: 210px minmax(0, 1fr); gap: 24px; align-items: start; }
.selector {
  border-right: 1px solid var(--color-line); padding-right: 14px;
  max-height: 78vh; overflow-y: auto; position: sticky; top: 16px;
}
.sel-group { margin-bottom: 14px; }
.sel-group-title {
  font-family: var(--font-serif); font-size: 13px; font-weight: 600;
  color: var(--color-accent); padding: 4px 8px;
}
.sel-group-title em { font-family: inherit; font-style: normal; font-size: 11px; color: var(--color-muted); font-weight: 400; margin-left: 4px; }
.item {
  display: flex; align-items: center; gap: 8px; width: 100%;
  padding: 7px 10px; border: 1px solid transparent; border-radius: 6px;
  background: transparent; color: var(--color-ink-light); text-align: left; font-size: 13px; cursor: pointer;
}
.item:hover { background: #efe9dd; }
.item.active { border-color: var(--color-accent); background: var(--color-card); color: var(--color-accent); font-weight: 600; }
.num { font-size: 10px; color: var(--color-muted); min-width: 20px; }
.name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.detail { position: relative; min-height: 320px; }
.hint { position: absolute; top: 0; right: 0; z-index: 3; font-size: 12px; color: var(--color-muted); }
.content { display: flex; flex-direction: column; gap: 18px; max-width: 860px; }

/* 一眼记住 */
.hero-card {
  padding: 20px 24px; border-radius: 10px;
  border: 1px solid #e2d7c5; border-left: 4px solid var(--color-accent);
  background: linear-gradient(120deg, #fffdf8, #f7f1e6);
}
.hero-title-row { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.hero-title-row h2 { font-family: var(--font-serif); font-size: 26px; margin: 0; }
.group-pill {
  font-size: 11px; color: #8c4b3e; background: rgba(140,75,62,.1);
  border: 1px solid rgba(140,75,62,.28); border-radius: 4px; padding: 3px 9px;
}
.analogy {
  font-family: var(--font-serif); font-size: 19px; font-weight: 600;
  color: #5a3b32; margin: 12px 0 6px; line-height: 1.6;
}
.action { margin: 0 0 10px; color: var(--color-ink-light); font-size: 14px; }
.origin { font-size: 12px; color: var(--color-muted); }

/* 故事卡 */
.story-card {
  display: grid; grid-template-columns: 130px minmax(0, 1fr); gap: 18px; align-items: center;
  padding: 16px 20px; border: 1px solid #e2d7c5; border-radius: 10px; background: #fffdf8;
}
.story-art { display: flex; justify-content: center; }
.story-svg { width: 120px; height: 96px; }
.story-body h3 { font-family: var(--font-serif); font-size: 15px; color: var(--color-accent); margin: 0 0 7px; }
.story-body p { margin: 0 0 10px; font-size: 13.5px; line-height: 1.85; color: var(--color-ink-light); }
.replay-story {
  font-size: 12px; padding: 5px 12px; border-radius: 999px; cursor: pointer;
  color: var(--color-accent); background: #f7efe7; border: 1px solid rgba(140,75,62,.3);
  transition: background .2s;
}
.replay-story:hover { background: #ecdfd2; }

/* 演示 + 滑块 */
.demo-section { display: flex; flex-direction: column; gap: 12px; }
.sliders {
  padding: 14px 18px; border: 1px solid var(--color-line);
  border-radius: 10px; background: var(--color-card);
}
.slider-row { margin-bottom: 10px; }
.slider-row:last-of-type { margin-bottom: 4px; }
.slider-row label { display: flex; justify-content: space-between; font-size: 12px; color: var(--color-ink-light); margin-bottom: 4px; }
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
.trait-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.trait-card {
  position: relative; display: flex; flex-direction: column; align-items: flex-start;
  padding: 14px 16px; border-radius: 9px; text-align: left; cursor: pointer;
  border: 1px solid #e2d7c5; background: #fffdf8; color: inherit;
  transition: transform .2s, border-color .2s, box-shadow .2s;
}
.trait-card:hover { transform: translateY(-3px); border-color: #b98a76; }
.trait-card.on {
  border-color: var(--color-accent); background: #fbf3ea;
  box-shadow: 0 3px 0 rgba(140,75,62,.12);
}
.trait-no { position: absolute; right: 12px; top: 10px; font-size: 11px; color: var(--color-muted); }
.trait-icon { width: 28px; height: 28px; color: #8c4b3e; margin-bottom: 8px; }
.trait-card strong { font-family: var(--font-serif); font-size: 15px; margin-bottom: 4px; }
.trait-card span { font-size: 12px; color: var(--color-ink-light); line-height: 1.6; }

/* 真迹对照 */
.real-link {
  display: flex; align-items: center; gap: 18px; padding: 14px 18px;
  border: 1px solid #e2d7c5; border-radius: 10px; background: #faf6ef;
}
.real-link img { width: 128px; height: 92px; object-fit: cover; border-radius: 6px; border: 1px solid #e2d7c5; }
.real-text h3 { font-family: var(--font-serif); font-size: 15px; color: var(--color-accent); margin: 0 0 6px; }
.real-text p { margin: 0 0 8px; font-size: 13px; color: var(--color-ink-light); line-height: 1.6; }
.real-text button {
  font-size: 12px; padding: 5px 12px; border-radius: 999px; cursor: pointer;
  color: #fff; background: var(--color-accent); border: 1px solid var(--color-accent);
}
.real-text button:hover { opacity: .88; }

/* 折叠的完整解读 */
.deep-read {
  border: 1px solid var(--color-line); border-radius: 10px; background: var(--color-card);
  padding: 12px 18px;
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

.fade-slide-enter-active, .fade-slide-leave-active { transition: opacity .22s ease, transform .22s ease; }
.fade-slide-enter-from, .fade-slide-leave-to { opacity: 0; transform: translateY(8px); }

@media (max-width: 900px) {
  .layout { grid-template-columns: 1fr; gap: 16px; }
  .selector {
    position: static; max-height: none; border-right: none;
    border-bottom: 1px solid var(--color-line); padding: 0 0 10px;
    display: flex; gap: 16px; overflow-x: auto;
  }
  .sel-group { margin-bottom: 0; flex: none; }
  .item { width: auto; flex: none; }
  .story-card { grid-template-columns: 1fr; }
  .trait-grid { grid-template-columns: 1fr; }
}
@media (max-width: 600px) {
  .page { padding: 20px 14px 40px; }
  .page-title { font-size: 22px; }
  .page-head { flex-direction: column; align-items: flex-start; }
  .hero-title-row h2 { font-size: 22px; }
  .analogy { font-size: 16px; }
  .real-link { flex-direction: column; align-items: flex-start; }
}
</style>

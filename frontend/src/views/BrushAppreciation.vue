<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import LoadingMask from '@/components/LoadingMask.vue'
import EmptyTip from '@/components/EmptyTip.vue'
import BrushSketch from '@/components/BrushSketch.vue'
import BrushMetrics from '@/components/BrushMetrics.vue'
import PaintingInfo from '@/components/PaintingInfo.vue'
import { getBrushList, getBrush } from '@/api/business'
import { withCache } from '@/utils/cache'
import { useRequestState } from '@/composables/useRequestState'
import { knowledgeFor } from '@/data/brushKnowledge'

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

const activeLid = ref('')
/** 详情：切换期间保留旧内容，新内容就绪后再替换，避免闪烁 */
const detail = ref(null)
const detailLoading = ref(false)
const detailError = ref('')
const activePid = ref('')

// 交互增强：参数可调（滑块）+ 示意图全屏
const densityAdj = ref(null)
const dotsAdj = ref(null)
const whitespaceAdj = ref(null)
const sketchFullscreen = ref(false)

let detailSerial = 0

/** 生效参数：滑块调整值优先，否则取后端详情值 */
const effDensity = computed(() => densityAdj.value ?? detail.value?.line_density ?? detail.value?.density ?? 50)
const effDots = computed(() => dotsAdj.value ?? detail.value?.dot_density ?? detail.value?.dots ?? 30)
const effWhitespace = computed(() => whitespaceAdj.value ?? detail.value?.whitespace_ratio ?? detail.value?.whitespace ?? 40)

/** 延伸知识：按当前图式名称匹配 */
const knowledge = computed(() => knowledgeFor(titleOf(detail.value || {})))

const hasAdjustment = computed(() =>
  densityAdj.value !== null || dotsAdj.value !== null || whitespaceAdj.value !== null
)

function resetAdjustment() {
  densityAdj.value = null
  dotsAdj.value = null
  whitespaceAdj.value = null
}

const paragraphs = (text) => String(text || '').split(/\n+/).map((s) => s.trim()).filter(Boolean)

function titleOf(item) {
  return item?.name || item?.title || item?.lid || '未命名图式'
}

/** 按图式名称推断笔触类型，供示意图匹配不同形态 */
function kindOf(item) {
  const n = titleOf(item)
  if (/留白|空白|计白/.test(n)) return 'blank'
  if (/点|苔|米点/.test(n)) return 'dot'
  if (/皴|擦|染/.test(n)) return 'cun'
  return 'auto'
}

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
  sketchFullscreen.value = false
  resetAdjustment()
  loadDetail(lid)
}

const route = useRoute()
const router = useRouter()

/** 从拼豆闯关页跳回时，?focus=lid 自动定位到对应图式 */
function applyFocus(list) {
  const focus = route.query.focus
  if (focus && list.some((i) => String(i.lid) === String(focus))) {
    activeLid.value = focus
  } else if (!list.some((i) => String(i.lid) === String(activeLid.value))) {
    activeLid.value = list[0].lid
  }
  loadDetail(activeLid.value)
}

watch(
  items,
  (list) => {
    if (!list.length) {
      activeLid.value = ''
      detail.value = null
      return
    }
    applyFocus(list)
  },
  { immediate: true }
)

/** 去拼豆闯关：从当前图式进入关卡列表 */
function goLevels() {
  router.push({ name: 'LevelList' })
}

loadList()
</script>

<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h1 class="page-title">笔墨图式交互赏析</h1>
        <p class="page-subtitle">选择图式条目，查看形式分析与意境解读</p>
      </div>
      <button type="button" class="to-levels" @click="goLevels">
        用图式闯关 →
      </button>
    </div>

    <div class="stage">
      <LoadingMask :visible="listLoading" />

      <EmptyTip v-if="listError" type="error" :message="listError" retryable @retry="loadList" />
      <EmptyTip v-else-if="listEmpty" message="暂无图式条目" />

      <div v-else class="layout">
        <!-- 桌面端左侧条目选择区 / 手机端顶部横向滑动标签 -->
        <aside class="selector" aria-label="图式条目">
          <button
            v-for="item in items"
            :key="item.lid"
            type="button"
            class="item"
            :class="{ active: String(item.lid) === String(activeLid) }"
            @click="select(item.lid)"
          >
            <span class="num">{{ item.lid }}</span>
            <span class="name">{{ titleOf(item) }}</span>
          </button>
        </aside>

        <section class="detail">
          <div v-if="detailLoading" class="hint" role="status">正在切换图式…</div>
          <EmptyTip v-if="detailError" type="error" :message="detailError" retryable @retry="loadDetail(activeLid)" />
          <EmptyTip v-else-if="!detail && !detailLoading" message="暂无相关内容" />

          <transition v-else-if="detail" name="fade-slide" mode="out-in">
            <div :key="activeLid" class="content">
              <div class="visual">
                <div class="sketch-frame">
                  <BrushSketch
                    :seed="activeLid"
                    :kind="kindOf(detail)"
                    :density="effDensity"
                    :dots="effDots"
                    :whitespace="effWhitespace"
                  />
                  <button type="button" class="fullscreen-btn" title="全屏查看示意图" @click="sketchFullscreen = true">⤢ 全屏</button>
                </div>
                <p class="sketch-caption">示意图：线条疏密 · 点簇分布 · 留白比例</p>

                <!-- 交互增强：参数调节 -->
                <div class="sliders">
                  <div class="slider-row">
                    <label for="s-density">线条疏密 <b>{{ effDensity }}%</b></label>
                    <input id="s-density" v-model.number="densityAdj" type="range" min="0" max="100" />
                  </div>
                  <div class="slider-row">
                    <label for="s-dots">点簇密度 <b>{{ effDots }}%</b></label>
                    <input id="s-dots" v-model.number="dotsAdj" type="range" min="0" max="100" />
                  </div>
                  <div class="slider-row">
                    <label for="s-blank">留白比例 <b>{{ effWhitespace }}%</b></label>
                    <input id="s-blank" v-model.number="whitespaceAdj" type="range" min="0" max="100" />
                  </div>
                  <button v-if="hasAdjustment" type="button" class="reset-btn" @click="resetAdjustment">↺ 恢复原始参数</button>
                </div>
              </div>

              <div class="text">
                <h2>{{ titleOf(detail) }}</h2>

                <div class="block">
                  <h3>简介</h3>
                  <p v-for="(para, i) in paragraphs(detail.intro || detail.summary)" :key="'i' + i">{{ para }}</p>
                  <p v-if="!paragraphs(detail.intro || detail.summary).length" class="muted">暂无简介</p>
                </div>

                <div class="block">
                  <h3>形式分析</h3>
                  <p v-for="(para, i) in paragraphs(detail.form_analyse || detail.form_analysis || detail.analysis)" :key="'f' + i">{{ para }}</p>
                  <p v-if="!paragraphs(detail.form_analyse || detail.form_analysis || detail.analysis).length" class="muted">暂无形式分析</p>
                </div>

                <div class="block">
                  <h3>意境解读</h3>
                  <p v-for="(para, i) in paragraphs(detail.art_conception || detail.mood || detail.meaning)" :key="'m' + i">{{ para }}</p>
                  <p v-if="!paragraphs(detail.art_conception || detail.mood || detail.meaning).length" class="muted">暂无意境解读</p>
                </div>

                <button
                  v-if="detail.relate_pid"
                  type="button"
                  class="relate"
                  @click="activePid = detail.relate_pid"
                >
                  查看关联作品
                </button>
              </div>

              <div class="metrics-slot">
                <BrushMetrics :density="effDensity" :dots="effDots" :whitespace="effWhitespace" />
              </div>

              <!-- 内容充实：延伸知识（代表画家 / 典型作品 / 历史渊源 / 赏析要点） -->
              <div class="knowledge-slot">
                <section class="knowledge">
                  <header class="knowledge-head">
                    <h3>延伸知识 · {{ knowledge.type }}</h3>
                    <span v-if="knowledge.matched" class="badge">专项</span>
                    <span v-else class="badge muted-badge">通识</span>
                  </header>
                  <div class="knowledge-grid">
                    <div class="k-block">
                      <h4>代表画家</h4>
                      <p>{{ knowledge.masters }}</p>
                    </div>
                    <div class="k-block">
                      <h4>典型作品</h4>
                      <p>{{ knowledge.works }}</p>
                    </div>
                  </div>
                  <div class="k-block">
                    <h4>历史渊源</h4>
                    <p>{{ knowledge.origin }}</p>
                  </div>
                  <div class="k-block">
                    <h4>赏析要点</h4>
                    <ul>
                      <li v-for="(pt, i) in knowledge.points" :key="i">{{ pt }}</li>
                    </ul>
                  </div>
                </section>
              </div>
            </div>
          </transition>
        </section>
      </div>
    </div>

    <!-- 示意图全屏查看 -->
    <transition name="fade">
      <div v-if="sketchFullscreen" class="fs-overlay" @click.self="sketchFullscreen = false">
        <div class="fs-panel" role="dialog" aria-modal="true" aria-label="示意图全屏查看">
          <button type="button" class="fs-close" @click="sketchFullscreen = false">✕ 关闭</button>
          <div class="fs-sketch">
            <BrushSketch
              :seed="activeLid"
              :kind="kindOf(detail || {})"
              :density="effDensity"
              :dots="effDots"
              :whitespace="effWhitespace"
            />
          </div>
          <p class="fs-caption">{{ titleOf(detail || {}) }} · 笔墨示意（可对照左侧滑块调节）</p>
        </div>
      </div>
    </transition>

    <PaintingInfo :visible="!!activePid" :pid="activePid" @close="activePid = ''" />
  </div>
</template>

<style scoped>
.stage {
  position: relative;
  min-height: 320px;
}

.layout {
  display: grid;
  grid-template-columns: 200px minmax(0, 1fr);
  gap: 24px;
  align-items: start;
}

.selector {
  display: flex;
  flex-direction: column;
  gap: 8px;
  border-right: 1px solid var(--color-line);
  padding-right: 16px;
}

.item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-ink-light);
  text-align: left;
  font-size: 14px;
}

.item:hover {
  background: #efe9dd;
}

.item.active {
  border-color: var(--color-accent);
  background: var(--color-card);
  color: var(--color-accent);
  font-weight: 600;
}

.num {
  font-size: 11px;
  color: var(--color-muted);
  min-width: 22px;
}

.name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.detail {
  position: relative;
  min-height: 320px;
}

.hint {
  position: absolute;
  top: 0;
  right: 0;
  z-index: 3;
  font-size: 12px;
  color: var(--color-muted);
}

.content {
  display: grid;
  grid-template-columns: minmax(0, 4fr) minmax(0, 6fr);
  gap: 30px;
}

.metrics-slot {
  grid-column: 1 / -1;
  margin-top: 4px;
}

.visual {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.sketch-caption {
  margin: 0;
  text-align: center;
  font-size: 11px;
  color: var(--color-muted);
}

.text h2 {
  font-family: var(--font-serif);
  font-size: 24px;
  margin: 0 0 20px;
}

.block {
  margin-bottom: 18px;
}

.block h3 {
  font-family: var(--font-serif);
  font-size: 15px;
  color: var(--color-accent);
  margin: 0 0 8px;
  padding-left: 10px;
  border-left: 2px solid var(--color-accent);
}

.block p {
  margin: 0 0 8px;
  font-size: 14px;
  line-height: 1.9;
  color: var(--color-ink-light);
  white-space: pre-line;
}

.muted {
  color: var(--color-muted);
}

.relate {
  margin-top: 6px;
  padding: 8px 18px;
  border: 1px solid var(--color-accent);
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-accent);
  font-size: 13px;
}

.relate:hover {
  background: var(--color-accent);
  color: #fff;
}

/* 示意图全屏按钮 */
.sketch-frame {
  position: relative;
}
.fullscreen-btn {
  position: absolute;
  top: 16px;
  right: 16px;
  z-index: 2;
  padding: 4px 10px;
  font-size: 12px;
  color: var(--color-ink-light);
  background: rgba(255, 253, 249, 0.9);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  cursor: pointer;
}
.fullscreen-btn:hover {
  color: var(--color-accent);
  border-color: var(--color-accent);
}

/* 参数滑块 */
.sliders {
  margin-top: 10px;
  padding: 14px 16px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-card);
}
.slider-row {
  margin-bottom: 10px;
}
.slider-row:last-of-type {
  margin-bottom: 6px;
}
.slider-row label {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: var(--color-ink-light);
  margin-bottom: 4px;
}
.slider-row label b {
  color: var(--color-accent);
  font-variant-numeric: tabular-nums;
}
.slider-row input[type='range'] {
  width: 100%;
  accent-color: var(--color-accent);
  cursor: pointer;
}
.reset-btn {
  margin-top: 4px;
  padding: 5px 12px;
  font-size: 12px;
  color: var(--color-muted);
  background: transparent;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  cursor: pointer;
}
.reset-btn:hover {
  color: var(--color-accent);
  border-color: var(--color-accent);
}

/* 延伸知识 */
.knowledge-slot {
  grid-column: 1 / -1;
}
.knowledge {
  border: 1px solid var(--color-line);
  border-left: 3px solid var(--color-accent);
  border-radius: var(--radius-md);
  background: var(--color-paper);
  padding: 18px 22px;
}
.knowledge-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
}
.knowledge-head h3 {
  font-family: var(--font-serif);
  font-size: 16px;
  color: var(--color-accent);
  margin: 0;
}
.badge {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--color-accent);
  color: #fff;
}
.muted-badge {
  background: var(--color-line);
  color: var(--color-muted);
}
.knowledge-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px 24px;
  margin-bottom: 14px;
}
.k-block {
  margin-bottom: 10px;
}
.k-block h4 {
  font-size: 13px;
  color: var(--color-accent);
  margin: 0 0 4px;
}
.k-block p {
  margin: 0;
  font-size: 13px;
  line-height: 1.8;
  color: var(--color-ink-light);
}
.k-block ul {
  margin: 0;
  padding-left: 18px;
}
.k-block li {
  font-size: 13px;
  line-height: 1.9;
  color: var(--color-ink-light);
}

/* 全屏遮罩 */
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.25s ease;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}
.fs-overlay {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgba(20, 22, 26, 0.78);
}
.fs-panel {
  position: relative;
  max-width: 720px;
  width: 100%;
  max-height: 92vh;
  overflow: auto;
  background: var(--color-card);
  border-radius: var(--radius-lg);
  padding: 24px;
}
.fs-close {
  position: absolute;
  top: 14px;
  right: 14px;
  z-index: 2;
  padding: 6px 14px;
  font-size: 13px;
  color: var(--color-ink-light);
  background: var(--color-card);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  cursor: pointer;
}
.fs-close:hover {
  color: var(--color-accent);
  border-color: var(--color-accent);
}
.fs-sketch {
  max-width: 440px;
  margin: 0 auto;
}
.fs-caption {
  text-align: center;
  font-size: 13px;
  color: var(--color-muted);
  margin: 16px 0 0;
}

@media (max-width: 900px) {
  .layout {
    grid-template-columns: 1fr;
    gap: 16px;
  }

  .selector {
    flex-direction: row;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    border-right: none;
    border-bottom: 1px solid var(--color-line);
    padding: 0 0 12px;
    scrollbar-width: thin;
  }

  .item {
    flex: none;
  }

  .content {
    grid-template-columns: 1fr;
    gap: 20px;
  }

  .visual {
    max-width: 360px;
    margin: 0 auto;
    width: 100%;
  }

  .knowledge-grid {
    grid-template-columns: 1fr;
    gap: 10px;
  }
}

.page-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}
.to-levels {
  flex: 0 0 auto;
  border: 1px solid var(--color-accent);
  background: var(--color-accent);
  color: #fff;
  border-radius: 999px;
  padding: 9px 18px;
  font-size: 14px;
  cursor: pointer;
  transition: opacity .2s;
}
.to-levels:hover { opacity: .85; }

@media (max-width: 600px) {
  .page {
    padding: 22px 14px 40px;
  }

  .page-title {
    font-size: 24px;
  }

  .text h2 {
    font-size: 20px;
  }

  .page-head {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>

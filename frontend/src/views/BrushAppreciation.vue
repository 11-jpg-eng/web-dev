<script setup>
import { computed, ref, watch } from 'vue'
import LoadingMask from '@/components/LoadingMask.vue'
import EmptyTip from '@/components/EmptyTip.vue'
import BrushSketch from '@/components/BrushSketch.vue'
import PaintingInfo from '@/components/PaintingInfo.vue'
import { getBrushList, getBrush } from '@/api/business'
import { withCache } from '@/utils/cache'
import { useRequestState } from '@/composables/useRequestState'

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

let detailSerial = 0

const paragraphs = (text) => String(text || '').split(/\n+/).map((s) => s.trim()).filter(Boolean)

function titleOf(item) {
  return item?.name || item?.title || item?.lid || '未命名图式'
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
  loadDetail(lid)
}

watch(
  items,
  (list) => {
    if (!list.length) {
      activeLid.value = ''
      detail.value = null
      return
    }
    if (!list.some((i) => String(i.lid) === String(activeLid.value))) {
      activeLid.value = list[0].lid
      loadDetail(list[0].lid)
    }
  },
  { immediate: true }
)

loadList()
</script>

<template>
  <div class="page">
    <h1 class="page-title">笔墨图式交互赏析</h1>
    <p class="page-subtitle">选择图式条目，查看形式分析与意境解读</p>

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
                <BrushSketch
                  :seed="activeLid"
                  :density="detail.line_density ?? detail.density ?? 50"
                  :dots="detail.dot_density ?? detail.dots ?? 30"
                  :whitespace="detail.whitespace_ratio ?? detail.whitespace ?? 40"
                />
                <p class="sketch-caption">示意图：线条疏密 · 点簇分布 · 留白比例</p>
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
            </div>
          </transition>
        </section>
      </div>
    </div>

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
}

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
}
</style>

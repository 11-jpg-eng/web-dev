<script setup>
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import LoadingMask from '@/components/LoadingMask.vue'
import EmptyTip from '@/components/EmptyTip.vue'
import { getPainterList } from '@/api/business'
import { withCache } from '@/utils/cache'
import { useRequestState } from '@/composables/useRequestState'

const router = useRouter()
const { data, showLoading, empty, error, run } = useRequestState(() =>
  withCache('painter:list', () => getPainterList())
)

onMounted(run)

const list = computed(() => {
  const d = data.value
  if (Array.isArray(d)) return d
  if (Array.isArray(d?.list)) return d.list
  if (Array.isArray(d?.items)) return d.items
  return []
})

function keywordsOf(p) {
  const raw = p.keywords || p.tags || []
  return Array.isArray(raw) ? raw.slice(0, 3) : String(raw).split(/[,，、]/).filter(Boolean).slice(0, 3)
}

function open(hid) {
  router.push(`/painters/${hid}`)
}
</script>

<template>
  <div class="page">
    <h1 class="page-title">画家列表</h1>
    <p class="page-subtitle">按朝代与画派浏览文人画家，点击进入详情</p>

    <div class="stage">
      <LoadingMask :visible="showLoading" />
      <EmptyTip v-if="error" type="error" :message="error" retryable @retry="run" />
      <EmptyTip v-else-if="empty" message="暂无画家内容" />
      <div v-else class="grid">
        <article
          v-for="p in list"
          :key="p.hid"
          class="card"
          tabindex="0"
          role="button"
          @click="open(p.hid)"
          @keydown.enter="open(p.hid)"
        >
          <div class="portrait">
            <img v-if="p.img_url" v-lazy="p.img_url" :alt="p.name" />
            <div v-else class="no-portrait" aria-label="暂无画像">
              <span class="no-portrait-glyph">{{ (p.name || '画').charAt(0) }}</span>
              <span class="no-portrait-text">暂无画像</span>
            </div>
          </div>
          <div class="card-body">
            <h2>{{ p.name || '未命名画家' }}</h2>
            <p class="meta">{{ p.dynasty || '朝代未详' }}　{{ p.category || '' }}</p>
            <p class="intro">{{ p.intro || p.summary || '暂无简介' }}</p>
            <div class="tags">
              <span v-for="k in keywordsOf(p)" :key="k" class="tag">{{ k }}</span>
              <span v-if="keywordsOf(p).length >= 3" class="more">…</span>
            </div>
          </div>
        </article>
      </div>
    </div>
  </div>
</template>

<style scoped>
.stage {
  position: relative;
  min-height: 260px;
}

.grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
}

.card {
  background: var(--color-card);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  overflow: hidden;
  box-shadow: var(--shadow-card);
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.card:hover,
.card:focus-visible {
  transform: translateY(-3px);
  box-shadow: 0 8px 20px rgba(31, 35, 40, 0.1);
  outline: none;
}

.portrait {
  background: #eee9df;
}

.portrait img {
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  display: block;
}

.no-portrait {
  width: 100%;
  aspect-ratio: 4 / 3;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  background: linear-gradient(135deg, #efe9dd 0%, #e6ddcc 100%);
  color: var(--color-muted, #8a8175);
}

.no-portrait-glyph {
  font-family: var(--font-serif, serif);
  font-size: 46px;
  line-height: 1;
  color: rgba(120, 108, 90, 0.35);
}

.no-portrait-text {
  font-size: 12px;
  letter-spacing: 2px;
}

.card-body {
  padding: 16px 18px 20px;
}

.card h2 {
  font-family: var(--font-serif);
  font-size: 19px;
  margin: 0 0 2px;
}

.meta {
  color: var(--color-accent);
  font-size: 13px;
  margin: 0 0 10px;
}

.intro {
  color: var(--color-ink-light);
  font-size: 13px;
  line-height: 1.8;
  min-height: 46px;
  margin: 0 0 12px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}

.tag {
  font-size: 11px;
  padding: 2px 8px;
  border: 1px solid var(--color-line);
  border-radius: 999px;
  color: var(--color-ink-light);
}

.more {
  color: var(--color-muted);
}

@media (max-width: 900px) {
  .grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 600px) {
  .page {
    padding: 22px 14px 40px;
  }

  .grid {
    grid-template-columns: 1fr;
  }

  .page-title {
    font-size: 24px;
  }
}
</style>

<script setup>
import { computed, ref, onMounted } from 'vue'
import LoadingMask from '@/components/LoadingMask.vue'
import EmptyTip from '@/components/EmptyTip.vue'
import PaintingInfo from '@/components/PaintingInfo.vue'
import { getPaintingList, getPainterList } from '@/api/business'
import { withCache } from '@/utils/cache'
import { useRequestState } from '@/composables/useRequestState'

const { data, showLoading, empty, error, run } = useRequestState(() =>
  withCache('painting:list', () => getPaintingList())
)

onMounted(run)

const activePid = ref('')
const painters = ref([])

withCache('painter:list', () => getPainterList())
  .then((res) => { painters.value = Array.isArray(res) ? res : res?.list || res?.items || [] })
  .catch(() => { painters.value = [] })

const list = computed(() => {
  const d = data.value
  if (Array.isArray(d)) return d
  if (Array.isArray(d?.list)) return d.list
  if (Array.isArray(d?.items)) return d.items
  return []
})

function authorOf(w) {
  if (w.author) return w.author
  const p = painters.value.find((item) => String(item.hid) === String(w.painter_hid))
  return p?.name || '作者未详'
}
</script>

<template>
  <div class="page">
    <h1 class="page-title">传世作品</h1>
    <p class="page-subtitle">点击作品查看构图、题跋、评析与收藏信息</p>

    <div class="stage">
      <LoadingMask :visible="showLoading" />
      <EmptyTip v-if="error" type="error" :message="error" retryable @retry="run" />
      <EmptyTip v-else-if="empty" message="暂无作品内容" />
      <div v-else class="grid">
        <article v-for="w in list" :key="w.pid" class="card" tabindex="0" role="button" @click="activePid = w.pid" @keydown.enter="activePid = w.pid">
          <div class="frame">
            <img v-lazy="w.img_url" :alt="w.name" />
          </div>
          <div class="card-body">
            <h2>{{ w.name || '未命名作品' }}</h2>
            <p>{{ authorOf(w) }}　{{ w.theme || '' }}</p>
          </div>
        </article>
      </div>
    </div>

    <PaintingInfo :visible="!!activePid" :pid="activePid" @close="activePid = ''" />
  </div>
</template>

<style scoped>
.stage {
  position: relative;
  min-height: 260px;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 22px;
}

.card {
  background: var(--color-card);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  overflow: hidden;
  cursor: pointer;
  box-shadow: var(--shadow-card);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.card:hover,
.card:focus-visible {
  transform: translateY(-3px);
  box-shadow: 0 8px 20px rgba(31, 35, 40, 0.1);
  outline: none;
}

.frame {
  border: 10px solid #f0e9dc;
  background: #eee9df;
}

.frame img {
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
}

.card-body {
  padding: 14px 16px 18px;
}

.card h2 {
  font-family: var(--font-serif);
  font-size: 17px;
  margin: 0 0 4px;
}

.card p {
  font-size: 13px;
  color: var(--color-muted);
  margin: 0;
}

@media (max-width: 600px) {
  .page {
    padding: 22px 14px 40px;
  }

  .grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }

  .frame {
    border-width: 6px;
  }

  .card-body {
    padding: 10px 10px 14px;
  }

  .card h2 {
    font-size: 15px;
  }
}
</style>

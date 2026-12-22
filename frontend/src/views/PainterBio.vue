<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import LoadingMask from '@/components/LoadingMask.vue'
import EmptyTip from '@/components/EmptyTip.vue'
import PaintingInfo from '@/components/PaintingInfo.vue'
import FavoriteButton from '@/components/FavoriteButton.vue'
import { getPainter, getPaintingList } from '@/api/business'
import { withCache } from '@/utils/cache'
import { useRequestState } from '@/composables/useRequestState'

const route = useRoute()
const router = useRouter()
const hid = computed(() => route.params.hid)

const {
  data: painter,
  showLoading,
  empty,
  error,
  run
} = useRequestState(() => withCache(`painter:${hid.value}`, () => getPainter(hid.value)))

const allPaintings = ref([])
const activePid = ref('')

const related = computed(() => {
  const p = painter.value
  if (!p || !allPaintings.value.length) return []
  const keys = [p.hid, p.id, p.painter_hid, p.author_id, p.name, p.author].filter(Boolean).map(String)
  return allPaintings.value.filter((item) => {
    const candidates = [item.hid, item.painter_hid, item.author_id, item.author, item.painter].filter(Boolean).map(String)
    return candidates.some((c) => keys.includes(c))
  })
})

const paragraphs = (text) => String(text || '').split(/\n+/).map((s) => s.trim()).filter(Boolean)

watch(
  hid,
  () => {
    activePid.value = ''
    run()
    withCache('painting:list', () => getPaintingList())
      .then((res) => {
        allPaintings.value = Array.isArray(res) ? res : res?.list || res?.items || []
      })
      .catch(() => {
        allPaintings.value = []
      })
  },
  { immediate: true }
)
</script>

<template>
  <div class="page">
    <router-link to="/painters" class="back">← 返回画家列表</router-link>

    <div class="stage">
      <LoadingMask :visible="showLoading" />
      <EmptyTip v-if="error" type="error" :message="error" retryable @retry="run">
        <router-link to="/painters" class="back-link">返回画家列表</router-link>
      </EmptyTip>
      <EmptyTip v-else-if="empty" message="未找到该画家或数据为空">
        <router-link to="/painters" class="back-link">返回画家列表</router-link>
      </EmptyTip>

      <article v-else-if="painter" class="detail">
        <header class="head">
          <img v-if="painter.img_url" v-lazy="painter.img_url" :alt="painter.name" class="portrait" />
          <div v-else class="portrait no-portrait" aria-label="暂无画像">
            <span class="no-portrait-glyph">{{ (painter.name || '画').charAt(0) }}</span>
            <span class="no-portrait-text">暂无画像</span>
          </div>
          <div>
            <div class="bio-title-row">
              <h1 class="page-title">{{ painter.name || '未命名画家' }}</h1>
              <FavoriteButton type="painter" :item="painter" show-label />
            </div>
            <p class="meta">{{ painter.dynasty || '朝代未详' }}　{{ painter.category || '' }}</p>
            <p v-if="painter.intro || painter.summary" class="lead">{{ painter.intro || painter.summary }}</p>
          </div>
        </header>

        <section class="block">
          <h2>生平与绘画思想</h2>
          <p v-for="(para, i) in paragraphs(painter.biography || painter.bio || painter.thought || painter.introduction)" :key="i">{{ para }}</p>
          <p v-if="!paragraphs(painter.biography || painter.bio || painter.thought || painter.introduction).length" class="muted">暂无相关内容</p>
        </section>

        <section class="block">
          <h2>代表作品</h2>
          <div v-if="related.length" class="works">
            <button v-for="w in related" :key="w.pid" type="button" class="work" @click="activePid = w.pid">
              <img v-lazy="w.img_url" :alt="w.name" />
              <span>{{ w.name || '未命名作品' }}</span>
            </button>
          </div>
          <p v-else class="muted">暂无关联作品</p>
        </section>

        <section class="block">
          <h2>参考来源</h2>
          <p v-for="(para, i) in paragraphs(painter.reference)" :key="i" class="reference">{{ para }}</p>
          <p v-if="!paragraphs(painter.reference).length" class="muted">暂无参考来源</p>
        </section>
      </article>
    </div>

    <PaintingInfo :visible="!!activePid" :pid="activePid" @close="activePid = ''" />
  </div>
</template>

<style scoped>
.back {
  display: inline-block;
  color: var(--color-accent);
  font-size: 13px;
  margin-bottom: 20px;
}

.stage {
  position: relative;
  min-height: 260px;
}

.bio-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.head {
  display: flex;
  gap: 24px;
  align-items: flex-start;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--color-line);
}

.portrait {
  width: 168px;
  flex: none;
  border: 8px solid #f0e9dc;
  background: #eee9df;
  object-fit: cover;
}

.no-portrait {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  aspect-ratio: 4 / 5;
  box-sizing: border-box;
  background: linear-gradient(135deg, #efe9dd 0%, #e6ddcc 100%);
  color: var(--color-muted, #8a8175);
}

.no-portrait-glyph {
  font-family: var(--font-serif, serif);
  font-size: 52px;
  line-height: 1;
  color: rgba(120, 108, 90, 0.35);
}

.no-portrait-text {
  font-size: 12px;
  letter-spacing: 2px;
}

.meta {
  color: var(--color-accent);
  margin: 0 0 12px;
}

.lead {
  color: var(--color-ink-light);
  margin: 0;
}

.block {
  padding: 24px 0;
  border-bottom: 1px solid var(--color-line);
}

.block h2 {
  font-family: var(--font-serif);
  font-size: 18px;
  color: var(--color-accent);
  margin: 0 0 12px;
}

.block p {
  margin: 0 0 10px;
  line-height: 2;
  color: var(--color-ink-light);
}

.muted {
  color: var(--color-muted);
}

.reference {
  font-size: 12px;
  color: var(--color-muted);
}

.works {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 14px;
}

.work {
  padding: 0;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  background: var(--color-card);
  overflow: hidden;
  text-align: left;
  color: inherit;
}

.work img {
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
}

.work span {
  display: block;
  padding: 8px 10px;
  font-size: 13px;
}

.back-link {
  color: var(--color-accent);
  font-size: 13px;
}

@media (max-width: 600px) {
  .head {
    flex-direction: column;
  }

  .portrait {
    width: 100%;
    max-width: 220px;
  }

  .block p {
    line-height: 1.9;
  }
}
</style>

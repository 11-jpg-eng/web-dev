<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import LoadingMask from '@/components/LoadingMask.vue'
import EmptyTip from '@/components/EmptyTip.vue'
import PaintingInfo from '@/components/PaintingInfo.vue'
import GalleryQuiz from '@/components/GalleryQuiz.vue'
import FavoriteButton from '@/components/FavoriteButton.vue'
import { getPainterList, getPaintingList } from '@/api/business'
import { withCache } from '@/utils/cache'
import { anecdoteOf } from '@/data/painterAnecdotes'

/**
 * 画家与作品合并赏析页
 * 以画家为主线，把其传世作品挂在同一张卡片下关联展示；
 * 并在此基础上提供覆盖全部画家与作品的趣味问答。
 */
const router = useRouter()
const painters = ref([])
const paintings = ref([])
const loading = ref(true)
const error = ref('')
const keyword = ref('')
const activeDynasty = ref('全部')
const activePid = ref('')
const showQuiz = ref(false)

onMounted(async () => {
  try {
    const [ps, ws] = await Promise.all([
      withCache('painter:list', () => getPainterList()),
      withCache('painting:list', () => getPaintingList())
    ])
    painters.value = normalize(ps)
    paintings.value = normalize(ws)
  } catch (e) {
    error.value = e?.message || '数据加载失败，请检查后端与 MySQL 是否已启动'
  } finally {
    loading.value = false
  }
})

function normalize(d) {
  if (Array.isArray(d)) return d
  if (Array.isArray(d?.list)) return d.list
  if (Array.isArray(d?.items)) return d.items
  return []
}

const dynasties = computed(() => ['全部', ...new Set(painters.value.map((p) => p.dynasty).filter(Boolean))])

const worksByPainter = computed(() => {
  const map = new Map()
  paintings.value.forEach((w) => {
    const k = String(w.painter_hid)
    if (!map.has(k)) map.set(k, [])
    map.get(k).push(w)
  })
  return map
})

const groups = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return painters.value
    .filter((p) => activeDynasty.value === '全部' || p.dynasty === activeDynasty.value)
    .map((p) => {
      const works = worksByPainter.value.get(String(p.hid)) || []
      if (!kw) return { painter: p, works }
      const anecdote = anecdoteOf(p.hid)
      const hitPainter = [p.name, p.dynasty, p.category, p.keywords, p.intro, anecdote?.tag, anecdote?.text]
        .some((v) => String(v || '').toLowerCase().includes(kw))
      const hitWorks = works.filter((w) =>
        [w.name, w.theme, w.keywords].some((v) => String(v || '').toLowerCase().includes(kw))
      )
      if (hitPainter) return { painter: p, works }
      if (hitWorks.length) return { painter: p, works: hitWorks }
      return null
    })
    .filter(Boolean)
})

function openBio(hid) {
  router.push(`/painters/${hid}`)
}
</script>

<template>
  <div class="page gallery-page">
    <header class="g-head">
      <div>
        <h1 class="page-title">画家与作品</h1>
        <p class="page-subtitle">画家肖像与传世名作同屏对照，每人附一则画史趣事，看完还能来一场趣味问答</p>
      </div>
      <button type="button" class="quiz-entry" @click="showQuiz = true">
        <span class="quiz-icon">✦</span>
        <span>趣味问答</span>
        <small>10 题</small>
      </button>
    </header>

    <div class="toolbar">
      <input
        v-model="keyword"
        type="search"
        class="search"
        placeholder="搜画家、朝代、画派或作品名…"
        aria-label="搜索画家与作品"
      />
      <div class="dynasties">
        <button
          v-for="d in dynasties" :key="d"
          type="button"
          class="chip"
          :class="{ active: activeDynasty === d }"
          @click="activeDynasty = d"
        >{{ d }}</button>
      </div>
      <span class="count">共 {{ groups.length }} 位画家 · {{ paintings.length }} 幅作品</span>
    </div>

    <div class="stage">
      <LoadingMask :visible="loading" />
      <EmptyTip v-if="error" type="error" :message="error" />
      <EmptyTip v-else-if="!loading && !groups.length" message="没有找到匹配的画家或作品" />
      <div v-else class="grid">
        <article v-for="g in groups" :key="g.painter.hid" class="card">
          <div class="painter-head" role="button" tabindex="0" @click="openBio(g.painter.hid)" @keydown.enter="openBio(g.painter.hid)">
            <div class="portrait">
              <img v-if="g.painter.img_url" v-lazy="g.painter.img_url" :alt="g.painter.name" />
              <div v-else class="no-portrait">{{ (g.painter.name || '画').charAt(0) }}</div>
            </div>
            <div class="p-meta">
              <h2>{{ g.painter.name }}</h2>
              <p class="dynasty">{{ g.painter.dynasty || '朝代未详' }}</p>
              <p class="category">{{ g.painter.category || '' }}</p>
              <p class="p-intro">{{ g.painter.intro || '' }}</p>
            </div>
            <FavoriteButton type="painter" :item="g.painter" compact class="painter-fav" />
          </div>

          <div v-if="anecdoteOf(g.painter.hid)" class="anecdote">
            <span class="an-tag">✦ {{ anecdoteOf(g.painter.hid).tag }}</span>
            <p class="an-text">{{ anecdoteOf(g.painter.hid).text }}</p>
          </div>

          <div class="works">
            <div class="works-label">传世作品 <em>{{ g.works.length }}</em></div>
            <div v-if="g.works.length" class="works-grid">
              <div
                v-for="w in g.works" :key="w.pid"
                class="work"
                role="button"
                tabindex="0"
                @click="activePid = w.pid"
                @keydown.enter="activePid = w.pid"
              >
                <div class="w-img-wrap">
                  <img v-lazy="w.img_url" :alt="w.name" />
                  <FavoriteButton type="painting" :item="w" compact class="work-fav" />
                </div>
                <span class="w-title">《{{ w.name }}》</span>
                <span class="w-theme">{{ w.theme || '' }}</span>
              </div>
            </div>
            <p v-else class="no-work">暂无收录作品</p>
          </div>
        </article>
      </div>
    </div>

    <PaintingInfo :visible="!!activePid" :pid="activePid" @close="activePid = ''" />
    <GalleryQuiz :visible="showQuiz" :painters="painters" :paintings="paintings" @close="showQuiz = false" />
  </div>
</template>

<style scoped>
.gallery-page { max-width: 1280px; }

.g-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}

.quiz-entry {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: 0;
  border-radius: 999px;
  background: var(--color-accent);
  color: #fff;
  padding: 10px 20px;
  font-size: 15px;
  font-family: var(--font-serif);
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(140, 75, 62, 0.25);
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}

.quiz-entry:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(140, 75, 62, 0.35);
}

.quiz-icon { font-size: 16px; }
.quiz-entry small {
  font-size: 11px;
  opacity: 0.85;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 999px;
  padding: 1px 7px;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-bottom: 22px;
  padding: 12px 14px;
  background: var(--color-card);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
}

.search {
  flex: 1 1 240px;
  min-width: 180px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  padding: 8px 12px;
  background: var(--color-paper);
  color: var(--color-ink);
  font-size: 14px;
}

.search:focus { outline: none; border-color: var(--color-accent); }

.dynasties { display: flex; flex-wrap: wrap; gap: 6px; }

.chip {
  border: 1px solid var(--color-line);
  background: var(--color-card);
  color: var(--color-ink-light);
  border-radius: 999px;
  padding: 5px 12px;
  font-size: 12px;
  cursor: pointer;
}

.chip.active {
  background: var(--color-accent);
  border-color: var(--color-accent);
  color: #fff;
}

.count { font-size: 12px; color: var(--color-muted); margin-left: auto; }

.stage { position: relative; min-height: 260px; }

.grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}

.card {
  background: var(--color-card);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  overflow: hidden;
  box-shadow: var(--shadow-card);
}

.painter-head {
  position: relative;
  display: flex;
  gap: 16px;
  padding: 16px;
  cursor: pointer;
  background: linear-gradient(180deg, #faf6ee 0%, var(--color-card) 100%);
}

.painter-fav {
  position: absolute;
  top: 12px;
  right: 12px;
}

.painter-head:hover .p-meta h2 { color: var(--color-accent); }

.portrait {
  flex: none;
  width: 108px;
  height: 132px;
  border-radius: var(--radius-sm);
  overflow: hidden;
  background: #eee9df;
  border: 1px solid var(--color-line);
}

.portrait img { width: 100%; height: 100%; object-fit: cover; display: block; }

.no-portrait {
  width: 100%; height: 100%;
  display: grid; place-items: center;
  font-family: var(--font-serif);
  font-size: 40px;
  color: rgba(120, 108, 90, 0.35);
}

.p-meta { min-width: 0; flex: 1; }

.p-meta h2 {
  font-family: var(--font-serif);
  font-size: 20px;
  margin: 0 0 2px;
}

.dynasty { color: var(--color-accent); font-size: 12px; margin: 0; }
.category { color: var(--color-muted); font-size: 12px; margin: 2px 0 8px; }

.p-intro {
  color: var(--color-ink-light);
  font-size: 12px;
  line-height: 1.7;
  margin: 0;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.anecdote {
  margin: 0 16px 12px;
  padding: 9px 12px 10px;
  background: linear-gradient(90deg, #f7efe2 0%, #fbf7ef 100%);
  border-left: 3px solid var(--color-accent);
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
}

.an-tag {
  display: inline-block;
  font-family: var(--font-serif);
  font-size: 11px;
  font-weight: 600;
  color: var(--color-accent);
  letter-spacing: 0.5px;
  margin-bottom: 4px;
}

.an-text {
  margin: 0;
  font-size: 12px;
  line-height: 1.75;
  color: var(--color-ink-light);
}

.works { border-top: 1px solid var(--color-line); padding: 12px 16px 16px; }

.works-label {
  font-size: 12px;
  color: var(--color-muted);
  margin-bottom: 10px;
  letter-spacing: 1px;
}

.works-label em {
  font-style: normal;
  color: var(--color-accent);
  font-weight: 600;
  margin-left: 4px;
}

.works-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
  gap: 10px;
}

.work {
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  background: var(--color-paper);
  padding: 0 0 7px;
  overflow: hidden;
  cursor: pointer;
  text-align: center;
  transition: transform 0.15s ease, border-color 0.15s ease;
}

.work:hover { transform: translateY(-2px); border-color: var(--color-accent); }

.w-img-wrap {
  position: relative;
}

.work-fav {
  position: absolute;
  top: 6px;
  right: 6px;
}

.work img {
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  display: block;
  border-bottom: 5px solid #f0e9dc;
}

.w-title {
  display: block;
  font-size: 12px;
  font-family: var(--font-serif);
  margin-top: 6px;
  padding: 0 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.w-theme { display: block; font-size: 10px; color: var(--color-muted); margin-top: 2px; }

.no-work { font-size: 12px; color: var(--color-muted); margin: 0; }

@media (max-width: 900px) {
  .grid { grid-template-columns: 1fr; }
}

@media (max-width: 600px) {
  .page { padding: 22px 14px 40px; }
  .g-head { flex-direction: column; }
  .page-title { font-size: 24px; }
  .count { margin-left: 0; }
  .portrait { width: 88px; height: 108px; }
  .p-meta h2 { font-size: 18px; }
}
</style>

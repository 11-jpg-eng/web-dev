<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import LoadingMask from '@/components/LoadingMask.vue'
import EmptyTip from '@/components/EmptyTip.vue'
import PaintingInfo from '@/components/PaintingInfo.vue'
import GalleryQuiz from '@/components/GalleryQuiz.vue'
import FavoriteButton from '@/components/FavoriteButton.vue'
import InkBackdrop from '@/components/InkBackdrop.vue'
import PixiuAssistant from '@/components/PixiuAssistant.vue'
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
    <!-- 与首页同一片动态星空、云雾、流星与水纹 -->
    <InkBackdrop class="page-backdrop" />
    <div class="fall-petals" aria-hidden="true">
      <span v-for="i in 12" :key="i" class="petal"
        :style="{
          left: ((i * 29 + 7) % 96) + '%',
          animationDelay: (i * 0.85) + 's',
          animationDuration: (9 + (i % 4) * 2.4) + 's',
          '--drift': ((i % 2 ? 1 : -1) * (24 + i * 4)) + 'px'
        }"></span>
    </div>

    <nav class="night-nav">
      <router-link to="/" class="back-home">← 返回雅集</router-link>
      <router-link to="/learn" class="nav-next">跟着大师学作画 →</router-link>
    </nav>

    <header class="g-head">
      <div>
        <p class="head-eyebrow">DIGITAL LITERATI PAINTING · 雅集展卷</p>
        <h1 class="page-title">
          <span v-for="(ch, i) in '画家与作品'" :key="i" class="title-char"
            :style="{ animationDelay: (i * 0.1) + 's' }">{{ ch }}</span>
        </h1>
        <p class="page-subtitle">画家肖像与传世名作同屏对照，每人附一则画史趣事，看完还能来一场趣味问答</p>
      </div>
      <div class="head-actions">
        <router-link to="/levels" class="levels-entry" title="前往墨海寻踪关卡列表">
          <span class="quiz-icon">❖</span>
          <span>墨海寻踪 · 闯关</span>
          <small>关卡</small>
        </router-link>
        <button type="button" class="quiz-entry" @click="showQuiz = true">
          <span class="quiz-icon">✦</span>
          <span>趣味问答</span>
          <small>10 题</small>
        </button>
      </div>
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
    <PixiuAssistant
      :painters="painters"
      :paintings="paintings"
      @open-painter="openBio"
      @open-painting="activePid = $event"
    />
  </div>
</template>

<style scoped>
/* 与首页一致的深蓝星空 · 金辉雅集风格 */
.gallery-page {
  position: relative;
  max-width: 1280px;
  color: #e8eef8;
}
.gallery-page > :not(.page-backdrop):not(.pixiu-assistant) { position: relative; z-index: 2; }
.gallery-page > .page-backdrop { position: fixed; z-index: 0; }
.gallery-page > .pixiu-assistant { position: fixed; z-index: 65; }

/* 缓缓飘落的金瓣，与首页花瓣雨同一脉 */
.fall-petals {
  position: fixed; inset: 0; z-index: 1; pointer-events: none; overflow: hidden;
}
.petal {
  position: absolute; top: -24px;
  width: 8px; height: 12px;
  border-radius: 80% 10% 80% 10%;
  background: linear-gradient(135deg, rgba(255, 224, 150, .85), rgba(240, 172, 61, .3));
  box-shadow: 0 0 8px rgba(255, 209, 102, .35);
  animation: petalFall linear infinite;
  opacity: 0;
}
@keyframes petalFall {
  0% { opacity: 0; transform: translate3d(0, -20px, 0) rotate(0deg); }
  8% { opacity: .85; }
  85% { opacity: .65; }
  100% { opacity: 0; transform: translate3d(var(--drift), 105vh, 0) rotate(420deg); }
}

/* 标题逐字浮现 + 金辉呼吸 */
.title-char {
  display: inline-block;
  animation: titleIn .75s ease both, titleGlow 3.4s ease-in-out infinite alternate;
}
@keyframes titleIn {
  from { opacity: 0; transform: translateY(24px) rotate(-8deg); }
  to { opacity: 1; transform: none; }
}
@keyframes titleGlow {
  from { filter: brightness(1); }
  to { filter: brightness(1.22); }
}
.head-eyebrow { animation: fadeUp .7s ease both; }
.page-subtitle { animation: fadeUp .8s ease .45s both; }
@keyframes fadeUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }

.night-nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 22px;
}
.back-home, .nav-next {
  padding: 8px 16px; border-radius: 20px; cursor: pointer;
  border: 1px solid rgba(143, 169, 204, .4);
  background: rgba(10, 18, 36, .6);
  color: #b9cbe4; font-size: 13px; letter-spacing: 1px; text-decoration: none;
  transition: .25s;
}
.back-home:hover, .nav-next:hover { border-color: #ffd166; color: #ffd98a; }

.g-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}
.head-eyebrow { font-size: 12px; letter-spacing: 3px; color: #6fd6c8; margin: 0 0 8px; }
.page-title {
  font-family: var(--font-serif);
  font-size: clamp(30px, 4.5vw, 46px);
  font-weight: 800; letter-spacing: 8px;
  margin: 0 0 8px;
  color: #ffcf5c;
  text-shadow: 0 2px 0 #fff2c4, 0 4px 24px rgba(255, 190, 70, .55);
}
.page-subtitle { color: #b9cbe4; font-size: 13px; letter-spacing: 1px; margin: 0; }

.head-actions {
  flex: none;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.levels-entry {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: 1px solid rgba(111, 214, 200, .75);
  border-radius: 30px;
  background: linear-gradient(180deg, rgba(24, 58, 74, .92), rgba(12, 32, 52, .95));
  color: #c9f6ee;
  padding: 11px 20px;
  font-size: 15px;
  font-weight: 700;
  font-family: var(--font-serif);
  letter-spacing: 1px;
  text-decoration: none;
  cursor: pointer;
  box-shadow: 0 6px 26px rgba(111, 214, 200, .18), inset 0 1px 0 rgba(255, 255, 255, .12);
  transition: transform .2s ease, box-shadow .2s ease, border-color .2s ease;
  animation: ctaFloat 3.6s ease-in-out infinite 1.2s, fadeUp .7s ease .25s both;
  position: relative;
  overflow: hidden;
}
.levels-entry::after {
  content: '';
  position: absolute; inset: 0; pointer-events: none;
  background: linear-gradient(115deg, transparent 35%, rgba(180, 255, 244, .35) 50%, transparent 65%);
  transform: translateX(-130%);
}
.levels-entry:hover::after { animation: btnSheen .7s ease; }
.levels-entry:hover {
  transform: translateY(-3px);
  border-color: #9df3e6;
  box-shadow: 0 10px 32px rgba(111, 214, 200, .35);
}
.levels-entry small {
  font-size: 11px;
  background: rgba(111, 214, 200, .18);
  border-radius: 999px;
  padding: 1px 7px;
}

.quiz-entry {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: 1px solid #ffd166;
  border-radius: 30px;
  background: linear-gradient(180deg, #ffe6a0, #f0ac3d);
  color: #1a1206;
  padding: 11px 22px;
  font-size: 15px; font-weight: 700;
  font-family: var(--font-serif);
  cursor: pointer;
  box-shadow: 0 6px 26px rgba(240, 172, 61, .35);
  transition: transform .2s ease, box-shadow .2s ease;
  animation: ctaFloat 3.6s ease-in-out infinite, fadeUp .7s ease .3s both;
  position: relative;
  overflow: hidden;
}
.quiz-entry::after {
  content: '';
  position: absolute; inset: 0; pointer-events: none;
  background: linear-gradient(115deg, transparent 35%, rgba(255, 255, 255, .55) 50%, transparent 65%);
  transform: translateX(-130%);
}
.quiz-entry:hover::after { animation: btnSheen .7s ease; }
.quiz-entry:hover { transform: translateY(-3px); box-shadow: 0 10px 34px rgba(240, 172, 61, .55); }
@keyframes ctaFloat { 0%, 100% { translate: 0 0; } 50% { translate: 0 -5px; } }
@keyframes btnSheen { to { transform: translateX(130%); } }
.quiz-icon { font-size: 16px; }
.quiz-entry small {
  font-size: 11px;
  background: rgba(26, 18, 6, .16);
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
  background: linear-gradient(160deg, rgba(30, 48, 78, .85), rgba(12, 20, 38, .92));
  border: 1px solid rgba(255, 209, 102, .35);
  border-radius: 12px;
}

.search {
  flex: 1 1 240px;
  min-width: 180px;
  border: 1px solid rgba(143, 169, 204, .35);
  border-radius: 8px;
  padding: 8px 12px;
  background: rgba(8, 13, 28, .6);
  color: #e8eef8;
  font-size: 14px;
}
.search::placeholder { color: #8fa9cc; }
.search:focus { outline: none; border-color: #ffd166; }

.dynasties { display: flex; flex-wrap: wrap; gap: 6px; }

.chip {
  border: 1px solid rgba(143, 169, 204, .35);
  background: rgba(20, 40, 60, .5);
  color: #bfe9e2;
  border-radius: 999px;
  padding: 5px 12px;
  font-size: 12px;
  cursor: pointer;
  transition: .2s;
}
.chip:hover { border-color: #6fd6c8; }
.chip.active {
  background: linear-gradient(180deg, #ffe6a0, #f0ac3d);
  border-color: #ffd166;
  color: #1a1206;
  font-weight: 600;
}

.count { font-size: 12px; color: #8fa9cc; margin-left: auto; }

.stage { position: relative; min-height: 260px; }

.grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}

.card {
  background: linear-gradient(160deg, rgba(30, 48, 78, .85), rgba(12, 20, 38, .92));
  border: 1px solid rgba(255, 209, 102, .3);
  border-radius: 14px;
  overflow: hidden;
  box-shadow: 0 14px 36px rgba(0, 0, 0, .35);
  transition: transform .25s ease, border-color .25s ease, box-shadow .25s ease;
  animation: cardRise .55s ease both;
}
.card:nth-child(2) { animation-delay: .08s; }
.card:nth-child(3) { animation-delay: .15s; }
.card:nth-child(4) { animation-delay: .22s; }
.card:nth-child(n+5) { animation-delay: 0s; }
.card::after {
  content: '';
  position: absolute; inset: 0; pointer-events: none; z-index: 3;
  background: linear-gradient(115deg, transparent 38%, rgba(255, 225, 160, .16) 50%, transparent 62%);
  transform: translateX(-130%);
}
.card:hover::after { animation: cardSheen .8s ease; }
.card:hover {
  transform: translateY(-3px);
  border-color: rgba(255, 209, 102, .65);
  box-shadow: 0 18px 44px rgba(255, 190, 70, .18);
}
@keyframes cardRise {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: none; }
}
@keyframes cardSheen { to { transform: translateX(130%); } }

.painter-head {
  position: relative;
  display: flex;
  gap: 16px;
  padding: 16px;
  cursor: pointer;
  background: linear-gradient(180deg, rgba(255, 209, 102, .08), transparent);
}
.painter-fav { position: absolute; top: 12px; right: 12px; }
.painter-head:hover .p-meta h2 { color: #ffe6a0; }

.portrait {
  flex: none;
  width: 108px;
  height: 132px;
  border-radius: 60px 60px 8px 8px;
  overflow: hidden;
  background: #efe9dc;
  border: 2px solid rgba(255, 209, 102, .6);
  box-shadow: 0 0 20px rgba(255, 209, 102, .22), inset 0 -40px 30px rgba(8, 13, 28, .5);
}
.portrait img {
  width: 100%; height: 100%; object-fit: cover; display: block;
  animation: portraitBreath 8s ease-in-out infinite alternate;
}
@keyframes portraitBreath { from { transform: scale(1); } to { transform: scale(1.05); } }

.no-portrait {
  width: 100%; height: 100%;
  display: grid; place-items: center;
  font-family: var(--font-serif);
  font-size: 40px;
  color: rgba(120, 108, 90, .35);
}

.p-meta { min-width: 0; flex: 1; padding-right: 42px; }

.p-meta h2 {
  font-family: var(--font-serif);
  font-size: 21px;
  color: #ffcf5c;
  margin: 0 0 2px;
  text-shadow: 0 2px 12px rgba(255, 190, 70, .35);
}

.dynasty { color: #6fd6c8; font-size: 12px; margin: 0; letter-spacing: 1px; }
.category { color: #9fb6d4; font-size: 12px; margin: 2px 0 8px; }

.p-intro {
  color: #cfe0f5;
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
  background: rgba(8, 13, 28, .55);
  border: 1px solid rgba(255, 209, 102, .2);
  border-left: 3px solid #ffd166;
  border-radius: 0 8px 8px 0;
}
.an-tag {
  display: inline-block;
  font-family: var(--font-serif);
  font-size: 11px;
  font-weight: 600;
  color: #ffd98a;
  letter-spacing: .5px;
  margin-bottom: 4px;
}
.an-text { margin: 0; font-size: 12px; line-height: 1.75; color: #b9cbe4; }

.works { border-top: 1px solid rgba(255, 209, 102, .18); padding: 12px 16px 16px; }

.works-label {
  font-size: 12px;
  color: #8fa9cc;
  margin-bottom: 10px;
  letter-spacing: 1px;
}
.works-label em {
  font-style: normal;
  color: #ffd166;
  font-weight: 600;
  margin-left: 4px;
}

.works-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
  gap: 10px;
}

.work {
  border: 1px solid rgba(255, 209, 102, .22);
  border-radius: 8px;
  background: rgba(239, 233, 220, .08);
  padding: 0 0 7px;
  overflow: hidden;
  cursor: pointer;
  text-align: center;
  transition: transform .15s ease, border-color .15s ease;
}
.work:hover { transform: translateY(-2px); border-color: #ffd166; }
.w-img-wrap { position: relative; }
.work-fav { position: absolute; top: 6px; right: 6px; }
.work img {
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  display: block;
  border-bottom: 5px solid #efe9dc;
}
.w-title {
  display: block;
  font-size: 12px;
  font-family: var(--font-serif);
  color: #ffe6a0;
  margin-top: 6px;
  padding: 0 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.w-theme { display: block; font-size: 10px; color: #8fa9cc; margin-top: 2px; }
.no-work { font-size: 12px; color: #8fa9cc; margin: 0; }

@media (prefers-reduced-motion: reduce) {
  .petal, .title-char, .head-eyebrow, .page-subtitle, .quiz-entry, .levels-entry, .card, .portrait img {
    animation: none !important;
  }
}

@media (max-width: 900px) {
  .grid { grid-template-columns: 1fr; }
}

@media (max-width: 600px) {
  .page { padding: 22px 14px 40px; }
  .g-head { flex-direction: column; align-items: flex-start; }
  .page-title { font-size: 28px; letter-spacing: 4px; }
  .count { margin-left: 0; }
  .portrait { width: 88px; height: 108px; }
  .p-meta h2 { font-size: 18px; }
}
</style>

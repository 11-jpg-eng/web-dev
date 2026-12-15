<script setup>
/**
 * PixelGallery —— 代表画作图鉴
 * 展示可用像素拼豆临摹的代表作、主图式、难度与历史最佳分，点击进入工坊。
 */
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { WORKS, targetOf, INKS, brushTypeOf, BRUSHES } from '@/data/pixelWorks'

const router = useRouter()
const inkMap = Object.fromEntries(INKS.map((i) => [i.key, i]))
const brushMap = Object.fromEntries(BRUSHES.map((b) => [b.key, b]))

const best = computed(() => {
  try { return JSON.parse(localStorage.getItem('pixel-lab:best') || '{}') } catch { return {} }
})

function enter(work) {
  router.push({ path: '/pixel-lab', query: { work: work.id } })
}

/** 用底稿生成迷你像素预览的扁平色块（纯 DOM，无外部图片依赖） */
function preview(work) {
  const t = targetOf(work.id)
  const cols = t[0]?.length || 12
  return {
    cols,
    cells: t.flatMap((row) => row.map((v) => (v ? inkMap[String(v)]?.color || '#999' : 'transparent')))
  }
}
function brushGlyph(work) {
  return brushMap[brushTypeOf(work)]?.glyph || ''
}
</script>

<template>
  <div class="page">
    <header class="page-head">
      <div>
        <h1 class="page-title">代表画作图鉴</h1>
        <p class="page-subtitle">每一幅名迹，都是一次与古人笔墨的对话</p>
      </div>
      <router-link to="/pixel-lab?mode=free" class="lab-link">去自由创作 →</router-link>
    </header>

    <div class="gallery">
      <article v-for="work in WORKS" :key="work.id" class="card">
        <div class="preview-wrap" @click="enter(work)">
          <div class="mini-grid" :style="{ gridTemplateColumns: `repeat(${preview(work).cols}, 1fr)` }">
            <i v-for="(color, i) in preview(work).cells" :key="i" :style="{ background: color }"></i>
          </div>
          <span class="preview-hint">点击临摹 →</span>
        </div>

        <div class="card-body">
          <div class="card-title">
            <h2>{{ work.name }}</h2>
            <span class="level" :class="'lv-' + work.level">{{ work.level }}</span>
          </div>
          <p class="artist">{{ work.dynasty }} · {{ work.author }}</p>
          <p class="desc">{{ work.desc }}</p>
          <div class="tags">
            <span class="tag">主图式 {{ work.brush }} <b>{{ brushGlyph(work) }}</b></span>
            <span class="tag">12 × 12 像素</span>
          </div>
          <div class="card-foot">
            <span class="progress">
              最佳成绩
              <b :class="{ scored: best[work.id] }">{{ best[work.id] ? best[work.id] + ' 分' : '尚未临摹' }}</b>
            </span>
            <button type="button" class="enter-btn" @click="enter(work)">
              {{ best[work.id] ? '再临摹' : '开始临摹' }}
            </button>
          </div>
        </div>
      </article>
    </div>
  </div>
</template>

<style scoped>
.page { max-width: var(--page-max); margin: 0 auto; padding: 0 20px 60px; }
.page-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin: 28px 0 24px; }
.page-title { font-family: var(--font-serif); font-size: 30px; margin: 0 0 8px; }
.page-subtitle { margin: 0; font-size: 14px; color: var(--color-muted); }
.lab-link { font-size: 13px; color: var(--color-accent); text-decoration: none; }
.lab-link:hover { text-decoration: underline; }

.gallery { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 20px; }
.card { border: 1px solid var(--color-line); border-radius: var(--radius-lg); overflow: hidden; background: var(--color-card); box-shadow: var(--shadow-card); display: flex; flex-direction: column; }
.preview-wrap { position: relative; padding: 20px; background: #efe7d8; cursor: pointer; }
.mini-grid { display: grid; gap: 1px; width: 100%; max-width: 200px; margin: 0 auto; aspect-ratio: 1; }
.mini-grid i { border-radius: 1px; }
.preview-hint { position: absolute; inset: 0; display: grid; place-items: center; background: rgba(31,35,40,0.55); color: #fff; font-size: 14px; opacity: 0; transition: opacity 0.2s ease; }
.preview-wrap:hover .preview-hint { opacity: 1; }

.card-body { padding: 16px 18px 18px; display: flex; flex-direction: column; flex: 1; }
.card-title { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.card-title h2 { font-family: var(--font-serif); font-size: 18px; margin: 0; }
.level { font-size: 11px; padding: 2px 8px; border-radius: 999px; background: var(--color-line); color: var(--color-ink-light); }
.lv-入门 { background: #e6efe4; color: #4f7048; }
.lv-进阶 { background: #f2ead9; color: #8a6b33; }
.lv-挑战 { background: #f2e0dc; color: #9c4b3e; }
.artist { margin: 6px 0 0; font-size: 12px; color: var(--color-accent); }
.desc { font-size: 12px; line-height: 1.8; color: var(--color-ink-light); margin: 10px 0; flex: 1; }
.tags { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
.tag { font-size: 11px; padding: 3px 9px; border: 1px solid var(--color-line); border-radius: 999px; color: var(--color-ink-light); }
.tag b { color: var(--color-accent); }
.card-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding-top: 12px; border-top: 1px solid var(--color-line); }
.progress { font-size: 11px; color: var(--color-muted); }
.progress b { display: block; font-size: 13px; color: var(--color-muted); }
.progress b.scored { color: var(--color-accent); }
.enter-btn { padding: 7px 16px; font-size: 13px; color: #fff; background: var(--color-accent); border: none; border-radius: var(--radius-sm); cursor: pointer; }
.enter-btn:hover { filter: brightness(1.08); }

@media (max-width: 600px) {
  .page { padding: 0 12px 40px; }
  .page-title { font-size: 24px; }
}
</style>

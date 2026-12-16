<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { usePaintingGame } from '@/composables/usePaintingGame'

/**
 * 分步学画闯关 · 关卡列表页
 * 展示后端 lesson 接口的 5 个关卡，标注解锁/完成状态与星级进度。
 */
const router = useRouter()
const {
  lessons, palette, listLoading, listError, loadLessons,
  progress, isUnlocked, completedCount, totalStars
} = usePaintingGame()

onMounted(loadLessons)

function enterLevel(lid) {
  if (!isUnlocked(lid)) return
  router.push({ name: 'LevelPlay', params: { lid } })
}

function goBrush() {
  router.push({ name: 'BrushAppreciation' })
}

const difficultyLabel = (n) => ['入门', '进阶', '进阶', '挑战', '高级', '宗师'][Number(n) - 1] || `难度 ${n}`

function starsOf(lid) {
  return progress.value[lid]?.stars || 0
}
</script>

<template>
  <div class="page level-list">
    <header class="intro">
      <div class="intro-top">
        <button type="button" class="back-link" @click="goBrush">← 返回图式赏析</button>
        <span class="tag">图式进阶 · 后端联调</span>
      </div>
      <h1 class="page-title">笔墨图式闯关</h1>
      <p class="page-subtitle">30+ 幅名作由简到难递进：入门竹石 → 进阶山水 → 宗师人物；每关先答趣味小测，再看十步演示、亲笔临摹</p>
    </header>

    <!-- 进度概览 -->
    <section class="overview" aria-label="学习进度">
      <div class="ov-item">
        <span class="ov-num">{{ completedCount }}/{{ lessons.length || 5 }}</span>
        <span class="ov-label">已通关</span>
      </div>
      <div class="ov-item">
        <span class="ov-num">{{ totalStars }} ★</span>
        <span class="ov-label">累计星级</span>
      </div>
      <div class="ov-item ov-tip">
        <span class="ov-note">练习 → 判分诊断 → 回图式页复习薄弱笔法 → 再闯关，60% 匹配度解锁下一关</span>
      </div>
    </section>

    <div v-if="listLoading" class="hint" role="status">正在加载关卡…</div>
    <div v-else-if="listError" class="hint error" role="alert">{{ listError }}</div>

    <!-- 关卡卡片 -->
    <section v-else class="level-grid" aria-label="关卡列表">
      <article
        v-for="(lv, i) in lessons" :key="lv.lid"
        class="level-card"
        :class="{ locked: !isUnlocked(lv.lid), done: progress[lv.lid]?.completed }"
      >
        <button
          type="button"
          class="card-hit"
          :disabled="!isUnlocked(lv.lid)"
          @click="enterLevel(lv.lid)"
        >
          <div class="thumb">
            <img :src="lv.img_url" :alt="lv.title" loading="lazy" />
            <span v-if="!isUnlocked(lv.lid)" class="lock">🔒</span>
            <span v-else-if="progress[lv.lid]?.completed" class="done-badge">✓ 已通关</span>
            <span class="order">{{ String(i + 1).padStart(2, '0') }}</span>
          </div>
          <div class="body">
            <h2>{{ lv.title }}</h2>
            <p class="master">{{ lv.dynasty }} · {{ lv.painter }}</p>
            <p class="intro">{{ lv.intro }}</p>
            <div class="meta">
              <span class="diff d{{ lv.difficulty }}">{{ difficultyLabel(lv.difficulty) }}</span>
              <span class="size">{{ lv.grid_rows }}×{{ lv.grid_cols }} 格</span>
              <span class="stars" :aria-label="`${starsOf(lv.lid)} 星`">
                <i v-for="s in 3" :key="s" :class="{ on: s <= starsOf(lv.lid) }">★</i>
              </span>
            </div>
          </div>
        </button>
      </article>
    </section>

    <!-- 调色板说明 -->
    <section v-if="palette.length" class="palette-legend" aria-label="笔墨图式调色板">
      <h3>本关图式调色板</h3>
      <div class="legend-row">
        <span v-for="p in palette" :key="p.code" class="legend-item" :title="p.tip">
          <i class="swatch" :style="{ background: p.color }"></i>
          <b>{{ p.code }}</b> {{ p.name }}
        </span>
      </div>
    </section>
  </div>
</template>

<style scoped>
.level-list { max-width: var(--page-max); margin: 0 auto; padding: 32px 24px 60px; }
.intro { text-align: center; margin-bottom: 28px; }
.intro-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.back-link { border: 0; background: transparent; color: var(--color-accent); cursor: pointer; font-size: 14px; padding: 4px 0; }
.back-link:hover { text-decoration: underline; }
.tag { font-size: 12px; color: var(--color-ink-light); border: 1px solid var(--color-line); border-radius: 999px; padding: 4px 12px; background: var(--color-card); }
.page-title { font-family: var(--font-serif); font-size: 32px; margin: 8px 0; color: var(--color-ink); }
.page-subtitle { color: var(--color-ink-light); margin: 0; font-size: 15px; }

.overview { display: flex; gap: 16px; justify-content: center; flex-wrap: wrap; margin-bottom: 32px; }
.ov-item { background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: 14px 26px; text-align: center; min-width: 130px; box-shadow: 0 2px 10px rgba(31,35,40,.04); }
.ov-num { display: block; font-size: 22px; font-weight: 700; color: var(--color-accent); font-family: var(--font-serif); }
.ov-label { font-size: 12px; color: var(--color-muted); }
.ov-tip { display: flex; align-items: center; background: transparent; border-style: dashed; box-shadow: none; }
.ov-note { font-size: 13px; color: var(--color-ink-light); }

.hint { text-align: center; padding: 40px; color: var(--color-muted); }
.hint.error { color: var(--color-danger); }

.level-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 20px; }
.level-card { background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md); overflow: hidden; transition: transform .2s, box-shadow .2s; }
.level-card:hover:not(.locked) { transform: translateY(-4px); box-shadow: var(--shadow-modal); }
.level-card.locked { opacity: .62; }
.card-hit { display: block; width: 100%; text-align: left; border: 0; background: transparent; padding: 0; cursor: pointer; color: inherit; }
.card-hit:disabled { cursor: not-allowed; }
.thumb { position: relative; height: 150px; overflow: hidden; background: #eee; }
.thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.lock, .done-badge { position: absolute; top: 10px; right: 10px; background: rgba(0,0,0,.6); color: #fff; font-size: 12px; padding: 4px 10px; border-radius: 999px; }
.done-badge { background: var(--color-accent); }
.order { position: absolute; bottom: 8px; left: 10px; font-family: var(--font-serif); font-size: 22px; color: #fff; text-shadow: 0 1px 4px rgba(0,0,0,.5); }
.body { padding: 14px 16px 16px; }
.body h2 { margin: 0 0 4px; font-size: 18px; font-family: var(--font-serif); color: var(--color-ink); }
.master { margin: 0 0 8px; font-size: 12px; color: var(--color-accent); }
.intro { margin: 0 0 12px; font-size: 13px; color: var(--color-ink-light); line-height: 1.6; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; min-height: 42px; }
.meta-row { display: flex; align-items: center; justify-content: space-between; }
.meta { display: flex; align-items: center; gap: 8px; font-size: 12px; color: #888; flex-wrap: wrap; }
.difficulty { padding: 2px 8px; border-radius: 999px; background: #f0e9da; color: var(--color-accent); }
.diff.d1 { background: #eef5ee; color: #4a7a4a; }
.diff.d2 { background: #f0f3e8; color: #6b8038; }
.diff.d3 { background: #faf3e2; color: #a8791f; }
.diff.d4 { background: #fbeedd; color: #b5671f; }
.diff.d5 { background: #fbe6e0; color: #a83b2f; }
.diff.d6 { background: #a83b2f; color: #fff; }
.stars i { font-style: normal; color: #d8d2c4; font-size: 14px; }
.stars i.on { color: #c8912a; }

.palette-legend { margin-top: 36px; background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: 18px 20px; }
.palette-legend h3 { margin: 0 0 14px; font-size: 15px; font-family: var(--font-serif); }
.legend-row { display: flex; flex-wrap: wrap; gap: 10px 18px; }
.legend-item { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; color: var(--color-ink-light); }
.legend-item b { color: var(--color-ink); }
.swatch { width: 14px; height: 14px; border-radius: 3px; border: 1px solid rgba(0,0,0,.12); }
</style>

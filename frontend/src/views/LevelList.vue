<script setup>
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { usePaintingGame } from '@/composables/usePaintingGame'
import { useGameJourney } from '@/composables/useGameJourney'
import QuestBoard from '@/components/QuestBoard.vue'
import LevelMap from '@/components/LevelMap.vue'
import { brushNameForLesson } from '@/data/brushQuest'

/**
 * 笔法闯关 · 关卡列表页
 * 以「笔墨图式赏析」的九种笔法为线索，展示后端 lesson 关卡的解锁 / 完成状态与星级。
 */
const router = useRouter()
const {
  lessons, palette, listLoading, listError, loadLessons,
  progress, isUnlocked, completedCount, totalStars
} = usePaintingGame()
const { nextLevelFor } = useGameJourney()

onMounted(loadLessons)

function enterLevel(lid) {
  if (!isUnlocked(lid)) return
  router.push({ name: 'LevelPlay', params: { lid } })
}

function goBrush() {
  router.push({ name: 'BrushAppreciation' })
}

const difficultyLabel = (n) => ['入门', '进阶', '进阶', '挑战', '高级', '宗师'][Number(n) - 1] || `难度 ${n}`
const nextLevel = computed(() => nextLevelFor(lessons.value, progress.value))

function starsOf(lid) {
  return progress.value[lid]?.stars || 0
}

/** 每关对应的笔法（取自「笔墨图式赏析」的九类笔法） */
function skillOf(lv) {
  return `本关笔法 · ${brushNameForLesson(lv)}`
}
</script>

<template>
  <div class="page level-list">
    <header class="page-intro">
      <div class="intro-top">
        <button type="button" class="back-link" @click="goBrush">← 返回图式赏析</button>
        <span class="tag">图式进阶 · 后端联调</span>
      </div>
      <h1 class="page-title">笔墨图式闯关</h1>
      <p class="page-subtitle">30+ 幅名作由简到难，每关四幕：溯源（笔法怎么来）→ 辨法（特点与用笔）→ 试笔（亲手落墨）→ 入画（运用与落款）。内容取自「笔墨图式赏析」的九种笔法。</p>
    </header>

    <!-- 今日任务：明确下一步 + 成就反馈 -->
    <QuestBoard
      v-if="!listLoading && lessons.length"
      :lessons="lessons" :progress="progress"
      :completed-count="completedCount" :total-stars="totalStars"
      @enter="enterLevel"
    />

    <!-- 闯关路线：一眼看到进度，点节点直接进关 -->
    <LevelMap
      v-if="!listLoading && lessons.length"
      :lessons="lessons" :progress="progress"
      @enter="enterLevel"
    />

    <div v-if="listLoading" class="hint" role="status">正在加载关卡…</div>
    <div v-else-if="listError" class="hint error" role="alert">{{ listError }}</div>

    <!-- 关卡卡片 -->
    <section v-else class="level-grid" aria-label="关卡列表">
      <article
        v-for="(lv, i) in lessons" :key="lv.lid"
        class="level-card"
        :class="{ locked: !isUnlocked(lv.lid), done: progress[lv.lid]?.completed, 'is-next': nextLevel?.lid === lv.lid }"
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
            <span v-else-if="nextLevel?.lid === lv.lid" class="next-badge">从这里开始</span>
            <span class="order">{{ String(i + 1).padStart(2, '0') }}</span>
          </div>
          <div class="body">
            <h2>{{ lv.title }}</h2>
            <p class="master">{{ lv.dynasty }} · {{ lv.painter }}</p>
            <div class="meta">
              <span class="diff d{{ lv.difficulty }}">{{ difficultyLabel(lv.difficulty) }}</span>
              <span class="skill">{{ skillOf(lv) }}</span>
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
.page-intro { text-align: center; margin-bottom: 28px; }
.intro-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.back-link { border: 0; background: transparent; color: var(--color-accent); cursor: pointer; font-size: 14px; padding: 4px 0; }
.back-link:hover { text-decoration: underline; }
.tag { font-size: 12px; color: var(--color-ink-light); border: 1px solid var(--color-line); border-radius: 999px; padding: 4px 12px; background: var(--color-card); }
.page-title { font-family: var(--font-serif); font-size: 32px; margin: 8px 0; color: var(--color-ink); }
.page-subtitle { color: var(--color-ink-light); margin: 0; font-size: 15px; }

.hint { text-align: center; padding: 40px; color: var(--color-muted); }
.hint.error { color: var(--color-danger); }

.level-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 20px; }
.level-card { background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md); overflow: hidden; transition: transform .2s, box-shadow .2s; }
.level-card:hover:not(.locked) { transform: translateY(-4px); box-shadow: var(--shadow-modal); }
.level-card.locked { opacity: .62; }
.level-card.is-next { border-color: var(--color-accent); box-shadow: 0 0 0 2px rgba(140,75,62,.14); }
.level-card.is-next .thumb::after { content: ''; position: absolute; inset: 0; border: 2px solid rgba(255,255,255,.6); pointer-events: none; }
.card-hit { display: block; width: 100%; text-align: left; border: 0; background: transparent; padding: 0; cursor: pointer; color: inherit; }
.card-hit:disabled { cursor: not-allowed; }
.thumb { position: relative; height: 150px; overflow: hidden; background: #eee; }
.thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.lock, .done-badge, .next-badge { position: absolute; top: 10px; right: 10px; background: rgba(0,0,0,.6); color: #fff; font-size: 12px; padding: 4px 10px; border-radius: 999px; }
.done-badge { background: var(--color-accent); }
.next-badge { background: #fff; color: var(--color-accent); border: 1px solid var(--color-accent); font-weight: 600; }
.order { position: absolute; bottom: 8px; left: 10px; font-family: var(--font-serif); font-size: 22px; color: #fff; text-shadow: 0 1px 4px rgba(0,0,0,.5); }
.body { padding: 14px 16px 16px; }
.body h2 { margin: 0 0 4px; font-size: 18px; font-family: var(--font-serif); color: var(--color-ink); }
.master { margin: 0 0 8px; font-size: 12px; color: var(--color-accent); }
.skill { color: var(--color-accent); background: #faf3e2; border-radius: 999px; padding: 2px 8px; }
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

@media (max-width: 640px) {
  .page-subtitle { font-size: 13px; }
}
</style>

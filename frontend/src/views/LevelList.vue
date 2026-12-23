<script setup>
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { usePaintingGame } from '@/composables/usePaintingGame'
import { useGameJourney } from '@/composables/useGameJourney'
import QuestBoard from '@/components/QuestBoard.vue'
import LevelMap from '@/components/LevelMap.vue'
import { brushNameForLesson } from '@/data/brushQuest'
import PortalHero from '@/components/PortalHero.vue'
import InkBackdrop from '@/components/InkBackdrop.vue'

/**
 * 笔法闯关 · 关卡列表页
 * 以「笔墨图式赏析」的九种笔法为线索，展示后端 lesson 关卡的解锁 / 完成状态与星级。
 */
const router = useRouter()
const {
  lessons, listLoading, listError, loadLessons,
  progress, isUnlocked, completedCount, totalStars
} = usePaintingGame()
const { nextLevelFor } = useGameJourney()

onMounted(loadLessons)

function enterLevel(lid) {
  if (!isUnlocked(lid)) return
  router.push({ name: 'LevelPlay', params: { lid } })
}

const difficultyLabel = (n) => ['入门', '进阶', '进阶', '挑战', '高级', '宗师'][Number(n) - 1] || `难度 ${n}`
const nextLevel = computed(() => nextLevelFor(lessons.value, progress.value))

/** 闯关段位：随累计星数提升，给玩家一个看得见的头衔 */
const RANKS = [
  { min: 82, name: '墨海宗师' },
  { min: 56, name: '丹青妙手' },
  { min: 30, name: '笔墨行家' },
  { min: 10, name: '墨门学徒' },
  { min: 0, name: '初入墨门' }
]
const rankTitle = computed(() => (RANKS.find((r) => totalStars.value >= r.min) || RANKS[RANKS.length - 1]).name)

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
    <!-- 墨夜整体背景：与首页同一片星空，纸卷内容浮在夜色之上 -->
    <InkBackdrop />

    <!-- 章节题头：与首页「墨海寻踪」大厅同款门户语言（05 · CHALLENGE） -->
    <PortalHero
      flat
      no="05" icon="⚔️" en="CHALLENGE"
      eyebrow="图式闯关 · 九种笔法四幕"
      title="图式闯关"
      subtitle="30+ 幅名作由简到难，每关四幕：溯源 → 辨法 → 试笔 → 入画，笔法都取自「笔墨图式」的九类笔法。"
      art="/images/p39.png"
      tone="blue"
      back-to="/brush"
      back-text="先看笔墨图式"
    >
      <template #extra>
        <span class="ph-chip">已通关 <b>{{ completedCount }} / {{ lessons.length || 31 }}</b></span>
        <span class="ph-chip">累计星数 <b>★ {{ totalStars }}</b></span>
        <span class="ph-chip">当前段位 <b>{{ rankTitle }}</b></span>
        <span class="ph-chip">下一关 <b>{{ nextLevel ? nextLevel.title : '已全部走完' }}</b></span>
      </template>
    </PortalHero>

    <div class="paper-sheet ink-sheet level-sheet">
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
            <span class="order"><small>STAGE</small>{{ String(i + 1).padStart(2, '0') }}</span>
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
            <div class="card-foot">
              <span v-if="progress[lv.lid]?.bestScore" class="best-score">最佳 <b>{{ progress[lv.lid].bestScore }}</b> 分</span>
              <span v-else-if="!isUnlocked(lv.lid)" class="lock-note">通关上一关后解锁</span>
              <span v-else class="lock-note">尚未挑战</span>
              <span v-if="nextLevel?.lid === lv.lid" class="go-chip">开始挑战 <i aria-hidden="true">▸</i></span>
            </div>
          </div>
        </button>
      </article>
    </section>
    </div>
  </div>
</template>

<style scoped>
.level-list { max-width: var(--page-max); margin: 0 auto; padding: 18px 24px 50px; }
.level-sheet { padding: 20px 20px 24px; }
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
.order {
  position: absolute; bottom: 8px; left: 10px; font-family: var(--font-serif);
  display: inline-flex; align-items: baseline; gap: 5px;
  font-size: 22px; color: #fff; text-shadow: 0 1px 4px rgba(0,0,0,.5); line-height: 1;
}
.order small { font-family: var(--font-sans); font-size: 9px; letter-spacing: 2px; opacity: .85; font-weight: 600; }
.card-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 10px; padding-top: 9px; border-top: 1px dashed rgba(160, 192, 232, .2); }
.best-score { font-size: 11.5px; color: #9db1cf; }
.best-score b { color: #ffd166; font-family: var(--font-serif); font-size: 13px; }
.lock-note { font-size: 11.5px; color: #7f93b3; }
.go-chip {
  display: inline-flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 600; color: #241705;
  background: linear-gradient(180deg, #ffe39a, #ffd166 62%, #eab54a); border-radius: 999px; padding: 3px 11px;
  box-shadow: 0 3px 12px rgba(255, 190, 70, .3);
}
.go-chip i { font-style: normal; animation: goNudge 1.1s ease-in-out infinite; }
@keyframes goNudge { 0%, 100% { transform: translateX(0); } 50% { transform: translateX(3px); } }
.level-card.is-next { animation: nextBreath 2.6s ease-in-out infinite; }
@keyframes nextBreath {
  0%, 100% { box-shadow: 0 0 0 2px rgba(255, 209, 102, .18), 0 10px 24px rgba(0, 0, 0, .35); }
  50% { box-shadow: 0 0 0 5px rgba(255, 209, 102, .1), 0 10px 30px rgba(255, 190, 70, .2); }
}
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

@media (max-width: 640px) {
  .level-list { padding: 12px 12px 44px; }
  .level-sheet { padding: 14px 12px 16px; }
  .level-grid { gap: 14px; }
}
</style>

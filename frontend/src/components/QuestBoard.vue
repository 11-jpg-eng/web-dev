<script setup>
import { computed, ref } from 'vue'
import { useGameJourney, cheerFor } from '@/composables/useGameJourney'
import CollectionDrawer from '@/components/CollectionDrawer.vue'

/**
 * 闯关任务板 · 给关卡列表页一个明确的“下一步”
 * ------------------------------------------------------------------
 * 三个作用：今日目标（每天回来有理由）、继续闯关按钮（降低选择成本）、
 * 成就徽章（把进度变成看得见的收获）。只读进度，不改任何关卡数据。
 */
const props = defineProps({
  lessons: { type: Array, default: () => [] },
  progress: { type: Object, default: () => ({}) },
  completedCount: { type: Number, default: 0 },
  totalStars: { type: Number, default: 0 }
})
const emit = defineEmits(['enter'])

const { todayCount, streak, badgesFor, nextLevelFor, cardCount, collection } = useGameJourney()

const next = computed(() => nextLevelFor(props.lessons, props.progress))
const nextIndex = computed(() => props.lessons.findIndex((l) => l.lid === next.value?.lid))
const badges = computed(() => badgesFor(props.progress, props.completedCount, props.totalStars))
const unlockedBadges = computed(() => badges.value.filter((b) => b.unlocked).length)
const goalDone = computed(() => Math.min(1, todayCount.value))
const encouragement = computed(() => cheerFor(props.completedCount + streak.value))
const showCollection = ref(false)

/** 已解锁的关卡里随机抽一关，给“今天不知道画什么”一个惊喜 */
function unlockedList() {
  return props.lessons.filter((l, i) => i === 0 || props.progress[props.lessons[i - 1].lid]?.completed)
}
const drawCandidates = computed(() => {
  const all = unlockedList()
  const fresh = all.filter((l) => !props.progress[l.lid]?.completed)
  return fresh.length ? fresh : all
})
function drawLevel() {
  const list = drawCandidates.value
  if (!list.length) return
  const pick = list[Math.floor(Math.random() * list.length)]
  emit('enter', pick.lid)
}

function enterNext() {
  if (next.value) emit('enter', next.value.lid)
}
</script>

<template>
  <section class="quest-board" aria-label="今日闯关任务">
    <div class="qb-main">
      <div class="qb-eyebrow">今日修行 · 每天一点进步</div>
      <h2>{{ next ? '今天这一笔，从这里开始' : '全部通关，随时回来复习' }}</h2>
      <p class="qb-lead">{{ encouragement }}</p>

      <div class="qb-goal">
        <div class="qb-goal-line">
          <span>今日目标：完成 1 关</span>
          <b>{{ goalDone }} / 1</b>
        </div>
        <div class="qb-goal-bar"><i :style="{ width: (goalDone * 100) + '%' }"></i></div>
        <span class="qb-goal-note">{{ goalDone ? '今天的份额完成啦，想再闯一关也可以' : '只花几分钟，走完笔法四幕并亲手试出这一笔就算完成' }}</span>
      </div>

      <button v-if="next" type="button" class="qb-cta" @click="enterNext">
        <span class="qb-cta-arrow">→</span>
        <span class="qb-cta-text">
          <b>{{ nextIndex === 0 ? '从第 1 关开始' : `继续第 ${nextIndex + 1} 关` }}</b>
          <small>{{ next.title }} · {{ next.painter }}</small>
        </span>
        <span class="qb-cta-tag">约 3 分钟</span>
      </button>
      <div v-else class="qb-all-done">31 关已全部走完 · 可回到任意关卡刷新星级</div>
      <button v-if="drawCandidates.length" type="button" class="qb-draw" @click="drawLevel">
        不知道闯哪一关？<b>随机抽一关 →</b>
      </button>
    </div>

    <aside class="qb-side">
      <div class="qb-streak">
        <span class="qb-streak-mark">日</span>
        <div>
          <b>{{ streak }} 天</b>
          <small>连续练习</small>
        </div>
      </div>
      <div class="qb-badges-head">
        <span>成就徽章</span>
        <em>{{ unlockedBadges }}/{{ badges.length }}</em>
      </div>
      <div class="qb-badges">
        <div
          v-for="b in badges" :key="b.id"
          class="qb-badge"
          :class="{ on: b.unlocked }"
          :title="`${b.name} · ${b.desc}`"
        >
          <span class="qb-badge-mark">{{ b.mark }}</span>
          <span class="qb-badge-name">{{ b.name }}</span>
        </div>
      </div>
      <button type="button" class="qb-collect" @click="showCollection = true">
        <span>笔法图鉴 <b>{{ cardCount }}/8</b></span>
        <span>我的画廊 <b>{{ collection.arts?.length || 0 }}</b></span>
        <em>查看收藏 →</em>
      </button>
    </aside>

    <CollectionDrawer :open="showCollection" @close="showCollection = false" />
  </section>
</template>

<style scoped>
.quest-board {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 250px;
  gap: 26px;
  align-items: center;
  background: linear-gradient(120deg, #fbf6ee 0%, #f6efe2 100%);
  border: 1px solid #e7dcc4;
  border-radius: var(--radius-lg);
  padding: 22px 26px;
  margin-bottom: 26px;
  text-align: left;
}
.qb-eyebrow { display: inline-block; font-size: 11px; letter-spacing: 2px; color: #a8791f; font-weight: 600; }
.qb-main h2 { font-family: var(--font-serif); font-size: 24px; color: var(--color-ink); margin: 6px 0 4px; }
.qb-lead { font-size: 13px; color: var(--color-ink-light); margin: 0 0 14px; }
.qb-goal-line { display: flex; justify-content: space-between; align-items: center; font-size: 12px; color: var(--color-ink-light); margin-bottom: 6px; }
.qb-goal-line b { color: var(--color-accent); font-size: 13px; }
.qb-goal-bar { height: 7px; background: #e9dfcc; border-radius: 999px; overflow: hidden; }
.qb-goal-bar i { display: block; height: 100%; background: var(--color-accent); border-radius: 999px; transition: width .45s ease; }
.qb-goal-note { display: block; font-size: 11px; color: var(--color-muted); margin-top: 6px; }

.qb-cta {
  display: flex; align-items: center; gap: 12px;
  width: 100%; margin-top: 16px; padding: 11px 16px;
  border: 0; border-radius: var(--radius-md);
  background: var(--color-accent); color: #fff;
  cursor: pointer; text-align: left;
  box-shadow: 0 6px 18px rgba(140,75,62,.18);
  transition: transform .18s, box-shadow .18s;
}
.qb-cta:hover { transform: translateY(-2px); box-shadow: 0 10px 24px rgba(140,75,62,.25); }
.qb-cta-arrow { flex: 0 0 auto; width: 30px; height: 30px; border-radius: 50%; background: rgba(255,255,255,.2); display: grid; place-items: center; font-size: 17px; }
.qb-cta-text { flex: 1; min-width: 0; }
.qb-cta-text b { display: block; font-family: var(--font-serif); font-size: 15px; }
.qb-cta-text small { display: block; font-size: 11px; opacity: .85; margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.qb-cta-tag { flex: 0 0 auto; font-size: 11px; border: 1px solid rgba(255,255,255,.5); border-radius: 999px; padding: 3px 9px; }
.qb-all-done { margin-top: 16px; padding: 12px 16px; border: 1px dashed #c9bb9f; border-radius: var(--radius-md); font-size: 13px; color: var(--color-accent); }
.qb-draw { display: inline-flex; align-items: center; gap: 8px; margin: 10px 0 0; padding: 0; border: 0; background: transparent; color: var(--color-muted); font-size: 11px; cursor: pointer; }
.qb-draw b { color: var(--color-accent); font-weight: 600; }
.qb-draw:hover b { text-decoration: underline; }

.qb-side { border-left: 1px dashed #d9cbb0; padding-left: 24px; }
.qb-streak { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; }
.qb-streak-mark { width: 36px; height: 36px; border-radius: 50%; background: #fff; border: 1px solid #d9cbb0; display: grid; place-items: center; font-family: var(--font-serif); color: #a8791f; font-size: 16px; }
.qb-streak b { display: block; font-family: var(--font-serif); font-size: 18px; color: var(--color-ink); }
.qb-streak small { font-size: 11px; color: var(--color-muted); }
.qb-badges-head { display: flex; justify-content: space-between; font-size: 12px; color: var(--color-ink-light); margin-bottom: 8px; }
.qb-badges-head em { font-style: normal; color: var(--color-accent); }
.qb-badges { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.qb-badge { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 8px 2px; border: 1px dashed #d9cbb0; border-radius: var(--radius-sm); background: rgba(255,255,255,.5); opacity: .5; transition: all .2s; }
.qb-badge.on { opacity: 1; border-style: solid; border-color: #c8912a; background: #fffdf7; }
.qb-badge-mark { width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; font-family: var(--font-serif); font-size: 13px; color: #8a7c63; border: 1px solid #d9cbb0; }
.qb-badge.on .qb-badge-mark { color: #fff; background: #c8912a; border-color: #c8912a; }
.qb-badge-name { font-size: 10px; color: var(--color-ink-light); white-space: nowrap; }
.qb-collect { display: grid; grid-template-columns: 1fr 1fr; gap: 2px 8px; width: 100%; margin-top: 12px; padding: 9px 12px; border: 1px solid #d9cbb0; border-radius: var(--radius-sm); background: rgba(255,255,255,.7); cursor: pointer; text-align: left; }
.qb-collect span { font-size: 11px; color: var(--color-ink-light); }
.qb-collect b { color: var(--color-accent); }
.qb-collect em { grid-column: 1 / -1; font-style: normal; font-size: 11px; color: var(--color-accent); margin-top: 3px; }
.qb-collect:hover { border-color: var(--color-accent); }

@media (max-width: 820px) {
  .quest-board { grid-template-columns: 1fr; gap: 18px; padding: 18px; }
  .qb-side { border-left: 0; border-top: 1px dashed #d9cbb0; padding-left: 0; padding-top: 16px; }
}
</style>

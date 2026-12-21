<script setup>
import { computed } from 'vue'

/**
 * 闯关进度环 · 把“三个小目标”压成一条
 * ------------------------------------------------------------------
 * 中间是完成度圆环，旁边三个可点的小标记（题 / 眼 / 笔），
 * 点击即跳到对应学习环节。比原来的大卡片更省空间，也更有游戏感。
 */
const props = defineProps({
  goals: { type: Array, default: () => [] },
  doneCount: { type: Number, default: 0 }
})
const emit = defineEmits(['jump'])

const radius = 25
const circumference = 2 * Math.PI * radius
const ratio = computed(() => props.goals.length ? props.doneCount / props.goals.length : 0)
const offset = computed(() => circumference * (1 - ratio.value))
</script>

<template>
  <div class="goal-ring" aria-label="本关小目标进度">
    <div class="gr-circle">
      <svg viewBox="0 0 60 60" aria-hidden="true">
        <circle class="gr-bg" cx="30" cy="30" :r="radius" />
        <circle class="gr-fg" cx="30" cy="30" :r="radius" :stroke-dasharray="circumference" :stroke-dashoffset="offset" />
      </svg>
      <div class="gr-center"><b>{{ doneCount }}/{{ goals.length }}</b><small>小目标</small></div>
    </div>
    <div class="gr-items">
      <button
        v-for="(g, i) in goals" :key="g.key"
        type="button" class="gr-item" :class="{ done: g.done }"
        :title="g.hint" @click="emit('jump', i)"
      >
        <span class="gr-mark">{{ g.mark }}</span>
        <b>{{ g.label }}</b>
      </button>
    </div>
  </div>
</template>

<style scoped>
.goal-ring { display: flex; align-items: center; gap: 18px; max-width: 760px; margin: 0 auto 14px; padding: 10px 18px; background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md); }
.gr-circle { position: relative; flex: 0 0 60px; width: 60px; height: 60px; }
.gr-circle svg { width: 60px; height: 60px; transform: rotate(-90deg); }
.gr-bg { fill: none; stroke: #ece7db; stroke-width: 5; }
.gr-fg { fill: none; stroke: var(--color-accent); stroke-width: 5; stroke-linecap: round; transition: stroke-dashoffset .4s ease; }
.gr-center { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.gr-center b { font-family: var(--font-serif); font-size: 15px; color: var(--color-accent); line-height: 1; }
.gr-center small { font-size: 9px; color: var(--color-muted); margin-top: 2px; }
.gr-items { flex: 1; display: flex; gap: 10px; min-width: 0; }
.gr-item { flex: 1; display: flex; align-items: center; gap: 8px; min-width: 0; padding: 8px 10px; border: 1px dashed var(--color-line); border-radius: var(--radius-sm); background: var(--color-paper); cursor: pointer; text-align: left; }
.gr-item.done { border-style: solid; border-color: #9dbb9d; background: #eef5ee; }
.gr-mark { flex: 0 0 auto; width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; font-family: var(--font-serif); font-size: 12px; color: var(--color-muted); background: var(--color-card); border: 1px solid var(--color-line); }
.gr-item.done .gr-mark { background: #4a7a4a; border-color: #4a7a4a; color: #fff; }
.gr-item b { font-size: 12px; color: var(--color-ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.gr-item.done b { color: #3d6b3d; }

@media (max-width: 640px) {
  .goal-ring { flex-direction: column; align-items: stretch; gap: 10px; }
  .gr-circle { margin: 0 auto; }
  .gr-items { flex-wrap: wrap; }
}
</style>

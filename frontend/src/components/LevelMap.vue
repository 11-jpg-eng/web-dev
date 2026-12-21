<script setup>
import { computed } from 'vue'

/**
 * 闯关路线图 · 一条看得见的进度
 * ------------------------------------------------------------------
 * 替代原先的数字统计块：只显示当前进度附近的一小段关卡节点，
 * 已通关打勾、当前关高亮、未解锁灰显，点节点直接进关。
 * 只读数据，不改关卡顺序与判分。
 */
const props = defineProps({
  lessons: { type: Array, default: () => [] },
  progress: { type: Object, default: () => ({}) }
})
const emit = defineEmits(['enter'])

const currentIndex = computed(() => {
  const i = props.lessons.findIndex((l) => !props.progress[l.lid]?.completed)
  return i === -1 ? Math.max(0, props.lessons.length - 1) : i
})

const visible = computed(() => {
  const size = Math.min(8, props.lessons.length)
  const start = Math.max(0, Math.min(currentIndex.value - 2, props.lessons.length - size))
  return props.lessons.slice(start, start + size)
})

function statusOf(lv) {
  const i = props.lessons.findIndex((l) => l.lid === lv.lid)
  if (props.progress[lv.lid]?.completed) return 'done'
  if (i === currentIndex.value) return 'current'
  if (i > 0 && !props.progress[props.lessons[i - 1].lid]?.completed) return 'locked'
  return 'ready'
}

function shortTitle(lv) {
  return (lv.title || '').split('·')[0].replace(/图$/, '').slice(0, 5)
}
</script>

<template>
  <section v-if="visible.length" class="level-map" aria-label="闯关路线">
    <div class="lm-head">
      <b>闯关路线</b>
      <span>点节点直接进关 · 绿点已通关，红点正在进行</span>
    </div>
    <div class="lm-track">
      <template v-for="(lv, i) in visible" :key="lv.lid">
        <button
          type="button"
          class="lm-node"
          :class="statusOf(lv)"
          :disabled="statusOf(lv) === 'locked'"
          :title="lv.title"
          @click="emit('enter', lv.lid)"
        >
          <span class="lm-dot">{{ statusOf(lv) === 'done' ? '✓' : i + 1 }}</span>
          <small>{{ shortTitle(lv) }}</small>
        </button>
        <span v-if="i < visible.length - 1" class="lm-line" :class="{ done: statusOf(visible[i + 1]) === 'done' }"></span>
      </template>
    </div>
  </section>
</template>

<style scoped>
.level-map { background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: 13px 18px 15px; margin-bottom: 20px; }
.lm-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 12px; }
.lm-head b { font-family: var(--font-serif); font-size: 14px; color: var(--color-ink); }
.lm-head span { font-size: 11px; color: var(--color-muted); }
.lm-track { display: flex; align-items: flex-start; justify-content: space-between; gap: 0; }
.lm-node { flex: 0 0 auto; width: 58px; border: 0; background: transparent; padding: 0; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 5px; }
.lm-node:disabled { cursor: not-allowed; }
.lm-dot { width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; font-size: 12px; font-family: var(--font-serif); background: var(--color-card); border: 2px solid var(--color-line); color: var(--color-muted); transition: all .2s; }
.lm-node:hover:not(:disabled) .lm-dot { border-color: var(--color-accent); }
.lm-node.done .lm-dot { background: #4a7a4a; border-color: #4a7a4a; color: #fff; }
.lm-node.current .lm-dot { background: var(--color-accent); border-color: var(--color-accent); color: #fff; box-shadow: 0 0 0 4px rgba(140,75,62,.14); transform: scale(1.12); }
.lm-node.locked .lm-dot { opacity: .5; }
.lm-node small { font-size: 10px; color: var(--color-ink-light); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
.lm-node.current small { color: var(--color-accent); font-weight: 600; }
.lm-line { flex: 1; height: 2px; background: var(--color-line); margin: 15px 2px 0; min-width: 8px; }
.lm-line.done { background: #9dbb9d; }

@media (max-width: 640px) {
  .lm-track { overflow-x: auto; padding-bottom: 6px; }
  .lm-node { width: 50px; }
  .lm-head span { display: none; }
}
</style>

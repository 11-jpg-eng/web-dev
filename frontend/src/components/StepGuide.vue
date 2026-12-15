<script setup>
/**
 * StepGuide —— 分步教学引导
 * 展示一幅画作的临摹步骤；current 为当前步骤索引，可点击切换。
 */
import { INKS, BRUSHES } from '@/data/pixelWorks'

const props = defineProps({
  steps: { type: Array, required: true },
  current: { type: Number, default: 0 }
})
const emit = defineEmits(['update:current'])

const inkMap = Object.fromEntries(INKS.map((i) => [i.key, i]))
const brushMap = Object.fromEntries(BRUSHES.map((b) => [b.key, b]))

function inkColor(key) {
  return inkMap[key]?.color || 'transparent'
}
function glyph(key) {
  return brushMap[key]?.glyph || ''
}
</script>

<template>
  <ol class="step-guide">
    <li
      v-for="(step, i) in steps"
      :key="i"
      class="step"
      :class="{ active: i === current, done: i < current }"
    >
      <button type="button" class="step-btn" @click="emit('update:current', i)">
        <span class="dot">{{ i < current ? '✓' : i + 1 }}</span>
        <span class="body">
          <span class="title-row">
            <b class="title">{{ step.title }}</b>
            <span v-if="step.ink" class="ink-chip" :style="{ background: inkColor(step.ink) }" :title="inkMap[step.ink]?.name"></span>
            <span v-if="step.brush && step.brush !== 'blank'" class="brush-chip" :title="brushMap[step.brush]?.name">{{ glyph(step.brush) }}</span>
          </span>
          <span class="text">{{ step.text }}</span>
        </span>
      </button>
    </li>
  </ol>
</template>

<style scoped>
.step-guide {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.step-btn {
  width: 100%;
  display: flex;
  align-items: flex-start;
  gap: 11px;
  padding: 10px 12px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: transparent;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.15s ease, background 0.15s ease;
}
.step-btn:hover { border-color: var(--color-accent); }
.step.active .step-btn {
  border-color: var(--color-accent);
  background: #f7eee9;
}
.step.done .step-btn { background: #f7f4ee; }
.dot {
  flex: none;
  width: 22px;
  height: 22px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: var(--color-line);
  color: var(--color-ink-light);
  font-size: 12px;
  font-weight: 700;
}
.step.active .dot { background: var(--color-accent); color: #fff; }
.step.done .dot { background: #6f8c6f; color: #fff; }
.body { flex: 1; min-width: 0; }
.title-row { display: flex; align-items: center; gap: 7px; }
.title {
  font-family: var(--font-serif);
  font-size: 14px;
  color: var(--color-ink);
}
.ink-chip {
  width: 13px;
  height: 13px;
  border-radius: 50%;
  border: 1px solid rgba(31, 35, 40, 0.2);
}
.brush-chip { font-size: 13px; color: var(--color-accent); }
.text {
  display: block;
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.7;
  color: var(--color-ink-light);
}
</style>

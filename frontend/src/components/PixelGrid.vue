<script setup>
/**
 * PixelGrid —— 像素拼豆网格画板
 * 每个格子记录 { ink, brush }：墨阶(1-5) + 图式笔刷(cun/dian/ran/blank)
 * 支持点击/拖拽连续涂色；临摹模式以半透明底稿(target)作对照。
 */
import { computed, ref, onBeforeUnmount } from 'vue'
import { INKS, BRUSHES } from '@/data/pixelWorks'

const props = defineProps({
  cells: { type: Array, required: true },
  target: { type: Array, default: () => [] },
  ink: { type: String, default: '3' },
  brush: { type: String, default: 'cun' },
  showGuide: { type: Boolean, default: true },
  readonly: { type: Boolean, default: false }
})
const emit = defineEmits(['paint'])

const rows = computed(() => props.cells.length)
const cols = computed(() => props.cells[0]?.length || 0)

const inkMap = computed(() => Object.fromEntries(INKS.map((i) => [i.key, i])))
const brushMap = computed(() => Object.fromEntries(BRUSHES.map((b) => [b.key, b])))

function inkColor(key) {
  return inkMap.value[key]?.color || 'transparent'
}
function glyph(key) {
  return brushMap.value[key]?.glyph || ''
}
function cellTitle(r, c) {
  const cell = props.cells[r]?.[c]
  const t = props.target[r]?.[c]
  const cur = cell?.ink ? `${inkMap.value[cell.ink]?.name || cell.ink}` : '未上色'
  return `第${r + 1}行 第${c + 1}列 · 当前:${cur}${t ? ` · 参考:${inkMap.value[String(t)]?.name || t}` : ''}`
}

const painting = ref(false)
function press(r, c) {
  if (props.readonly) return
  painting.value = true
  emit('paint', r, c)
}
function enter(r, c) {
  if (props.readonly || !painting.value) return
  emit('paint', r, c)
}
function release() { painting.value = false }
onBeforeUnmount(release)
</script>

<template>
  <div class="pixel-grid" :class="{ readonly }" @pointerup="release" @pointerleave="release">
    <div
      class="grid"
      :style="{ gridTemplateColumns: `repeat(${cols}, 1fr)` }"
      role="grid"
      aria-label="像素拼豆画板"
    >
      <template v-for="(row, r) in cells" :key="r">
        <div
          v-for="(cell, c) in row"
          :key="c"
          class="cell"
          :class="['b-' + (cell?.brush || 'none'), { filled: !!cell?.ink }]"
          :style="{ '--ink': cell?.ink ? inkColor(String(cell.ink)) : 'transparent' }"
          :title="cellTitle(r, c)"
          role="gridcell"
          @pointerdown.prevent="press(r, c)"
          @pointerenter="enter(r, c)"
        >
          <!-- 已上色：墨色底 + 图式纹理符号 -->
          <template v-if="cell?.ink">
            <span class="tex" aria-hidden="true">{{ glyph(cell.brush) }}</span>
          </template>
          <!-- 空 + 显示底稿：目标墨阶的淡色提示点 -->
          <span
            v-else-if="showGuide && target[r]?.[c]"
            class="guide"
            :style="{ background: inkColor(String(target[r][c])) }"
            aria-hidden="true"
          ></span>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.pixel-grid {
  width: 100%;
  user-select: none;
  touch-action: none;
}
.grid {
  display: grid;
  gap: 2px;
  padding: 10px;
  background: #efe7d8;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  box-shadow: inset 0 2px 10px rgba(31, 35, 40, 0.06);
}
.cell {
  position: relative;
  aspect-ratio: 1;
  display: grid;
  place-items: center;
  background: var(--color-card);
  border: 1px solid rgba(31, 35, 40, 0.07);
  border-radius: 3px;
  cursor: crosshair;
  overflow: hidden;
  transition: background 0.12s ease;
}
.cell.filled {
  background: var(--ink);
  border-color: rgba(31, 35, 40, 0.18);
}
.guide {
  width: 46%;
  height: 46%;
  border-radius: 50%;
  opacity: 0.28;
}
.tex {
  font-size: clamp(8px, 1.4vw, 14px);
  line-height: 1;
  color: rgba(255, 253, 249, 0.72);
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);
  font-weight: 700;
}
.cell.b-blank .tex { color: var(--color-accent); }
.cell.b-ran.tex { color: rgba(255, 253, 249, 0.5); }
.readonly .cell { cursor: default; }
</style>

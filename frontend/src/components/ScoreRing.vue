<script setup>
/**
 * ScoreRing —— 评分环
 * SVG 圆环展示总匹配度，中心显示分数，下方列出形似分与笔墨分。
 */
import { computed } from 'vue'

const props = defineProps({
  total: { type: Number, default: 0 },
  shape: { type: Number, default: 0 },
  brush: { type: Number, default: 0 },
  filled: { type: Number, default: 0 }
})

const R = 52
const CIRC = 2 * Math.PI * R
const dash = computed(() => {
  const v = Math.max(0, Math.min(100, props.total))
  return `${(v / 100) * CIRC} ${CIRC}`
})
const grade = computed(() => {
  const v = props.total
  if (v >= 90) return { label: '神品', color: '#8c4b3e' }
  if (v >= 75) return { label: '妙品', color: '#a06a3c' }
  if (v >= 60) return { label: '能品', color: '#7a7f5a' }
  if (v > 0) return { label: '习作', color: '#6b7c8c' }
  return { label: '未落笔', color: '#b0a99a' }
})
</script>

<template>
  <div class="score-ring">
    <div class="ring-wrap">
      <svg viewBox="0 0 120 120" role="img" :aria-label="`匹配度 ${total} 分`">
        <circle class="track" cx="60" cy="60" :r="R" />
        <circle
          class="value"
          cx="60" cy="60" :r="R"
          :stroke="grade.color"
          :stroke-dasharray="dash"
          transform="rotate(-90 60 60)"
        />
      </svg>
      <div class="center">
        <strong :style="{ color: grade.color }">{{ total }}</strong>
        <span class="unit">分</span>
        <span class="grade" :style="{ color: grade.color }">{{ grade.label }}</span>
      </div>
    </div>
    <div class="breakdown">
      <div class="row"><span>形似（墨阶）</span><b>{{ shape }}</b></div>
      <div class="bar"><i :style="{ width: shape + '%' }"></i></div>
      <div class="row"><span>笔墨（图式）</span><b>{{ brush }}</b></div>
      <div class="bar b"><i :style="{ width: brush + '%' }"></i></div>
      <p class="hint">已涂 {{ filled }} 格 · 形似看墨阶深浅，笔墨看图式笔刷是否对路</p>
    </div>
  </div>
</template>

<style scoped>
.score-ring {
  display: flex;
  align-items: center;
  gap: 22px;
  flex-wrap: wrap;
}
.ring-wrap {
  position: relative;
  width: 120px;
  height: 120px;
  flex: none;
}
svg { width: 100%; height: 100%; }
.track {
  fill: none;
  stroke: var(--color-line);
  stroke-width: 9;
}
.value {
  fill: none;
  stroke-width: 9;
  stroke-linecap: round;
  transition: stroke-dasharray 0.5s ease, stroke 0.3s ease;
}
.center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  line-height: 1;
}
.center strong { font-size: 30px; font-weight: 700; }
.unit { font-size: 11px; color: var(--color-muted); margin-top: 2px; }
.grade {
  margin-top: 5px;
  font-family: var(--font-serif);
  font-size: 12px;
  font-weight: 600;
}
.breakdown { flex: 1; min-width: 180px; }
.row {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: var(--color-ink-light);
  margin-bottom: 4px;
}
.row b { color: var(--color-accent); font-variant-numeric: tabular-nums; }
.bar {
  height: 6px;
  border-radius: 999px;
  background: var(--color-line);
  overflow: hidden;
  margin-bottom: 10px;
}
.bar i {
  display: block;
  height: 100%;
  background: var(--color-accent);
  transition: width 0.5s ease;
}
.bar.b i { background: #7a7f5a; }
.hint {
  margin: 2px 0 0;
  font-size: 11px;
  line-height: 1.6;
  color: var(--color-muted);
}
</style>

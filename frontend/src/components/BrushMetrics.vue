<script setup>
import { computed } from 'vue'

/**
 * 笔墨图式数据可视化：把三个量化指标（线条疏密 / 点簇密度 / 留白比例）
 * 以指标条 + 三角雷达图的形式直观呈现。
 */
const props = defineProps({
  density: { type: [String, Number], default: 0 },
  dots: { type: [String, Number], default: 0 },
  whitespace: { type: [String, Number], default: 0 }
})

function val(v) {
  const n = Number(v)
  return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0
}

const metrics = computed(() => [
  { key: 'line', label: '线条疏密', value: val(props.density), hint: '笔画排布的密集程度' },
  { key: 'dot', label: '点簇密度', value: val(props.dots), hint: '苔点聚集的疏密' },
  { key: 'blank', label: '留白比例', value: val(props.whitespace), hint: '画面空白所占比例' }
])

// 三角雷达图：中心 (90,90)，半径 66，三个轴 -90° / 30° / 150°
const CX = 90
const CY = 90
const R = 66
function point(index, ratio) {
  const angle = ((-90 + index * 120) * Math.PI) / 180
  return {
    x: CX + R * ratio * Math.cos(angle),
    y: CY + R * ratio * Math.sin(angle)
  }
}
const gridLevels = [0.33, 0.66, 1]
function gridPoints(ratio) {
  return [0, 1, 2].map((i) => {
    const p = point(i, ratio)
    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`
  }).join(' ')
}
const dataPoints = computed(() =>
  metrics.value.map((m, i) => {
    const p = point(i, m.value / 100)
    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`
  }).join(' ')
)
const axisEnds = computed(() => [0, 1, 2].map((i) => point(i, 1)))
</script>

<template>
  <section class="metrics" aria-label="图式量化指标">
    <header class="metrics-head">
      <h3>图式量化分析</h3>
      <span class="badge">数据可视化</span>
    </header>

    <div class="metrics-body">
      <ul class="bars">
        <li v-for="m in metrics" :key="m.key" class="bar-row">
          <div class="bar-label">
            <span>{{ m.label }}</span>
            <strong>{{ m.value }}%</strong>
          </div>
          <div class="bar-track" role="meter" :aria-valuenow="m.value" aria-valuemin="0" aria-valuemax="100" :aria-label="m.label">
            <span class="bar-fill" :class="'fill-' + m.key" :style="{ width: m.value + '%' }"></span>
          </div>
          <p class="bar-hint">{{ m.hint }}</p>
        </li>
      </ul>

      <div class="radar-wrap">
        <svg viewBox="0 0 180 180" class="radar" role="img" aria-label="线条疏密、点簇密度、留白比例三角雷达图">
          <polygon
            v-for="lv in gridLevels"
            :key="lv"
            :points="gridPoints(lv)"
            class="radar-grid"
          />
          <line
            v-for="(end, i) in axisEnds"
            :key="'axis' + i"
            :x1="CX" :y1="CY"
            :x2="end.x" :y2="end.y"
            class="radar-axis"
          />
          <polygon :points="dataPoints" class="radar-data" />
          <circle
            v-for="(m, i) in metrics"
            :key="'pt' + m.key"
            :cx="point(i, m.value / 100).x"
            :cy="point(i, m.value / 100).y"
            r="3.5"
            class="radar-dot"
          />
          <text :x="point(0, 1.18).x" :y="point(0, 1.18).y" class="radar-label" text-anchor="middle">线</text>
          <text :x="point(1, 1.18).x" :y="point(1, 1.18).y" class="radar-label" text-anchor="middle">点</text>
          <text :x="point(2, 1.18).x" :y="point(2, 1.18).y" class="radar-label" text-anchor="middle">白</text>
        </svg>
        <p class="radar-caption">三项指标分布</p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.metrics {
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-card);
  padding: 18px 20px;
}

.metrics-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.metrics-head h3 {
  font-family: var(--font-serif);
  font-size: 15px;
  color: var(--color-accent);
  margin: 0;
  padding-left: 10px;
  border-left: 2px solid var(--color-accent);
}

.badge {
  font-size: 11px;
  color: var(--color-muted);
  border: 1px solid var(--color-line);
  border-radius: 999px;
  padding: 2px 10px;
}

.metrics-body {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 180px;
  gap: 24px;
  align-items: center;
}

.bars {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.bar-label {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  font-size: 13px;
  color: var(--color-ink-light);
  margin-bottom: 6px;
}

.bar-label strong {
  font-size: 15px;
  color: var(--color-ink);
  font-variant-numeric: tabular-nums;
}

.bar-track {
  height: 8px;
  border-radius: 999px;
  background: var(--color-line);
  overflow: hidden;
}

.bar-fill {
  display: block;
  height: 100%;
  border-radius: 999px;
  transition: width 0.6s cubic-bezier(0.22, 1, 0.36, 1);
}

.fill-line { background: linear-gradient(90deg, #5b6672, #1f2328); }
.fill-dot { background: linear-gradient(90deg, #a8795f, #8c4b3e); }
.fill-blank { background: linear-gradient(90deg, #cfc8b8, #9a917f); }

.bar-hint {
  margin: 5px 0 0;
  font-size: 11px;
  color: var(--color-muted);
}

.radar-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.radar {
  width: 100%;
  max-width: 180px;
  height: auto;
}

.radar-grid {
  fill: none;
  stroke: var(--color-line);
  stroke-width: 1;
}

.radar-axis {
  stroke: var(--color-line);
  stroke-width: 1;
}

.radar-data {
  fill: rgba(140, 75, 62, 0.22);
  stroke: var(--color-accent);
  stroke-width: 2;
  stroke-linejoin: round;
  transition: all 0.5s ease;
}

.radar-dot {
  fill: var(--color-accent);
}

.radar-label {
  font-size: 12px;
  fill: var(--color-ink-light);
  font-family: var(--font-serif);
}

.radar-caption {
  margin: 4px 0 0;
  font-size: 11px;
  color: var(--color-muted);
}

@media (max-width: 900px) {
  .metrics-body {
    grid-template-columns: 1fr;
    gap: 18px;
  }
  .radar {
    max-width: 200px;
  }
}
</style>

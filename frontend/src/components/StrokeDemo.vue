<script setup>
import { computed, ref } from 'vue'

/**
 * 运笔动画演示 · 闯关学作画增强
 * ------------------------------------------------------------------
 * 用 SVG stroke-dashoffset 动画，把当前步骤的用笔（中锋/侧锋/点苔等）
 * 直观地“写”一遍：起笔 → 行笔 → 收笔，轨迹与阶段标注同步高亮。
 * 纯展示组件，不依赖队友文件。
 */
const props = defineProps({
  brush: { type: String, default: '中锋' },
  stepTitle: { type: String, default: '' }
})

const playing = ref(true)
const playKey = ref(0)

// 按用笔关键词匹配一种演示轨迹
const stroke = computed(() => {
  const b = props.brush || ''
  if (b.includes('点') || b.includes('苔') || b.includes('厾')) {
    return { kind: 'dot', label: '点苔', d: 'M20,44 q6,-16 14,-2 M52,50 q7,-20 16,-3 M86,40 q6,-14 13,-1 M118,52 q7,-18 15,-2', phases: ['垂直落笔', '聚散点厾', '浓墨提神'] }
  }
  if (b.includes('皴') || b.includes('擦')) {
    return { kind: 'cun', label: '皴法', d: 'M16,52 L34,34 L30,58 L50,36 L48,60 L70,38 L66,60 L90,36 L86,58 L112,40', phases: ['中锋勾骨', '侧锋擦皴', '淡墨叠层'] }
  }
  if (b.includes('渲染') || b.includes('染') || b.includes('积') || b.includes('水')) {
    return { kind: 'wash', label: '渲染', d: 'M14,50 q30,-22 60,-8 q30,14 54,-6', phases: ['淡墨铺底', '层层积染', '水痕衔接'] }
  }
  if (b.includes('侧') || b.includes('扫') || b.includes('撇') || b.includes('阔')) {
    return { kind: 'side', label: '侧锋', d: 'M16,54 q40,-26 78,-14 q24,8 34,-6', phases: ['侧卧笔毫', '横向扫刷', '提笔收势'] }
  }
  if (b.includes('浓') || b.includes('重') || b.includes('泼')) {
    return { kind: 'ink', label: '浓墨', d: 'M18,52 q34,4 68,-6 q24,-8 38,2', phases: ['饱蘸浓墨', '重笔压下', '聚气成形'] }
  }
  if (b.includes('勾') || b.includes('勒') || b.includes('线') || b.includes('书')) {
    return { kind: 'line', label: '勾勒', d: 'M16,52 C40,20 66,66 92,38 C108,24 120,44 132,34', phases: ['以线立形', '骨法用笔', '随形转折'] }
  }
  if (b.includes('留白') || b.includes('白')) {
    return { kind: 'blank', label: '留白', d: 'M16,52 h110', phases: ['计白当黑', '惜墨如金', '以无胜有'] }
  }
  // 默认中锋：一笔居中挺拔的长线
  return { kind: 'center', label: '中锋', d: 'M22,58 C40,54 44,30 62,26 C78,22 82,46 100,42 C114,39 118,24 130,20', phases: ['藏锋起笔', '笔锋居中行', '回锋收笔'] }
})

const strokeWidth = computed(() => {
  const k = stroke.value.kind
  if (k === 'side' || k === 'ink') return 9
  if (k === 'cun') return 5
  if (k === 'wash') return 11
  if (k === 'dot') return 7
  return 5
})

const strokeColor = computed(() => (stroke.value.kind === 'blank' ? '#c9bda6' : '#26292c'))

function replay() {
  playKey.value += 1
  playing.value = true
}
</script>

<template>
  <div class="stroke-demo">
    <div class="sd-head">
      <span class="sd-badge">运笔演示</span>
      <b>{{ stroke.label }}</b>
      <button type="button" class="replay" @click="replay" title="重播运笔动画">↻ 重播</button>
    </div>
    <svg viewBox="0 0 148 76" class="sd-svg" role="img" :aria-label="`${stroke.label}运笔动画`">
      <rect x="0" y="0" width="148" height="76" rx="4" fill="#faf6ee" />
      <line x1="0" y1="38" x2="148" y2="38" stroke="#e7dcc4" stroke-dasharray="3 4" />
      <line x1="74" y1="0" x2="74" y2="76" stroke="#e7dcc4" stroke-dasharray="3 4" />
      <path
        :key="playKey"
        :d="stroke.d"
        fill="none"
        :stroke="strokeColor"
        :stroke-width="strokeWidth"
        stroke-linecap="round"
        stroke-linejoin="round"
        :opacity="stroke.kind === 'wash' ? 0.55 : 0.9"
        class="animate-stroke"
      />
      <circle cx="16" cy="52" r="3" fill="#a83b2f" opacity="0.75" />
    </svg>
    <ol class="phase-flow">
      <li v-for="(p, i) in stroke.phases" :key="p">
        <span class="pn">{{ i + 1 }}</span>{{ p }}
      </li>
    </ol>
    <p v-if="stepTitle" class="sd-for">对应步骤：{{ stepTitle }}</p>
  </div>
</template>

<style scoped>
.stroke-demo { background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: 12px 14px; margin-bottom: 16px; }
.sd-head { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.sd-badge { font-size: 11px; color: #fff; background: var(--color-accent); border-radius: 999px; padding: 2px 9px; }
.sd-head b { font-family: var(--font-serif); font-size: 14px; color: var(--color-ink); }
.replay { margin-left: auto; border: 1px solid var(--color-line); background: var(--color-card); color: var(--color-ink-light); border-radius: var(--radius-sm); font-size: 11px; padding: 3px 9px; cursor: pointer; }
.replay:hover { border-color: var(--color-accent); color: var(--color-accent); }
.sd-svg { display: block; width: 100%; max-width: 260px; margin: 0 auto 8px; }
.animate-stroke { stroke-dasharray: 320; stroke-dashoffset: 320; animation: write 2.6s ease-in-out infinite; }
@keyframes write {
  0% { stroke-dashoffset: 320; }
  60% { stroke-dashoffset: 0; }
  85% { stroke-dashoffset: 0; opacity: .9; }
  100% { stroke-dashoffset: 0; opacity: .35; }
}
.phase-flow { list-style: none; display: flex; justify-content: space-between; gap: 4px; padding: 0; margin: 0; }
.phase-flow li { flex: 1; text-align: center; font-size: 11px; color: var(--color-ink-light); }
.phase-flow .pn { display: inline-grid; place-items: center; width: 15px; height: 15px; border-radius: 50%; background: #faf3e2; color: var(--color-accent); font-size: 10px; margin-right: 3px; }
.sd-for { font-size: 11px; color: var(--color-muted); margin: 8px 0 0; text-align: center; }
</style>

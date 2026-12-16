<script setup>
import { ref } from 'vue'
import PracticeCanvas from '@/components/PracticeCanvas.vue'
import BrushCompose from '@/components/BrushCompose.vue'

/**
 * 多模式画板 · 闯关分步学画创新（"画板加多种模式" + "手势/拖拽画画"）
 * ------------------------------------------------------------------
 * 三种画画方式自由切换：
 *   ① 自由笔墨：队友的宣纸画板（中锋/侧锋/点苔/橡皮，手势拖拽画画）
 *   ② 图式拼画：选笔墨图式点一下生成笔画，可拖动（BrushCompose）
 *   ③ 描红引导：半透明名作/演示图作底稿，在其上自由落笔描摹
 * 本组件只做模式切换与描红底稿，不改队友 PracticeCanvas 文件。
 */
const props = defineProps({
  category: { type: String, default: '花鸟' },
  guideSrc: { type: String, default: '' },
  guideKind: { type: String, default: 'bamboo' },
  seed: { type: [String, Number], default: 15 }
})

const mode = ref('free') // free | compose | trace
const composeRef = ref(null)
const guideOpacity = ref(0.28)

const MODES = [
  { key: 'free', label: '自由笔墨', hint: '像拿毛笔在宣纸上画' },
  { key: 'compose', label: '图式拼画', hint: '选图式点一下成画' },
  { key: 'trace', label: '描红引导', hint: '照着半透明底稿描' }
]

/** 供作品保存组件取当前图式拼画的 SVG */
function getSvgForSave() {
  return composeRef.value?.exportSvg?.() || ''
}
defineExpose({ getSvgForSave, mode })
</script>

<template>
  <div class="ink-modes">
    <div class="im-tabs" role="tablist">
      <button
        v-for="m in MODES" :key="m.key" type="button" role="tab"
        :class="{ on: mode === m.key }" :aria-selected="mode === m.key"
        @click="mode = m.key"
      >{{ m.label }}</button>
    </div>
    <p class="im-hint">{{ MODES.find((m) => m.key === mode)?.hint }}</p>

    <div v-if="mode === 'free'" class="im-pane">
      <PracticeCanvas :category="category" />
    </div>

    <div v-else-if="mode === 'compose'" class="im-pane">
      <BrushCompose ref="composeRef" :seed="seed" />
    </div>

    <div v-else class="im-pane trace-pane">
      <div class="tp-guide">
        <img v-if="guideSrc" :src="guideSrc" alt="描红底稿" :style="{ opacity: guideOpacity }" />
        <div v-else class="tp-placeholder">本关暂无名作底图，可用自由笔墨练习</div>
      </div>
      <label class="tp-slider">
        底稿透明度 <input type="range" min="0.1" max="0.7" step="0.05" v-model.number="guideOpacity" />
      </label>
      <PracticeCanvas :category="category" />
      <p class="tp-note">先看清底稿的笔墨走向，再在下方画板描摹；透明度可调，越描越熟。</p>
    </div>
  </div>
</template>

<style scoped>
.ink-modes { margin-top: 4px; }
.im-tabs { display: flex; gap: 6px; border-bottom: 1px solid var(--color-line); margin-bottom: 8px; }
.im-tabs button { border: 0; border-bottom: 2px solid transparent; background: transparent; color: var(--color-muted); padding: 8px 14px; font-size: 12px; cursor: pointer; font-family: var(--font-serif); }
.im-tabs button.on { color: var(--color-accent); border-bottom-color: var(--color-accent); font-weight: 600; }
.im-hint { font-size: 11px; color: var(--color-muted); margin: 0 0 12px; }
.im-pane { min-height: 40px; }
.trace-pane { background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: 12px; }
.tp-guide { width: 100%; aspect-ratio: 4/3; border: 1px dashed var(--color-line); border-radius: var(--radius-sm); display: grid; place-items: center; overflow: hidden; margin-bottom: 8px; background: #fff; }
.tp-guide img { width: 100%; height: 100%; object-fit: contain; }
.tp-placeholder { font-size: 12px; color: var(--color-muted); }
.tp-slider { display: flex; align-items: center; gap: 8px; font-size: 11px; color: var(--color-ink-light); margin-bottom: 10px; }
.tp-slider input { flex: 1; }
.tp-note { font-size: 11px; color: var(--color-muted); line-height: 1.6; margin: 10px 0 0; }
</style>

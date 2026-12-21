<script setup>
import { computed, ref, watch } from 'vue'

/**
 * 步骤排序挑战 · 闯关分步学画创新
 * ------------------------------------------------------------------
 * 把课程 10 步打乱，学员用「点击两块交换」或拖拽排出正确的作画顺序。
 * 提交后逐位对比，给出顺序正确数与连贯度反馈；结果交给 LevelStudio 汇总判分。
 * 只读接收 steps 数组，不修改队友的课程数据。
 */
const props = defineProps({
  steps: { type: Array, default: () => [] },
  seed: { type: [String, Number], default: 15 }
})
const emit = defineEmits(['result'])

const slots = ref([]) // 当前排列：每项是 { idx, label }，idx 为原始正确序号
const pickedPos = ref(null)
const submitted = ref(false)
const dragFrom = ref(null)
const round = ref(0) // 重排轮次：让“再排一次”每次是不同的顺序

function shuffled(list, seed) {
  const arr = list.map((s, i) => ({ idx: i, label: s.label || s.title || `第${i + 1}步` }))
  let h = Number(seed) || 15
  const rnd = () => { h = (h * 9301 + 49297) % 233280; return h / 233280 }
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  // 防止洗牌后恰好就是正序
  if (arr.every((x, i) => x.idx === i) && arr.length > 1) {
    ;[arr[0], arr[arr.length - 1]] = [arr[arr.length - 1], arr[0]]
  }
  return arr
}

function reset(changeRound = false) {
  if (changeRound) round.value += 1
  slots.value = shuffled(props.steps, Number(props.seed) + round.value * 37)
  pickedPos.value = null
  submitted.value = false
  dragFrom.value = null
}
reset()
watch(() => [props.seed, props.steps.length], () => reset(false))
function reshuffle() { reset(true) }

function tap(pos) {
  if (submitted.value) return
  if (pickedPos.value === null) { pickedPos.value = pos; return }
  if (pickedPos.value === pos) { pickedPos.value = null; return }
  swap(pickedPos.value, pos)
  pickedPos.value = null
}
function swap(a, b) {
  const arr = [...slots.value]
  ;[arr[a], arr[b]] = [arr[b], arr[a]]
  slots.value = arr
}
function onDrop(pos) {
  if (submitted.value || dragFrom.value === null) return
  if (dragFrom.value !== pos) swap(dragFrom.value, pos)
  dragFrom.value = null
}

const correctCount = computed(() => slots.value.reduce((n, x, i) => n + (x.idx === i ? 1 : 0), 0))
// 连贯度：相邻两步在原序列中是否连续（衡量作画流程理解）
const adjacency = computed(() => {
  let ok = 0
  for (let i = 0; i < slots.value.length - 1; i++) {
    if (slots.value[i + 1].idx === slots.value[i].idx + 1) ok++
  }
  return ok
})
const resultInfo = computed(() => ({
  count: slots.value.length,
  correct: correctCount.value,
  adjacency: adjacency.value
}))

function submit() {
  if (submitted.value) return
  submitted.value = true
  emit('result', resultInfo.value)
}
</script>

<template>
  <div v-if="steps.length" class="order-game">
    <div class="og-head">
      <span class="og-badge">流程挑战</span>
      <b>把 {{ steps.length }} 步按作画顺序排好</b>
      <span class="og-tip">点两块交换，或拖动卡片</span>
    </div>

    <div class="og-grid">
      <div
        v-for="(s, i) in slots" :key="s.idx"
        class="og-slot"
        :class="{
          picked: pickedPos === i,
          right: submitted && s.idx === i,
          wrong: submitted && s.idx !== i
        }"
        draggable="!submitted"
        @dragstart="dragFrom = i"
        @dragover.prevent
        @drop="onDrop(i)"
        @click="tap(i)"
      >
        <span class="og-no">{{ i + 1 }}</span>
        <span class="og-label">{{ s.label }}</span>
        <span v-if="submitted" class="og-mark">{{ s.idx === i ? '✓' : '→' + (s.idx + 1) }}</span>
      </div>
    </div>

    <div class="og-foot">
      <template v-if="!submitted">
        <button type="button" class="og-btn ghost" @click="reshuffle">重新打乱</button>
        <button type="button" class="og-btn primary" @click="submit">提交排序</button>
      </template>
      <template v-else>
        <span class="og-score">顺序正确 {{ correctCount }}/{{ steps.length }} · 连贯 {{ adjacency }}/{{ Math.max(0, steps.length - 1) }}</span>
        <button type="button" class="og-btn ghost" @click="reshuffle">再排一次</button>
      </template>
    </div>
    <p v-if="submitted" class="og-fb">
      {{ correctCount === steps.length ? '完整还原了作画流程，笔路清晰！' :
         correctCount >= steps.length / 2 ? '大体的作画顺序对了，再留意几步的先后。' :
         '作画讲究先勾后染、由远及近，对照左侧点阵再排一次。' }}
    </p>
    <div v-if="submitted && adjacency >= 1" class="og-combo">
      <span class="og-combo-mark">{{ adjacency >= 3 ? '连' : '顺' }}</span>
      {{ adjacency >= 3 ? `连对 ${adjacency} 步！笔势一路顺下来，很有画画的感觉。` : `有 ${adjacency} 处衔接对了，顺序感正在建立。` }}
    </div>
  </div>
</template>

<style scoped>
.order-game { background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: 14px 16px; margin-bottom: 16px; }
.og-head { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; flex-wrap: wrap; }
.og-badge { font-size: 11px; color: #fff; background: #4a6b8a; border-radius: 999px; padding: 2px 9px; }
.og-head b { font-family: var(--font-serif); font-size: 14px; color: var(--color-ink); }
.og-tip { margin-left: auto; font-size: 11px; color: var(--color-muted); }
.og-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.og-slot { display: flex; align-items: center; gap: 8px; border: 1px solid var(--color-line); background: var(--color-paper); border-radius: var(--radius-sm); padding: 8px 10px; cursor: grab; user-select: none; transition: all .15s; }
.og-slot:hover { border-color: var(--color-accent); }
.og-slot.picked { border-color: var(--color-accent); box-shadow: 0 0 0 2px rgba(140,75,62,.18); background: #faf3e2; }
.og-slot.right { border-color: #4a7a4a; background: #eef5ee; }
.og-slot.wrong { border-color: #d8b4ae; background: #fdf4f2; }
.og-no { flex: 0 0 auto; width: 20px; height: 20px; border-radius: 50%; background: var(--color-accent); color: #fff; display: grid; place-items: center; font-size: 11px; }
.og-label { font-size: 12px; color: var(--color-ink-light); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.og-mark { margin-left: auto; flex: 0 0 auto; font-size: 11px; color: var(--color-accent); }
.og-foot { display: flex; align-items: center; gap: 10px; margin-top: 12px; flex-wrap: wrap; }
.og-btn { border-radius: var(--radius-sm); padding: 7px 16px; font-size: 12px; cursor: pointer; }
.og-btn.ghost { border: 1px solid var(--color-line); background: var(--color-card); color: var(--color-ink-light); }
.og-btn.primary { border: 0; background: var(--color-accent); color: #fff; }
.og-score { font-size: 12px; color: var(--color-accent); font-weight: 600; }
.og-fb { font-size: 12px; color: var(--color-ink-light); line-height: 1.6; margin: 10px 0 0; }
.og-combo { display: flex; align-items: center; gap: 8px; margin-top: 10px; padding: 8px 12px; border-radius: var(--radius-sm); background: #fbf3e2; border: 1px solid #e7d3a8; font-size: 12px; color: #a8791f; }
.og-combo-mark { flex: 0 0 auto; width: 22px; height: 22px; border-radius: 6px; background: #b07d2b; color: #fff; display: grid; place-items: center; font-family: var(--font-serif); font-weight: 700; }
@media (max-width: 560px) { .og-grid { grid-template-columns: 1fr; } }
</style>

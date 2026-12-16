<script setup>
import { computed, ref, watch } from 'vue'

/**
 * 每步理解小测 · 闯关分步学画创新
 * ------------------------------------------------------------------
 * 学完一步演示后，弹出「这一步主要用什么笔法」小测：
 *  - 从当前步骤的 brush 描述推断正确笔法（复用 BRUSH_LESSON）
 *  - 答对：显示解析并解锁「下一步」；答错：给提示，可重试
 *  - 累计答对步数，交给 LevelStudio 汇总进判分
 * 纯前端组件，不依赖队友文件。
 */
const props = defineProps({
  brush: { type: String, default: '' },
  stepLabel: { type: String, default: '' },
  stepNo: { type: Number, default: 1 }
})
const emit = defineEmits(['solved'])

const ALL = [
  { code: 'Z', name: '中锋', keys: ['中锋', '挺', '竿', '骨', '线', '书'] },
  { code: 'C', name: '侧锋', keys: ['侧锋', '侧', '撇', '扫', '阔'] },
  { code: 'N', name: '皴法', keys: ['皴', '擦', '肌理', '山石'] },
  { code: 'D', name: '点苔', keys: ['点', '苔', '厾'] },
  { code: 'R', name: '渲染', keys: ['渲染', '染', '积', '水', '烟', '淡墨'] },
  { code: 'M', name: '浓墨', keys: ['浓墨', '重墨', '泼', '重笔'] },
  { code: 'G', name: '勾勒', keys: ['勾', '勒', '轮廓'] },
  { code: 'L', name: '留白', keys: ['留白', '空白', '计白'] }
]

// 从用笔描述推断本步笔法 code（取匹配关键词最多者）
function detectCode(brush) {
  const b = brush || ''
  let best = null
  let bestScore = 0
  for (const item of ALL) {
    const score = item.keys.reduce((n, k) => n + (b.includes(k) ? 1 : 0), 0)
    if (score > bestScore) { bestScore = score; best = item.code }
  }
  return best || 'Z'
}

const correctCode = computed(() => detectCode(props.brush))
const correctName = computed(() => ALL.find((i) => i.code === correctCode.value)?.name || '中锋')

// 选项：正确笔法 + 3 个干扰项，按步号稳定打乱
const options = computed(() => {
  const pool = ALL.filter((i) => i.code !== correctCode.value)
  const seed = props.stepNo || 1
  const picked = []
  for (let k = 0; k < 3; k++) picked.push(pool[(seed * 7 + k * 3 + k) % pool.length])
  // 去重
  const uniq = []
  for (const p of picked) if (!uniq.find((u) => u.code === p.code)) uniq.push(p)
  while (uniq.length < 3) {
    const cand = pool.find((p) => !uniq.find((u) => u.code === p.code))
    if (!cand) break
    uniq.push(cand)
  }
  const list = [...uniq, ALL.find((i) => i.code === correctCode.value)]
  // 稳定洗牌
  for (let i = list.length - 1; i > 0; i--) {
    const j = (seed * 13 + i * 5) % (i + 1)
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return list
})

const picked = ref(null)
const solved = ref(false)
const wrong = ref(false)

watch(() => props.stepNo, () => {
  picked.value = null
  solved.value = false
  wrong.value = false
})

function choose(item) {
  if (solved.value) return
  picked.value = item.code
  if (item.code === correctCode.value) {
    solved.value = true
    wrong.value = false
    emit('solved', { stepNo: props.stepNo, correct: true, code: item.code })
  } else {
    wrong.value = true
    emit('solved', { stepNo: props.stepNo, correct: false, code: item.code })
  }
}
</script>

<template>
  <div class="mini-quiz" :class="{ solved, wrong }">
    <div class="mq-head">
      <span class="mq-badge">理解小测</span>
      <b>第 {{ stepNo }} 步「{{ stepLabel }}」主要用什么笔法？</b>
    </div>
    <div class="mq-options">
      <button
        v-for="(o, i) in options" :key="o.code"
        type="button" class="mq-opt"
        :class="{ right: solved && o.code === correctCode, mine: picked === o.code && !solved }"
        :disabled="solved"
        @click="choose(o)"
      >{{ String.fromCharCode(65 + i) }}. {{ o.name }}</button>
    </div>
    <p v-if="wrong" class="mq-fb bad">再想想：看运笔演示里笔锋是居中、侧卧还是点厾？答对即可解锁下一步。</p>
    <p v-else-if="solved" class="mq-fb ok">✓ 答对了！这一步用的是「{{ correctName }}」，可以继续下一步。</p>
    <p v-else class="mq-fb hint">答对后解锁下一步（也可跳过本题继续）。</p>
  </div>
</template>

<style scoped>
.mini-quiz { background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: 12px 16px; margin-bottom: 16px; }
.mini-quiz.solved { border-color: #9dbb9d; background: #f6faf6; }
.mq-head { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; flex-wrap: wrap; }
.mq-badge { font-size: 11px; color: #fff; background: #b07d2b; border-radius: 999px; padding: 2px 9px; }
.mq-head b { font-family: var(--font-serif); font-size: 14px; color: var(--color-ink); }
.mq-options { display: flex; flex-wrap: wrap; gap: 8px; }
.mq-opt { border: 1px solid var(--color-line); background: var(--color-paper); color: var(--color-ink-light); border-radius: var(--radius-sm); padding: 6px 12px; font-size: 12px; cursor: pointer; }
.mq-opt:hover:not(:disabled) { border-color: var(--color-accent); color: var(--color-accent); }
.mq-opt.mine { border-color: #c0392b; color: #c0392b; background: #fdf0ee; }
.mq-opt.right { border-color: #4a7a4a; color: #3d6b3d; background: #eef5ee; cursor: default; }
.mq-fb { font-size: 12px; line-height: 1.6; margin: 10px 0 0; }
.mq-fb.bad { color: #c0392b; }
.mq-fb.ok { color: #3d6b3d; }
.mq-fb.hint { color: var(--color-muted); }
</style>

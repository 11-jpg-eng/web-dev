<script setup>
import { computed, ref, watch } from 'vue'

/**
 * 闯关趣味知识问答 · 课前小测组件
 * ------------------------------------------------------------------
 * 进入临摹前，先答与本关画家/作品相关的趣味题：逐题作答、即时反馈、
 * 显示解析，答完给出成绩。全部答对可获「满卷聪慧」奖励标记。
 * 纯展示 + 本地交互，成绩通过 finish 事件抛给关卡页保存。
 */
const props = defineProps({
  quiz: { type: Object, default: null },
  lid: { type: [String, Number], default: '' }
})
const emit = defineEmits(['finish'])

const idx = ref(0)             // 当前题号
const picked = ref(-1)         // 本题所选选项
const answers = ref([])        // 每题的作答记录 { picked, correct }
const finished = ref(false)

const questions = computed(() => props.quiz?.questions || [])
const current = computed(() => questions.value[idx.value] || null)
const answered = computed(() => picked.value >= 0)
const correctCount = computed(() => answers.value.filter((a) => a.correct).length)
const allRight = computed(() => finished.value && correctCount.value === questions.value.length && questions.value.length > 0)

// 切换关卡时重置作答状态
watch(() => props.lid, () => reset())

function choose(optionIndex) {
  if (answered.value || !current.value) return
  picked.value = optionIndex
  const correct = optionIndex === current.value.answer
  answers.value = [...answers.value, { picked: optionIndex, correct }]
}

function next() {
  if (!answered.value) return
  if (idx.value < questions.value.length - 1) {
    idx.value += 1
    picked.value = -1
  } else {
    finished.value = true
    emit('finish', {
      lid: props.lid,
      correct: correctCount.value,
      total: questions.value.length,
      allRight: allRight.value
    })
  }
}

function reset() {
  idx.value = 0
  picked.value = -1
  answers.value = []
  finished.value = false
}

defineExpose({ reset })
</script>

<template>
  <div v-if="quiz" class="quiz-wrap">
    <div class="quiz-head">
      <span class="quiz-badge">课前小测</span>
      <h2>先懂画，再动笔</h2>
      <p class="quiz-lead">关于「{{ quiz.painter }}」的 3 个小知识，点一下就知道答案，猜错也能学到东西</p>
    </div>

    <details class="quiz-story">
      <summary>点开看画家故事（答题有提示）</summary>
      <p><b>画家其人</b> {{ quiz.painterFact }}</p>
      <p><b>名作背后</b> {{ quiz.workFact }}</p>
    </details>

    <template v-if="!finished">
      <div v-if="current" class="quiz-q">
        <div class="q-progress">
          <span>第 {{ idx + 1 }} / {{ questions.length }} 题 · 点一下试试，错了也没关系</span>
          <span class="q-progress-bar"><i :style="{ width: (((idx + (answered ? 1 : 0)) / questions.length) * 100) + '%' }"></i></span>
        </div>
        <h3 class="q-title">{{ current.q }}</h3>
        <div class="q-options">
          <button
            v-for="(opt, i) in current.options" :key="i"
            type="button"
            class="q-option"
            :class="{
              picked: picked === i,
              right: answered && i === current.answer,
              wrong: answered && picked === i && i !== current.answer
            }"
            @click="choose(i)"
          >
            <span class="opt-key">{{ 'ABCD'[i] }}</span>
            <span class="opt-text">{{ opt }}</span>
            <span v-if="answered && i === current.answer" class="opt-mark">✓</span>
            <span v-else-if="answered && picked === i" class="opt-mark">✕</span>
          </button>
        </div>
        <div v-if="answered" class="q-explain" :class="{ ok: picked === current.answer }">
          <b>{{ picked === current.answer ? '答对了！' : '差一点：' }}</b>{{ current.explain }}
        </div>
        <div class="q-foot">
          <span class="score-now">已答对 {{ correctCount }} 题</span>
          <button type="button" class="btn next" :disabled="!answered" @click="next">
            {{ idx < questions.length - 1 ? '下一题 →' : '完成小测 →' }}
          </button>
        </div>
      </div>
    </template>

    <div v-else class="quiz-done">
      <div class="done-icon">{{ allRight ? '★' : '✓' }}</div>
      <h3>{{ allRight ? '满卷聪慧！' : '小测完成' }}</h3>
      <p class="done-score">答对 <b>{{ correctCount }}</b> / {{ questions.length }} 题</p>
      <p class="done-tip">
        {{ allRight
          ? '画家与作品的典故都掌握了，带着这份理解去闯笔法关吧！'
          : '再看一眼上面的画家故事与解析，会让你更懂这幅画。' }}
      </p>
      <slot name="after"></slot>
    </div>
  </div>
</template>

<style scoped>
.quiz-wrap { background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: 22px 26px; margin-bottom: 22px; }
.quiz-head { text-align: center; margin-bottom: 16px; }
.quiz-badge { display: inline-block; font-size: 12px; color: var(--color-accent); border: 1px solid var(--color-accent); border-radius: 999px; padding: 2px 12px; margin-bottom: 8px; }
.quiz-head h2 { font-family: var(--font-serif); font-size: 22px; margin: 0 0 6px; color: var(--color-ink); }
.quiz-lead { margin: 0; font-size: 13px; color: var(--color-muted); }
.quiz-story { background: #faf6ee; border: 1px solid #e7dcc4; border-radius: var(--radius-sm); padding: 10px 16px; margin-bottom: 18px; }
.quiz-story summary { cursor: pointer; font-size: 13px; color: var(--color-accent); font-family: var(--font-serif); padding: 2px 0; }
.quiz-story[open] summary { margin-bottom: 10px; border-bottom: 1px dashed #e7dcc4; padding-bottom: 8px; }
.quiz-story p { margin: 0 0 8px; font-size: 13px; line-height: 1.75; color: var(--color-ink-light); }
.quiz-story p:last-child { margin-bottom: 0; }
.quiz-story b { color: var(--color-accent); font-family: var(--font-serif); margin-right: 6px; }

.q-progress { font-size: 12px; color: var(--color-muted); margin-bottom: 12px; }
.q-progress-bar { display: block; height: 5px; background: #ece7db; border-radius: 999px; margin-top: 6px; overflow: hidden; }
.q-progress-bar i { display: block; height: 100%; background: var(--color-accent); border-radius: 999px; transition: width .3s ease; }
.q-title { font-size: 16px; font-family: var(--font-serif); margin: 0 0 14px; color: var(--color-ink); }
.q-options { display: grid; gap: 9px; }
.q-option { display: flex; align-items: center; gap: 10px; text-align: left; padding: 10px 14px; border: 1px solid var(--color-line); border-radius: var(--radius-sm); background: var(--color-card); cursor: pointer; color: var(--color-ink); font-size: 14px; transition: border-color .15s, background .15s; }
.q-option:hover:not(.picked) { border-color: var(--color-accent); }
.q-option.picked { border-color: var(--color-accent); background: #fbf5f0; }
.opt-key { flex: 0 0 auto; width: 22px; height: 22px; border-radius: 50%; border: 1px solid var(--color-line); display: flex; align-items: center; justify-content: center; font-size: 12px; color: var(--color-muted); }
.q-option.picked .opt-key { background: var(--color-accent); color: #fff; border-color: var(--color-accent); }
.opt-text { flex: 1; }
.opt-mark { font-weight: 700; }
.q-option.right { border-color: #4a7a4a; background: #eef5ee; }
.q-option.right .opt-key { background: #4a7a4a; color: #fff; border-color: #4a7a4a; }
.q-option.right .opt-mark { color: #4a7a4a; }
.q-option.wrong { border-color: var(--color-danger); background: #fbeeee; }
.q-option.wrong .opt-key { background: var(--color-danger); color: #fff; border-color: var(--color-danger); }
.q-option.wrong .opt-mark { color: var(--color-danger); }
.q-explain { margin-top: 12px; font-size: 13px; line-height: 1.7; color: var(--color-ink-light); background: #fbeeee; border-radius: var(--radius-sm); padding: 10px 14px; }
.q-explain.ok { background: #eef5ee; }
.q-explain b { color: var(--color-ink); }
.q-foot { display: flex; align-items: center; justify-content: space-between; margin-top: 16px; }
.score-now { font-size: 12px; color: var(--color-muted); }
.btn.next { border: 0; background: var(--color-accent); color: #fff; border-radius: var(--radius-sm); padding: 9px 22px; font-size: 14px; cursor: pointer; }
.btn.next:disabled { opacity: .45; cursor: not-allowed; }

.quiz-done { text-align: center; padding: 8px 0 4px; }
.done-icon { width: 54px; height: 54px; margin: 0 auto 10px; border-radius: 50%; background: #eef5ee; color: #4a7a4a; display: flex; align-items: center; justify-content: center; font-size: 26px; }
.quiz-done h3 { font-family: var(--font-serif); font-size: 20px; margin: 0 0 6px; }
.done-score { font-size: 14px; color: var(--color-ink-light); margin: 0 0 6px; }
.done-score b { font-size: 20px; color: var(--color-accent); font-family: var(--font-serif); }
.done-tip { font-size: 13px; color: var(--color-muted); margin: 0 auto 4px; max-width: 460px; line-height: 1.7; }
</style>

<script setup>
import { computed, ref, watch } from 'vue'
import { buildQuizPool, sampleQuestions } from '@/data/galleryQuiz'

/**
 * 画家与作品 · 趣味问答
 * 基于 painter / painting 关联数据动态出题，逐题作答、即时解析、成绩结算与错题回顾。
 */
const props = defineProps({
  visible: { type: Boolean, default: false },
  painters: { type: Array, default: () => [] },
  paintings: { type: Array, default: () => [] }
})
const emit = defineEmits(['close'])

const COUNT = 10
const pool = ref([])
const questions = ref([])
const idx = ref(0)
const picked = ref(-1)
const records = ref([]) // { q, picked, correct, answer, explain }
const started = ref(false)

const current = computed(() => questions.value[idx.value] || null)
const answered = computed(() => picked.value >= 0)
const correctCount = computed(() => records.value.filter((r) => r.correct).length)
const finished = computed(() => started.value && idx.value >= questions.value.length)
const wrongList = computed(() => records.value.filter((r) => !r.correct))
const score = computed(() => Math.round((correctCount.value / Math.max(questions.value.length, 1)) * 100))
const rank = computed(() => {
  if (score.value === 100) return '画史通'
  if (score.value >= 80) return '丹青妙手'
  if (score.value >= 60) return '赏画行家'
  return '初入画门'
})

function startNew() {
  pool.value = buildQuizPool(props.painters, props.paintings)
  questions.value = sampleQuestions(pool.value, COUNT)
  idx.value = 0
  picked.value = -1
  records.value = []
  started.value = true
}

watch(() => props.visible, (v) => {
  if (v) startNew()
  else started.value = false
})

function choose(i) {
  if (answered.value || !current.value) return
  picked.value = i
  const q = current.value
  records.value = [...records.value, {
    q: q.q,
    picked: i,
    correct: i === q.answer,
    answer: q.answer,
    options: q.options,
    explain: q.explain
  }]
}

function next() {
  if (!answered.value) return
  if (idx.value < questions.value.length - 1) {
    idx.value += 1
    picked.value = -1
  }
}
</script>

<template>
  <Teleport to="body">
    <div v-if="visible" class="gq-mask" @click.self="emit('close')">
      <section class="gq-panel" role="dialog" aria-modal="true" aria-label="画家与作品趣味问答">
        <header class="gq-head">
          <div>
            <span class="gq-badge">趣味问答</span>
            <h2>画家与作品 · 知识闯关</h2>
          </div>
          <button type="button" class="gq-close" aria-label="关闭" @click="emit('close')">✕</button>
        </header>

        <div v-if="!started || !questions.length" class="gq-intro">
          <p>从 64 位画家、60 幅传世作品里随机出 10 道题：看图认画、名作配对、朝代考考、题材辨识、画风找人，还有画史典故。</p>
          <button type="button" class="gq-btn primary" @click="startNew">开始答题 →</button>
        </div>

        <template v-else-if="!finished">
          <div class="gq-progress">
            <span>第 {{ idx + 1 }} / {{ questions.length }} 题 · {{ current.type }}</span>
            <span class="gq-bar"><i :style="{ width: (((idx + (answered ? 1 : 0)) / questions.length) * 100) + '%' }"></i></span>
          </div>

          <div class="gq-q">
            <figure v-if="current.image" class="gq-figure">
              <img :src="current.image" :alt="current.caption || '作品'" />
              <figcaption v-if="current.caption">{{ current.caption }}</figcaption>
            </figure>
            <h3>{{ current.q }}</h3>
            <div class="gq-options">
              <button
                v-for="(opt, i) in current.options" :key="i"
                type="button"
                class="gq-opt"
                :class="{
                  picked: picked === i,
                  right: answered && i === current.answer,
                  wrong: answered && picked === i && i !== current.answer
                }"
                @click="choose(i)"
              >
                <span class="gq-key">{{ 'ABCD'[i] }}</span>
                <span>{{ opt }}</span>
                <span v-if="answered && i === current.answer" class="gq-mark">✓</span>
                <span v-else-if="answered && picked === i" class="gq-mark">✕</span>
              </button>
            </div>
            <div v-if="answered" class="gq-explain" :class="{ ok: picked === current.answer }">
              <b>{{ picked === current.answer ? '答对了！' : '差一点：' }}</b>{{ current.explain }}
            </div>
          </div>

          <footer class="gq-foot">
            <span>已答对 <b>{{ correctCount }}</b> 题</span>
            <button type="button" class="gq-btn primary" :disabled="!answered" @click="next">
              {{ idx < questions.length - 1 ? '下一题 →' : '查看成绩 →' }}
            </button>
          </footer>
        </template>

        <div v-else class="gq-result">
          <div class="gq-score-ring">{{ score }}<small>分</small></div>
          <h3>{{ rank }}</h3>
          <p class="gq-score-line">答对 <b>{{ correctCount }}</b> / {{ questions.length }} 题</p>
          <div v-if="!wrongList.length" class="gq-perfect">全对！画家与作品都难不倒你 🎉</div>
          <div v-else class="gq-wrongs">
            <h4>错题回顾（{{ wrongList.length }} 题）</h4>
            <div v-for="(r, i) in wrongList" :key="i" class="gq-wrong">
              <p class="wq">{{ r.q }}</p>
              <p class="wa">正确答案：<b>{{ r.options[r.answer] }}</b></p>
              <p class="we">{{ r.explain }}</p>
            </div>
          </div>
          <div class="gq-actions">
            <button type="button" class="gq-btn primary" @click="startNew">再玩一轮（换题）</button>
            <button type="button" class="gq-btn" @click="emit('close')">返回赏析</button>
          </div>
        </div>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.gq-mask {
  position: fixed;
  inset: 0;
  z-index: 1000;
  background: rgba(31, 35, 40, 0.58);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.gq-panel {
  width: min(680px, 100%);
  max-height: 92vh;
  overflow-y: auto;
  background: var(--color-card);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-modal);
  padding: 24px 28px 26px;
}

.gq-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  border-bottom: 1px solid var(--color-line);
  padding-bottom: 14px;
  margin-bottom: 18px;
}

.gq-badge {
  display: inline-block;
  font-size: 11px;
  letter-spacing: 1px;
  color: #fff;
  background: var(--color-accent);
  border-radius: 999px;
  padding: 2px 10px;
  margin-bottom: 6px;
}

.gq-head h2 {
  font-family: var(--font-serif);
  font-size: 21px;
  margin: 0;
}

.gq-close {
  border: 0;
  background: transparent;
  color: var(--color-muted);
  font-size: 20px;
  cursor: pointer;
  line-height: 1;
  padding: 4px 6px;
}

.gq-close:hover { color: var(--color-ink); }

.gq-intro p {
  color: var(--color-ink-light);
  line-height: 1.9;
  font-size: 14px;
  margin: 0 0 20px;
}

.gq-progress {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  font-size: 12px;
  color: var(--color-muted);
  margin-bottom: 16px;
}

.gq-bar {
  flex: 1;
  max-width: 220px;
  height: 6px;
  background: var(--color-line);
  border-radius: 999px;
  overflow: hidden;
}

.gq-bar i {
  display: block;
  height: 100%;
  background: var(--color-accent);
  transition: width 0.25s ease;
}

.gq-figure {
  margin: 0 0 14px;
  text-align: center;
}

.gq-figure img {
  max-width: 100%;
  max-height: 230px;
  object-fit: contain;
  border: 6px solid #f0e9dc;
  border-radius: var(--radius-sm);
  background: #eee9df;
}

.gq-figure figcaption {
  font-size: 12px;
  color: var(--color-muted);
  margin-top: 6px;
}

.gq-q h3 {
  font-family: var(--font-serif);
  font-size: 18px;
  line-height: 1.6;
  margin: 0 0 16px;
}

.gq-options {
  display: grid;
  gap: 10px;
}

.gq-opt {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  text-align: left;
  padding: 11px 14px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-card);
  color: var(--color-ink);
  font-size: 14px;
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s;
}

.gq-opt:hover:not(:disabled) {
  border-color: var(--color-accent);
  background: #fbf6f0;
}

.gq-key {
  flex: none;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 1px solid var(--color-line);
  display: grid;
  place-items: center;
  font-size: 12px;
  color: var(--color-muted);
}

.gq-opt.right {
  border-color: #3f8a5b;
  background: #eef7f0;
}

.gq-opt.right .gq-key { background: #3f8a5b; color: #fff; border-color: #3f8a5b; }

.gq-opt.wrong {
  border-color: var(--color-danger);
  background: #fdf0ef;
}

.gq-opt.wrong .gq-key { background: var(--color-danger); color: #fff; border-color: var(--color-danger); }

.gq-mark { margin-left: auto; font-weight: 700; }

.gq-explain {
  margin-top: 14px;
  padding: 12px 14px;
  border-radius: var(--radius-md);
  background: #fdf0ef;
  border-left: 3px solid var(--color-danger);
  color: var(--color-ink-light);
  font-size: 13px;
  line-height: 1.8;
}

.gq-explain.ok {
  background: #eef7f0;
  border-left-color: #3f8a5b;
}

.gq-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px solid var(--color-line);
  font-size: 13px;
  color: var(--color-muted);
}

.gq-foot b { color: var(--color-accent); }

.gq-btn {
  border: 1px solid var(--color-line);
  background: var(--color-card);
  color: var(--color-ink);
  border-radius: var(--radius-md);
  padding: 9px 20px;
  font-size: 14px;
  cursor: pointer;
}

.gq-btn.primary {
  border-color: var(--color-accent);
  background: var(--color-accent);
  color: #fff;
}

.gq-btn:disabled { opacity: 0.45; cursor: not-allowed; }

.gq-result { text-align: center; }

.gq-score-ring {
  width: 108px;
  height: 108px;
  margin: 8px auto 12px;
  border-radius: 50%;
  border: 6px solid var(--color-accent);
  display: grid;
  place-items: center;
  font-family: var(--font-serif);
  font-size: 34px;
  color: var(--color-accent);
}

.gq-score-ring small { font-size: 13px; margin-left: 2px; }

.gq-result h3 {
  font-family: var(--font-serif);
  font-size: 24px;
  margin: 0 0 4px;
}

.gq-score-line { color: var(--color-muted); font-size: 14px; margin: 0 0 16px; }
.gq-score-line b { color: var(--color-accent); }

.gq-perfect {
  background: #eef7f0;
  color: #2d6b44;
  padding: 10px;
  border-radius: var(--radius-md);
  font-size: 14px;
  margin-bottom: 18px;
}

.gq-wrongs { text-align: left; margin-bottom: 18px; }

.gq-wrongs h4 {
  font-size: 14px;
  color: var(--color-accent);
  margin: 0 0 10px;
}

.gq-wrong {
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  padding: 10px 12px;
  margin-bottom: 8px;
  font-size: 13px;
  line-height: 1.7;
}

.gq-wrong .wq { margin: 0 0 4px; font-weight: 600; }
.gq-wrong .wa { margin: 0 0 4px; color: var(--color-accent); }
.gq-wrong .we { margin: 0; color: var(--color-muted); }

.gq-actions { display: flex; gap: 10px; justify-content: center; }

@media (max-width: 600px) {
  .gq-panel { padding: 18px 16px 20px; }
  .gq-head h2 { font-size: 18px; }
  .gq-q h3 { font-size: 16px; }
}
</style>

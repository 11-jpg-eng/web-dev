<script setup>
import { computed } from 'vue'
import { analyzeMastery } from '@/composables/usePaintingGame'
import { BRUSH_LESSON } from '@/data/levelQuiz'

/**
 * 图式进阶闯关 · 判分结果组件
 * 不止给分，还按"笔墨图式"做掌握度诊断：找出薄弱笔法并可一键回图式页复习，
 * 形成"练习 → 诊断 → 回炉 → 再闯关"的学习闭环（区别于单纯的像素拼豆评分）。
 */
const props = defineProps({
  result: { type: Object, required: true },
  lesson: { type: Object, default: null },
  playerGrid: { type: Object, default: () => ({}) },
  cells: { type: Array, default: () => [] },
  palette: { type: Array, default: () => [] },
  nextTitle: { type: String, default: '' },
  newCardCode: { type: String, default: '' }
})
const emit = defineEmits(['retry', 'list', 'brush', 'review', 'next'])

const newCard = computed(() => BRUSH_LESSON[props.newCardCode] || null)

const passed = () => props.result.stars > 0
const starList = [1, 2, 3]

const mastery = computed(() => analyzeMastery(props.playerGrid, props.cells))
const weakPatterns = computed(() => mastery.value.filter((m) => m.weak))
const tipByCode = computed(() => {
  const map = {}
  for (const p of props.palette) map[p.code] = p.tip
  return map
})

// 笔法四幕判分（quest 字段）
const isQuest = computed(() => !!props.result.quest)
// 学作画式判分（无 study 字段时为旧拼豆模式）
const isStudy = computed(() => !!props.result.study)

function comment() {
  const a = props.result.accuracy
  if (isQuest.value) {
    if (a >= 90) return '笔法来历、特点、亲手落墨、入画落款全都在行，这一笔你已经真正吃透了！'
    if (a >= 75) return '四幕都走通了，笔法也会用了；把试笔再写出「妙」就圆满了。'
    if (a >= 60) return '这一笔已经入门，回头再看看笔法来历与特点，下次更稳。'
    return '别急，先弄清这笔法怎么来的，再亲手试一笔，很快就能过关。'
  }
  if (isStudy.value) {
    if (a >= 90) return '十步画法都已学会，还在宣纸上亲自落笔练习，这幅名作的画法你已经掌握了！'
    if (a >= 75) return '画法已基本学全，再走到最后一步、在画板上多练几笔就更扎实了。'
    if (a >= 60) return '已经跟着演示学了不少步骤，建议看完全部十步并动手练一练。'
    return '别急，先把十步演示完整看一遍，再到宣纸画板上试着画几笔。'
  }
  if (a >= 90) return '笔墨图式掌握得非常扎实，几乎完整还原了名作图式构成！'
  if (a >= 75) return '图式判断很准确，再留意少数格子的笔墨选择就更完美了。'
  if (a >= 60) return '基本抓住了这幅作品的图式特征，继续练习会更熟练。'
  return '别灰心，先对照目标图看看每格对应的图式，再试一次。'
}
</script>

<template>
  <div class="result-overlay" role="dialog" aria-modal="true" aria-label="判分结果">
    <div class="result-panel">
      <button type="button" class="close-btn" @click="emit('list')" aria-label="关闭">✕</button>

      <div class="score-ring" :class="{ pass: passed() }">
        <span class="score-num">{{ result.accuracy }}</span>
        <span class="score-unit">分</span>
      </div>

      <h2 class="result-title">{{ passed() ? '闯关成功' : '再接再厉' }}</h2>
      <p class="result-sub">{{ lesson?.title || '本关' }} · {{ isQuest ? '笔法闯关完成度' : isStudy ? '学习完成度' : '图式匹配度' }}</p>

      <div class="stars" :aria-label="`${result.stars} 星`">
        <i v-for="s in starList" :key="s" :class="{ on: s <= result.stars }">★</i>
      </div>

      <p class="comment">{{ comment() }}</p>

      <div v-if="result.quiz" class="quiz-bonus">
        <span class="quiz-bonus-icon">{{ result.quiz.allRight ? '★' : '◆' }}</span>
        <span>课前小测 {{ result.quiz.correct }}/{{ result.quiz.total }} 正确{{ result.quiz.allRight ? ' · 满卷聪慧' : '' }}</span>
      </div>
      <div v-if="newCard" class="new-card">
        <span class="nc-mark">{{ newCardCode }}</span>
        <div class="nc-copy"><b>新笔法卡 · {{ newCard.name }}</b><small>{{ newCard.note }} 已收入笔法图鉴</small></div>
      </div>

      <!-- 笔法四幕：溯源 / 辨法 / 试笔 / 入画 明细 -->
      <div v-if="isQuest" class="study-breakdown quest-breakdown">
        <div class="study-line core">
          <span>溯源·来历</span>
          <span class="study-bar"><i :style="{ width: (result.quest.originScore / 20 * 100) + '%' }"></i></span>
          <em>+{{ result.quest.originScore }}</em>
        </div>
        <div class="study-line core">
          <span>辨法·特点</span>
          <span class="study-bar"><i :style="{ width: (result.quest.senseScore / 30 * 100) + '%' }"></i></span>
          <em>+{{ result.quest.senseScore }}</em>
        </div>
        <div class="study-line core">
          <span>试笔·落墨</span>
          <span class="study-bar"><i :style="{ width: (result.quest.strokeScore / 30 * 100) + '%' }"></i></span>
          <em>+{{ result.quest.strokeScore }}</em>
        </div>
        <div class="study-line extra">
          <span>入画·落款</span>
          <span class="study-bar"><i :style="{ width: (result.quest.applyScore / 20 * 100) + '%' }"></i></span>
          <em>+{{ result.quest.applyScore }}</em>
        </div>
        <p v-if="result.quest.badge" class="quest-badge-note">
          已得笔法印：<b>{{ result.quest.badge }}</b>
        </p>
      </div>

      <!-- 学作画式：学习完成度明细（核心 70 + 创新 30） -->
      <div v-else-if="isStudy" class="study-breakdown">
        <div class="study-line core">
          <span>分步演示</span>
          <span class="study-bar"><i :style="{ width: (result.study.demoScore / 40 * 100) + '%' }"></i></span>
          <em>+{{ result.study.demoScore }}</em>
        </div>
        <div class="study-line core">
          <span>动手练习</span>
          <span class="study-bar"><i :style="{ width: (result.study.practiceScore / 20 * 100) + '%' }"></i></span>
          <em>+{{ result.study.practiceScore }}</em>
        </div>
        <div class="study-line core">
          <span>课前问答</span>
          <span class="study-bar"><i :style="{ width: (result.study.quizScore / 10 * 100) + '%' }"></i></span>
          <em>+{{ result.study.quizScore }}</em>
        </div>
        <div class="study-line extra">
          <span>理解小测</span>
          <span class="study-bar"><i :style="{ width: ((result.study.miniScore || 0) / 10 * 100) + '%' }"></i></span>
          <em>+{{ result.study.miniScore || 0 }}</em>
        </div>
        <div class="study-line extra">
          <span>流程排序</span>
          <span class="study-bar"><i :style="{ width: ((result.study.orderScore || 0) / 10 * 100) + '%' }"></i></span>
          <em>+{{ result.study.orderScore || 0 }}</em>
        </div>
        <div class="study-line extra">
          <span>笔法跟练</span>
          <span class="study-bar"><i :style="{ width: (result.study.followScore / 6 * 100) + '%' }"></i></span>
          <em>+{{ result.study.followScore }}</em>
        </div>
        <div class="study-line extra" v-if="result.study.composeScore">
          <span>图式拼画</span>
          <span class="study-bar"><i :style="{ width: '100%' }"></i></span>
          <em>+{{ result.study.composeScore }}</em>
        </div>
        <p class="study-legend"><span class="lg core"></span>核心学习 70 <span class="lg extra"></span>创新加分 30</p>
      </div>

      <!-- 旧拼豆式：格子统计 -->
      <div v-else class="stat-row">
        <div class="stat">
          <b>{{ result.correct }}</b>
          <span>正确格</span>
        </div>
        <div class="stat">
          <b>{{ result.total }}</b>
          <span>总格数</span>
        </div>
        <div class="stat">
          <b>{{ result.wrongCells?.length || 0 }}</b>
          <span>待改进</span>
        </div>
      </div>

      <ul v-if="result.wrongCells?.length" class="wrong-list">
        <li>第 {{ result.wrongCells[0].row + 1 }} 行第 {{ result.wrongCells[0].col + 1 }} 列：应为「{{ result.wrongCells[0].targetName }}」</li>
        <li v-if="result.wrongCells.length > 1">另有 {{ result.wrongCells.length - 1 }} 处可对照目标图修正</li>
      </ul>

      <!-- 差异化：笔墨图式掌握度诊断 -->
      <div v-if="mastery.length" class="mastery">
        <h4 class="mastery-title">笔墨图式掌握度</h4>
        <div class="mastery-row">
          <span>图式</span><span>掌握</span><span></span>
        </div>
        <div v-for="m in mastery" :key="m.code" class="mastery-item" :class="{ weak: m.weak }">
          <b class="m-name">{{ m.name }}</b>
          <span class="m-bar"><i :style="{ width: m.rate + '%' }"></i></span>
          <em class="m-rate">{{ m.rate }}%</em>
        </div>
        <p v-if="weakPatterns.length" class="mastery-tip">
          建议回看「{{ weakPatterns[0].name }}」的用笔要领{{ tipByCode[weakPatterns[0].code] ? '：' + tipByCode[weakPatterns[0].code] : '' }}
          <button type="button" class="review-link" @click="emit('review', weakPatterns[0].code)">去图式页复习 →</button>
        </p>
        <p v-else class="mastery-tip ok">本关涉及的笔墨图式都已掌握，进入下一关巩固吧。</p>
      </div>

      <div v-if="nextTitle" class="next-tip">下一关已解锁 · {{ nextTitle }}</div>
      <div class="actions">
        <button v-if="nextTitle" type="button" class="btn primary" @click="emit('next')">下一关 →</button>
        <button type="button" class="btn ghost" @click="emit('retry')">再练一次</button>
        <button type="button" class="btn ghost" @click="emit('brush')">看图式</button>
        <button type="button" class="btn ghost" @click="emit('list')">返回关卡</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.result-overlay { position: fixed; inset: 0; background: rgba(20,22,26,.55); backdrop-filter: blur(3px); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 20px; }
.result-panel { position: relative; width: min(420px, 100%); background: var(--color-card); border-radius: var(--radius-lg); box-shadow: var(--shadow-modal); padding: 32px 28px 28px; text-align: center; }
.close-btn { position: absolute; top: 12px; right: 14px; border: 0; background: transparent; color: var(--color-muted); cursor: pointer; font-size: 16px; }
.score-ring { width: 108px; height: 108px; margin: 0 auto 16px; border-radius: 50%; border: 6px solid #d8d2c4; display: flex; align-items: baseline; justify-content: center; gap: 2px; color: var(--color-ink-light); }
.score-ring.pass { border-color: var(--color-accent); color: var(--color-accent); }
.score-num { font-size: 40px; font-weight: 700; font-family: var(--font-serif); }
.score-unit { font-size: 14px; }
.result-title { font-family: var(--font-serif); font-size: 24px; margin: 0 0 4px; }
.result-sub { font-size: 13px; color: var(--color-muted); margin: 0 0 10px; }
.stars i { font-style: normal; font-size: 28px; color: #ddd6c8; margin: 0 3px; }
.stars i.on { color: #c8912a; }
.comment { font-size: 14px; color: var(--color-ink-light); line-height: 1.7; margin: 14px 0 12px; }
.quiz-bonus { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--color-accent); background: #faf3e2; border-radius: 999px; padding: 5px 12px; margin-bottom: 14px; }
.quiz-bonus-icon { color: #c8912a; }
.new-card { display: flex; align-items: center; gap: 10px; text-align: left; background: linear-gradient(120deg, #fffdf7, #f6efe2); border: 1px solid #c9bda6; border-radius: var(--radius-sm); padding: 9px 12px; margin-bottom: 14px; }
.nc-mark { flex: 0 0 auto; width: 34px; height: 34px; border-radius: 4px; background: var(--color-accent); color: #fff; display: grid; place-items: center; font-family: var(--font-serif); font-size: 18px; }
.nc-copy b { display: block; font-family: var(--font-serif); font-size: 13px; color: var(--color-ink); }
.nc-copy small { display: block; font-size: 11px; color: var(--color-muted); margin-top: 2px; }
.stat-row { display: flex; justify-content: center; gap: 28px; border-top: 1px solid var(--color-line); border-bottom: 1px solid var(--color-line); padding: 14px 0; }
.stat b { display: block; font-size: 20px; font-family: var(--font-serif); color: var(--color-ink); }
.stat span { font-size: 12px; color: var(--color-muted); }
.wrong-list { text-align: left; font-size: 12px; color: var(--color-ink-light); margin: 14px 0 0; padding-left: 20px; line-height: 1.7; }

.study-breakdown { border-top: 1px solid var(--color-line); border-bottom: 1px solid var(--color-line); padding: 14px 0; margin-top: 4px; }
.study-line { display: grid; grid-template-columns: 72px 1fr 40px; gap: 8px; align-items: center; margin-bottom: 8px; }
.study-line > span:first-child { font-size: 12px; color: var(--color-ink-light); text-align: left; }
.study-bar { height: 6px; background: #ece7db; border-radius: 999px; overflow: hidden; }
.study-bar i { display: block; height: 100%; background: var(--color-accent); border-radius: 999px; transition: width .4s ease; }
.study-line.extra .study-bar i { background: #c8912a; }
.study-line em { font-style: normal; font-size: 12px; color: var(--color-accent); text-align: right; font-weight: 600; }
.study-line.extra em { color: #c8912a; }
.study-legend { display: flex; align-items: center; justify-content: center; gap: 5px; font-size: 10px; color: var(--color-muted); margin: 10px 0 0; }
.study-legend .lg { width: 8px; height: 8px; border-radius: 2px; display: inline-block; margin-left: 8px; }
.study-legend .lg.core { background: var(--color-accent); margin-left: 0; }
.study-legend .lg.extra { background: #c8912a; }
.quest-badge-note { font-size: 12px; color: var(--color-ink-light); margin: 10px 0 0; text-align: center; }
.quest-badge-note b { color: #b8402c; font-family: var(--font-serif); }

.mastery { margin-top: 18px; text-align: left; border-top: 1px dashed var(--color-line); padding-top: 14px; }
.mastery-title { margin: 0 0 10px; font-size: 14px; font-family: var(--font-serif); color: var(--color-ink); }
.mastery-row { display: grid; grid-template-columns: 64px 1fr 40px; gap: 8px; font-size: 11px; color: var(--color-muted); margin-bottom: 4px; }
.mastery-item { display: grid; grid-template-columns: 64px 1fr 40px; gap: 8px; align-items: center; margin-bottom: 6px; }
.m-name { font-size: 12px; color: var(--color-ink-light); font-weight: 500; }
.m-bar { height: 6px; background: #ece7db; border-radius: 999px; overflow: hidden; }
.m-bar i { display: block; height: 100%; background: var(--color-accent); border-radius: 999px; }
.mastery-item.weak .m-bar i { background: var(--color-danger); }
.mastery-item.weak .m-name { color: var(--color-danger); }
.m-rate { font-size: 11px; color: var(--color-muted); text-align: right; font-style: normal; }
.mastery-tip { font-size: 12px; line-height: 1.6; color: var(--color-ink-light); background: #faf3e2; border-radius: var(--radius-sm); padding: 9px 11px; margin: 10px 0 0; }
.mastery-tip.ok { background: #eef5ee; color: #4a7a4a; }
.review-link { display: inline-block; margin-top: 4px; border: 0; background: transparent; color: var(--color-accent); font-size: 12px; cursor: pointer; padding: 2px 0; text-decoration: underline; }

.next-tip { margin-top: 18px; font-size: 12px; color: var(--color-accent); background: #faf3e2; border-radius: 999px; padding: 6px 12px; }
.actions { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; margin-top: 14px; }
.btn { border-radius: var(--radius-sm); padding: 9px 14px; font-size: 13px; cursor: pointer; border: 1px solid var(--color-line); }
.btn.ghost { background: var(--color-card); color: var(--color-ink-light); }
.btn.primary { background: var(--color-accent); color: #fff; border-color: var(--color-accent); }
</style>

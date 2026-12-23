<script setup>
import { computed } from 'vue'
import { BRUSH_LESSON } from '@/data/levelQuiz'

/**
 * 笔墨图式闯关 · 判分结果弹层
 * 展示笔法四幕（溯源 / 辨法 / 试笔 / 入画）得分明细、笔法印与解锁的下一关。
 */
const props = defineProps({
  result: { type: Object, required: true },
  lesson: { type: Object, default: null },
  nextTitle: { type: String, default: '' },
  newCardCode: { type: String, default: '' }
})
const emit = defineEmits(['retry', 'list', 'brush', 'next'])

const newCard = computed(() => BRUSH_LESSON[props.newCardCode] || null)

const passed = () => props.result.stars > 0
const starList = [1, 2, 3]

function comment() {
  const a = props.result.accuracy
  if (a >= 90) return '笔法来历、特点、亲手落墨、入画落款全都在行，这一笔你已经真正吃透了！'
  if (a >= 75) return '四幕都走通了，笔法也会用了；把试笔再写出「妙」就圆满了。'
  if (a >= 60) return '这一笔已经入门，回头再看看笔法来历与特点，下次更稳。'
  return '别急，先弄清这笔法怎么来的，再亲手试一笔，很快就能过关。'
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
      <p class="result-sub">{{ lesson?.title || '本关' }} · 笔法闯关完成度</p>

      <div class="stars" :aria-label="`${result.stars} 星`">
        <i v-for="s in starList" :key="s" :class="{ on: s <= result.stars }">★</i>
      </div>

      <p class="comment">{{ comment() }}</p>

      <div v-if="newCard" class="new-card">
        <span class="nc-mark">{{ newCardCode }}</span>
        <div class="nc-copy"><b>新笔法卡 · {{ newCard.name }}</b><small>{{ newCard.note }} 已收入笔法图鉴</small></div>
      </div>

      <!-- 笔法四幕：溯源 / 辨法 / 试笔 / 入画 明细 -->
      <div v-if="result.quest" class="study-breakdown quest-breakdown">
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
.result-panel { position: relative; width: min(420px, 100%); background: var(--color-card); border-radius: var(--radius-lg); box-shadow: var(--shadow-modal); padding: 32px 28px 28px; text-align: center; animation: resultPop .38s cubic-bezier(.2, 1.2, .3, 1) both; }
@keyframes resultPop {
  0% { opacity: 0; transform: translateY(16px) scale(.95); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}
.close-btn { position: absolute; top: 12px; right: 14px; border: 0; background: transparent; color: var(--color-muted); cursor: pointer; font-size: 16px; }
.score-ring { width: 108px; height: 108px; margin: 0 auto 16px; border-radius: 50%; border: 6px solid #d8d2c4; display: flex; align-items: baseline; justify-content: center; gap: 2px; color: var(--color-ink-light); }
.score-ring.pass { border-color: var(--color-accent); color: var(--color-accent); }
.score-num { font-size: 40px; font-weight: 700; font-family: var(--font-serif); }
.score-unit { font-size: 14px; }
.result-title { font-family: var(--font-serif); font-size: 24px; margin: 0 0 4px; }
.result-sub { font-size: 13px; color: var(--color-muted); margin: 0 0 10px; }
.stars i { font-style: normal; font-size: 28px; color: #ddd6c8; margin: 0 3px; display: inline-block; }
.stars i.on { color: #c8912a; animation: starPop .5s cubic-bezier(.2, 1.6, .4, 1) both; }
.stars i.on:nth-child(2) { animation-delay: .12s; }
.stars i.on:nth-child(3) { animation-delay: .24s; }
@keyframes starPop {
  0% { opacity: 0; transform: scale(2.2) rotate(-18deg); }
  70% { opacity: 1; transform: scale(.92) rotate(4deg); }
  100% { opacity: 1; transform: scale(1) rotate(0); }
}
.score-ring.pass { animation: ringGlow 1.8s ease-in-out infinite; }
@keyframes ringGlow {
  0%, 100% { box-shadow: 0 0 0 0 rgba(200, 145, 42, 0); }
  50% { box-shadow: 0 0 0 8px rgba(200, 145, 42, .12); }
}
.comment { font-size: 14px; color: var(--color-ink-light); line-height: 1.7; margin: 14px 0 12px; }
.new-card { display: flex; align-items: center; gap: 10px; text-align: left; background: linear-gradient(120deg, #fffdf7, #f6efe2); border: 1px solid #c9bda6; border-radius: var(--radius-sm); padding: 9px 12px; margin-bottom: 14px; }
.nc-mark { flex: 0 0 auto; width: 34px; height: 34px; border-radius: 4px; background: var(--color-accent); color: #fff; display: grid; place-items: center; font-family: var(--font-serif); font-size: 18px; }
.nc-copy b { display: block; font-family: var(--font-serif); font-size: 13px; color: var(--color-ink); }
.nc-copy small { display: block; font-size: 11px; color: var(--color-muted); margin-top: 2px; }

.study-breakdown { border-top: 1px solid var(--color-line); border-bottom: 1px solid var(--color-line); padding: 14px 0; margin-top: 4px; }
.study-line { display: grid; grid-template-columns: 72px 1fr 40px; gap: 8px; align-items: center; margin-bottom: 8px; }
.study-line > span:first-child { font-size: 12px; color: var(--color-ink-light); text-align: left; }
.study-bar { height: 6px; background: #ece7db; border-radius: 999px; overflow: hidden; }
.study-bar i { display: block; height: 100%; background: var(--color-accent); border-radius: 999px; transition: width .4s ease; }
.study-line.extra .study-bar i { background: #c8912a; }
.study-line em { font-style: normal; font-size: 12px; color: var(--color-accent); text-align: right; font-weight: 600; }
.study-line.extra em { color: #c8912a; }
.quest-badge-note { font-size: 12px; color: var(--color-ink-light); margin: 10px 0 0; text-align: center; }
.quest-badge-note b { color: #b8402c; font-family: var(--font-serif); }

.next-tip { margin-top: 18px; font-size: 12px; color: var(--color-accent); background: #faf3e2; border-radius: 999px; padding: 6px 12px; }
.actions { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; margin-top: 14px; }
.btn { border-radius: var(--radius-sm); padding: 9px 14px; font-size: 13px; cursor: pointer; border: 1px solid var(--color-line); }
.btn.ghost { background: var(--color-card); color: var(--color-ink-light); }
.btn.primary { background: var(--color-accent); color: #fff; border-color: var(--color-accent); }
</style>

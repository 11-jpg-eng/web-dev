<script setup>
/**
 * 拼豆式作画教学 · 判分结果组件
 * 展示匹配度、星级、错题格子数，给出针对性提示，提供重玩/下一关/返回列表/看图式。
 */
const props = defineProps({
  result: { type: Object, required: true },
  lesson: { type: Object, default: null }
})
const emit = defineEmits(['retry', 'list', 'brush'])

const passed = () => props.result.stars > 0
const starList = [1, 2, 3]

function comment() {
  const a = props.result.accuracy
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
      <p class="result-sub">{{ lesson?.title || '本关' }} · 图式匹配度</p>

      <div class="stars" :aria-label="`${result.stars} 星`">
        <i v-for="s in starList" :key="s" :class="{ on: s <= result.stars }">★</i>
      </div>

      <p class="comment">{{ comment() }}</p>

      <div class="stat-row">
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

      <div class="actions">
        <button type="button" class="btn ghost" @click="emit('retry')">再练一次</button>
        <button type="button" class="btn ghost" @click="emit('brush')">看图式</button>
        <button type="button" class="btn primary" @click="emit('list')">返回关卡</button>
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
.comment { font-size: 14px; color: var(--color-ink-light); line-height: 1.7; margin: 14px 0 18px; }
.stat-row { display: flex; justify-content: center; gap: 28px; border-top: 1px solid var(--color-line); border-bottom: 1px solid var(--color-line); padding: 14px 0; }
.stat b { display: block; font-size: 20px; font-family: var(--font-serif); color: var(--color-ink); }
.stat span { font-size: 12px; color: var(--color-muted); }
.wrong-list { text-align: left; font-size: 12px; color: var(--color-ink-light); margin: 14px 0 0; padding-left: 20px; line-height: 1.7; }
.actions { display: flex; gap: 10px; justify-content: center; margin-top: 22px; }
.btn { border-radius: var(--radius-sm); padding: 9px 18px; font-size: 14px; cursor: pointer; border: 1px solid var(--color-line); }
.btn.ghost { background: var(--color-card); color: var(--color-ink-light); }
.btn.primary { background: var(--color-accent); color: #fff; border-color: var(--color-accent); }
</style>

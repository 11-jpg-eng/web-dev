<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'

/**
 * 章节门户题头 · 与首页「墨海寻踪」大厅同一套门户语言
 * ------------------------------------------------------------------
 * 深墨夜底 + 金色书名 + 名画底图 + 编号/英文/图标，像一张从主页
 * 门户卡里“展开”的卷首：02 笔墨图式 / 05 图式闯关。
 */
const props = defineProps({
  no: { type: String, default: '' },
  icon: { type: String, default: '' },
  en: { type: String, default: '' },
  eyebrow: { type: String, default: '' },
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  art: { type: String, default: '' },
  tone: { type: String, default: 'gold' },
  compact: { type: Boolean, default: false },
  flat: { type: Boolean, default: false },
  backText: { type: String, default: '' },
  backTo: { type: [String, Object], default: '' }
})
const router = useRouter()
const chars = computed(() => Array.from(props.title || ''))

/** 星点装饰：固定种子，保证每次渲染位置一致，不闪跳 */
const DECOR = Array.from({ length: 24 }, (_, i) => {
  const r = (n) => {
    const x = Math.sin((i + 1) * 12.9898 + n * 78.233) * 43758.5453
    return x - Math.floor(x)
  }
  return {
    left: (r(1) * 100).toFixed(2) + '%',
    top: (r(2) * 100).toFixed(2) + '%',
    size: (1 + r(3) * 1.8).toFixed(1) + 'px',
    delay: (-r(4) * 5).toFixed(2) + 's',
    dur: (2.4 + r(5) * 3.4).toFixed(2) + 's'
  }
})

function goHome() { router.push({ path: '/', query: { hall: '1' } }) }
function goBack() { if (props.backTo) router.push(props.backTo) }
</script>

<template>
  <header
    class="portal-hero"
    :class="[`tone-${tone}`, { compact, flat, 'has-scene': !!$slots.scene }]"
  >
    <div v-if="art" class="ph-art" aria-hidden="true"><img :src="art" alt="" /></div>
    <span class="ph-glow" aria-hidden="true"></span>
    <span
      v-for="(s, i) in DECOR" :key="i" class="ph-star" aria-hidden="true"
      :style="{ left: s.left, top: s.top, width: s.size, height: s.size, animationDelay: s.delay, animationDuration: s.dur }"
    ></span>

    <div class="ph-inner">
      <div class="ph-top">
        <div class="ph-links">
          <button type="button" class="ph-back" @click="goHome">‹ 返回墨海大厅</button>
          <button v-if="backTo" type="button" class="ph-back soft" @click="goBack">‹ {{ backText || '返回' }}</button>
        </div>
        <span class="ph-tag">
          <i v-if="icon" class="ph-icon" aria-hidden="true">{{ icon }}</i>
          <b v-if="no">{{ no }}</b>
          <span v-if="en" class="ph-en">{{ en }}</span>
        </span>
      </div>

      <div class="ph-main">
        <div class="ph-copy">
          <div v-if="eyebrow" class="ph-eyebrow">{{ eyebrow }}</div>
          <h1 class="ph-title" :aria-label="title">
            <span
              v-for="(ch, i) in chars" :key="i" class="ph-char"
              :style="{ animationDelay: (0.12 + i * 0.085) + 's' }" aria-hidden="true"
            >{{ ch }}</span>
          </h1>
          <p v-if="subtitle" class="ph-sub">{{ subtitle }}</p>
          <div v-if="$slots.extra" class="ph-extra"><slot name="extra" /></div>
        </div>
        <div v-if="$slots.actions" class="ph-actions"><slot name="actions" /></div>
      </div>
    </div>

    <div v-if="$slots.scene" class="ph-scene" aria-hidden="true"><slot name="scene" /></div>
  </header>
</template>

<style scoped>
.portal-hero {
  --ph-glow: 255, 209, 102;
  --ph-base: 8, 17, 36;
  position: relative;
  z-index: 1;
  overflow: hidden;
  margin-bottom: 22px;
  border-radius: 20px;
  border: 1px solid rgba(255, 209, 102, .28);
  background:
    radial-gradient(circle at 82% 22%, rgba(var(--ph-glow), .2), transparent 46%),
    linear-gradient(112deg, #091224 0%, #0e1d3a 48%, #162a4d 100%);
  box-shadow: 0 16px 40px rgba(10, 20, 40, .26), inset 0 1px 0 rgba(255, 255, 255, .07);
  color: #e8eefb;
}
.portal-hero.tone-teal {
  --ph-glow: 111, 214, 200;
  border-color: rgba(111, 214, 200, .28);
  background:
    radial-gradient(circle at 82% 22%, rgba(111, 214, 200, .18), transparent 46%),
    linear-gradient(112deg, #07121f 0%, #0c2036 48%, #123349 100%);
}
.portal-hero.tone-blue {
  --ph-glow: 120, 190, 255;
  border-color: rgba(150, 205, 255, .26);
  background:
    radial-gradient(circle at 82% 22%, rgba(120, 190, 255, .2), transparent 46%),
    linear-gradient(112deg, #081327 0%, #0d1f3f 48%, #16305f 100%);
}

.ph-art { position: absolute; inset: 0; z-index: 0; overflow: hidden; }
.ph-art img {
  width: 100%; height: 100%; object-fit: cover; object-position: 68% 40%;
  opacity: .32; filter: grayscale(.3) contrast(1.06);
  transform: scale(1.05);
  animation: phPan 28s ease-in-out infinite alternate;
}
@keyframes phPan {
  from { transform: scale(1.05) translateX(-1.2%); }
  to { transform: scale(1.1) translateX(1.2%); }
}
.ph-art::after {
  content: '';
  position: absolute; inset: 0;
  background:
    linear-gradient(90deg, rgba(var(--ph-base), .97) 0%, rgba(var(--ph-base), .86) 40%, rgba(var(--ph-base), .5) 72%, rgba(var(--ph-base), .66) 100%),
    linear-gradient(180deg, rgba(var(--ph-base), .28) 0%, transparent 34%, rgba(var(--ph-base), .42) 100%);
}

.ph-glow {
  position: absolute; z-index: 0; width: 420px; height: 420px; right: -90px; top: -180px;
  border-radius: 50%; pointer-events: none;
  background: radial-gradient(circle, rgba(var(--ph-glow), .26) 0%, rgba(var(--ph-glow), 0) 68%);
  filter: blur(8px);
  animation: phGlow 9s ease-in-out infinite alternate;
}
@keyframes phGlow {
  from { opacity: .65; transform: translate(0, 0) scale(1); }
  to { opacity: 1; transform: translate(-16px, 12px) scale(1.12); }
}
.ph-star {
  position: absolute; z-index: 1; border-radius: 50%; pointer-events: none;
  background: rgba(255, 240, 200, .9);
  box-shadow: 0 0 5px rgba(255, 220, 150, .8);
  animation: phTwinkle 3s ease-in-out infinite;
}
@keyframes phTwinkle {
  0%, 100% { opacity: .25; transform: scale(.85); }
  50% { opacity: .95; transform: scale(1.15); }
}

.ph-inner { position: relative; z-index: 2; padding: 18px 32px 28px; }
.portal-hero.has-scene .ph-inner { padding-bottom: 78px; }
.ph-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 14px; }
.ph-links { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ph-back {
  border: 1px solid rgba(255, 255, 255, .22); background: rgba(255, 255, 255, .07);
  color: #e9eefb; border-radius: 999px; padding: 5px 14px; font-size: 12px; letter-spacing: .4px;
  cursor: pointer; transition: border-color .2s, background .2s, color .2s, transform .2s;
}
.ph-back:hover { border-color: rgba(255, 209, 102, .7); background: rgba(255, 209, 102, .14); color: #ffe6a8; transform: translateY(-1px); }
.ph-back.soft { border-color: rgba(255, 255, 255, .14); background: rgba(255, 255, 255, .04); color: rgba(233, 238, 251, .86); }
.ph-tag { display: inline-flex; align-items: center; gap: 8px; font-size: 11px; letter-spacing: 2px; color: rgba(214, 225, 244, .78); }
.ph-icon { font-size: 17px; font-style: normal; filter: drop-shadow(0 2px 6px rgba(0, 0, 0, .45)); }
.ph-tag b { color: #ffd166; font-size: 15px; font-weight: 800; letter-spacing: 1px; }
.ph-en { font-size: 11px; letter-spacing: 2.4px; color: rgba(160, 215, 235, .86); }

.ph-main { display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; }
.ph-copy { min-width: 0; }
.ph-eyebrow {
  display: inline-flex; align-items: center; gap: 8px;
  font-size: 12px; letter-spacing: 2px; color: rgba(255, 222, 156, .92); margin-bottom: 6px;
}
.ph-eyebrow::before {
  content: ''; width: 18px; height: 1px; background: linear-gradient(90deg, rgba(255, 209, 102, .2), rgba(255, 209, 102, .85));
}
.ph-title {
  display: flex; flex-wrap: wrap; margin: 0 0 8px;
  font-family: var(--font-serif); font-size: 46px; font-weight: 700; line-height: 1.16; letter-spacing: 4px;
}
.ph-char {
  display: inline-block;
  background: linear-gradient(180deg, #fff9e2 6%, #ffd166 52%, #e0a538 100%);
  -webkit-background-clip: text; background-clip: text; color: transparent;
  filter: drop-shadow(0 4px 16px rgba(255, 190, 70, .34));
  animation: phCharIn .85s cubic-bezier(.18, .75, .25, 1) both;
}
@keyframes phCharIn {
  0% { opacity: 0; transform: translateY(14px) scale(1.22); }
  55% { opacity: .7; }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}
.ph-sub { margin: 0; max-width: 720px; font-size: 14px; line-height: 1.8; color: rgba(228, 236, 250, .94); }
.ph-extra { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 14px; }
.ph-actions { flex: 0 0 auto; display: flex; align-items: center; gap: 10px; padding-bottom: 4px; }

.ph-scene { position: absolute; left: 0; right: 0; bottom: 0; height: 160px; z-index: 1; pointer-events: none; }

/* 直接铺在墨夜整页背景上：去掉卡片边框，底图柔化融进夜色 */
.portal-hero.flat {
  margin-bottom: 0; border: 0; border-radius: 0; background: transparent; box-shadow: none;
}
.portal-hero.flat .ph-inner { padding-left: 6px; padding-right: 6px; padding-top: 12px; }
.portal-hero.flat.has-scene .ph-inner { padding-bottom: 66px; }
.portal-hero.flat .ph-art { display: block; }
.portal-hero.flat .ph-art img {
  opacity: .22; filter: grayscale(.25) contrast(1.02);
  -webkit-mask-image: radial-gradient(ellipse 54% 60% at 76% 54%, #000 0%, rgba(0, 0, 0, .72) 44%, transparent 78%);
  mask-image: radial-gradient(ellipse 54% 60% at 76% 54%, #000 0%, rgba(0, 0, 0, .72) 44%, transparent 78%);
}
.portal-hero.flat .ph-art::after { display: none; }
.portal-hero.flat .ph-glow { display: none; }

.portal-hero.compact { margin-bottom: 16px; border-radius: 16px; }
.portal-hero.compact .ph-inner { padding: 14px 24px 18px; }
.portal-hero.compact .ph-top { margin-bottom: 8px; }
.portal-hero.compact .ph-title { font-size: 32px; letter-spacing: 2px; margin-bottom: 4px; }
.portal-hero.compact .ph-sub { font-size: 13px; }
.portal-hero.compact .ph-eyebrow { margin-bottom: 2px; font-size: 11px; }

/* 供两个页面插槽复用的状态小签（例如：已通关 x/31、累计 ★） */
:slotted(.ph-chip) {
  display: inline-flex; align-items: center; gap: 5px;
  font-size: 12px; padding: 4px 12px; border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, .16); background: rgba(255, 255, 255, .07);
  color: #e6edf9; letter-spacing: .3px;
}
:slotted(.ph-chip b) { color: #ffd166; font-weight: 700; }

@media (max-width: 720px) {
  .ph-inner { padding: 14px 18px 22px; }
  .portal-hero.has-scene .ph-inner { padding-bottom: 70px; }
  .ph-title { font-size: 34px; letter-spacing: 2px; }
  .ph-main { flex-direction: column; align-items: flex-start; gap: 14px; }
  .ph-actions { width: 100%; }
  .ph-art img { object-position: 64% 40%; }
  .portal-hero.compact .ph-title { font-size: 26px; }
  .ph-scene { height: 132px; }
}
</style>

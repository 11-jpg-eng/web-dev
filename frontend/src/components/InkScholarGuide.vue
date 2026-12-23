<script setup>
import { GUIDE_NAME } from '@/data/brushNarration'

/**
 * 「小墨童」：戴东坡巾、穿月白长衫、腰挂朱印、手捧画卷执毛笔的水墨小书童。
 * 平时会呼吸、眨眼、飘带轻摆、脚下云气流动；开口讲画时点头、挥笔、墨滴落下、冒出小墨点。
 */
defineProps({
  line: { type: String, default: '' },
  stageLabel: { type: String, default: '' },
  speaking: { type: Boolean, default: false },
  showSpeech: { type: Boolean, default: true }
})
const emit = defineEmits(['toggle'])
</script>

<template>
  <div class="guide" :class="{ speaking }">
    <div class="guide-figure" role="button" tabindex="0"
      :title="showSpeech ? '点小墨童，听他慢慢讲' : '点小墨童，开始讲笔法'"
      @click="emit('toggle')" @keydown.enter="emit('toggle')">
      <svg viewBox="0 0 110 132" class="guide-svg" aria-hidden="true">
        <defs>
          <linearGradient id="inkRobe" x1="0" y1="0" x2=".6" y2="1">
            <stop offset="0%" stop-color="#fbfaf5" />
            <stop offset="55%" stop-color="#e9efec" />
            <stop offset="100%" stop-color="#d3dfdf" />
          </linearGradient>
          <radialGradient id="inkCheek" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#e08f7f" stop-opacity=".55" />
            <stop offset="100%" stop-color="#e08f7f" stop-opacity="0" />
          </radialGradient>
          <linearGradient id="inkHat" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#535962" />
            <stop offset="100%" stop-color="#30353c" />
          </linearGradient>
        </defs>

        <!-- 脚下流动的水墨云气 -->
        <g class="g-cloud">
          <path d="M18 121 Q28 114 39 120 Q49 113 59 120 Q70 113 81 120 Q90 115 96 121"
            fill="none" stroke="rgba(80,88,94,.28)" stroke-width="2" stroke-linecap="round" />
          <ellipse cx="55" cy="123" rx="31" ry="5" fill="rgba(60,66,72,.11)" />
        </g>

        <!-- 说话时冒出来的小墨点 -->
        <g v-if="speaking" class="g-notes">
          <circle class="note n1" cx="84" cy="30" r="2.4" fill="#b8402c" opacity=".7" />
          <circle class="note n2" cx="92" cy="24" r="1.8" fill="#3b4046" opacity=".6" />
          <circle class="note n3" cx="26" cy="26" r="2" fill="#8c4b3e" opacity=".55" />
        </g>

        <g class="g-body">
          <!-- 小布鞋 -->
          <ellipse cx="43" cy="118" rx="8" ry="3.8" fill="#454a51" />
          <ellipse cx="67" cy="118" rx="8" ry="3.8" fill="#454a51" />
          <path d="M36 118 Q43 115 50 118 M60 118 Q67 115 74 118" fill="none" stroke="#d9d4c8" stroke-width="1" />

          <!-- 月白长衫 + 淡靛衣褶 -->
          <path d="M36 74 Q30 92 25 116 Q55 121 85 116 Q80 92 74 74 Z"
            fill="url(#inkRobe)" stroke="#6b7178" stroke-width="1.2" />
          <path d="M44 74 L55 88 L66 74" fill="none" stroke="#636970" stroke-width="1.3" />
          <path d="M55 88 L67 112 M38 98 Q40 108 37 115 M74 98 Q71 108 75 115"
            fill="none" stroke="#a8b5b5" stroke-width="1" opacity=".75" />
          <!-- 衣摆淡墨云纹 -->
          <path d="M40 108 Q46 104 51 108 Q56 103 62 108" fill="none" stroke="#90a0a2" stroke-width="1" opacity=".55" />

          <!-- 朱红腰带、印绶与小玉佩 -->
          <rect x="34" y="94" width="42" height="6" rx="2.5" fill="#8c4b3e" opacity=".9" />
          <path d="M68 100 L68 108" stroke="#b8402c" stroke-width="2" />
          <rect x="63" y="107" width="10" height="10" rx="1.2" fill="#b8402c" />
          <text x="68" y="114.5" font-size="6.8" fill="#fff" text-anchor="middle" font-family="serif">墨</text>
          <g class="g-pendant">
            <path d="M42 100 L42 105" stroke="#b8402c" stroke-width="1.4" />
            <circle cx="42" cy="108" r="3.4" fill="#d5e3dc" stroke="#8fa89d" stroke-width="1" />
          </g>

          <!-- 左手捧一卷展开的小画轴 -->
          <g class="g-scroll">
            <path d="M36 84 Q28 86 23 92" fill="none" stroke="#6b7178" stroke-width="4" stroke-linecap="round" />
            <rect x="10" y="88" width="30" height="11" rx="1.5" fill="#f8f1e2" stroke="#b3a28a" stroke-width="1" />
            <path d="M14 95 Q20 89 26 94 Q31 90 36 94" fill="none" stroke="rgba(70,76,82,.45)" stroke-width=".9" />
            <circle cx="10" cy="93.5" r="3" fill="#8b6d4e" />
            <circle cx="40" cy="93.5" r="3" fill="#8b6d4e" />
          </g>

          <!-- 右手执毛笔，笔尖悬着将落的一滴墨 -->
          <g class="g-brush">
            <path d="M74 84 Q85 78 90 66" fill="none" stroke="#6b7178" stroke-width="4.2" stroke-linecap="round" />
            <path d="M90 66 L102 42" stroke="#96754e" stroke-width="3.4" stroke-linecap="round" />
            <path d="M92 62 L100 47" stroke="rgba(255,243,220,.4)" stroke-width=".9" />
            <rect x="88" y="63" width="5" height="3" rx="1" fill="#c8ad80" transform="rotate(-27 90 64)" />
            <path d="M90 66 Q87 72 90 77 Q94 72 92 66 Z" fill="#2d3137" />
            <ellipse class="g-inkdrop" cx="90" cy="80" rx="1.7" ry="2.4" fill="#2d3137" />
          </g>

          <!-- 小脑袋 -->
          <g class="g-head">
            <!-- 小耳朵 -->
            <ellipse cx="32" cy="54" rx="4" ry="5" fill="#fae9cf" stroke="#a6957e" stroke-width="1" />
            <ellipse cx="78" cy="54" rx="4" ry="5" fill="#fae9cf" stroke="#a6957e" stroke-width="1" />
            <!-- 脸 -->
            <ellipse cx="55" cy="52" rx="23" ry="21" fill="#fdf5e6" stroke="#8e7f6b" stroke-width="1.2" />
            <!-- 鬓发 -->
            <path d="M34 40 Q31 51 35 58 M76 40 Q79 51 75 58" fill="none" stroke="#3d4248" stroke-width="3.4" stroke-linecap="round" />
            <!-- 东坡巾 -->
            <path d="M34 36 Q34 19 55 18 Q76 19 76 36 L76 39 L34 39 Z" fill="url(#inkHat)" />
            <path d="M43 22 Q55 16 67 22 L67 26 Q55 21 43 26 Z" fill="#636a74" />
            <rect x="32" y="36" width="46" height="4.5" rx="1.8" fill="#2a2f35" />
            <circle cx="55" cy="29" r="4.4" fill="#b8402c" opacity=".9" />
            <text x="55" y="31" font-size="5.5" fill="#fff" text-anchor="middle" font-family="serif">文</text>
            <!-- 帽后两根朱红飘带 -->
            <g class="g-ribbon">
              <path d="M35 39 Q27 49 31 61" fill="none" stroke="#a65342" stroke-width="2.4" stroke-linecap="round" />
              <path d="M75 39 Q83 49 79 61" fill="none" stroke="#a65342" stroke-width="2.4" stroke-linecap="round" />
            </g>
            <!-- 头顶灵动小发丝 -->
            <g class="g-tuft">
              <path d="M50 18 Q48 12 45 11 M55 18 Q56 11 59 10" fill="none" stroke="#3d4248" stroke-width="1.6" stroke-linecap="round" />
            </g>
            <!-- 弯眉 -->
            <path d="M41 49 Q45 45.5 49 49 M61 49 Q65 45.5 69 49" fill="none" stroke="#4d4740" stroke-width="1.5" stroke-linecap="round" />
            <!-- 会眨的大眼睛 -->
            <g class="g-eyes">
              <ellipse cx="45" cy="54" rx="3.1" ry="3.9" fill="#30343a" />
              <ellipse cx="65" cy="54" rx="3.1" ry="3.9" fill="#30343a" />
              <circle cx="46.2" cy="52.4" r="1.15" fill="#fff" />
              <circle cx="66.2" cy="52.4" r="1.15" fill="#fff" />
              <circle cx="44" cy="55.5" r=".55" fill="#fff" opacity=".8" />
              <circle cx="64" cy="55.5" r=".55" fill="#fff" opacity=".8" />
            </g>
            <!-- 腮红与小酒窝 -->
            <ellipse cx="38.5" cy="59" rx="5.5" ry="3.4" fill="url(#inkCheek)" />
            <ellipse cx="71.5" cy="59" rx="5.5" ry="3.4" fill="url(#inkCheek)" />
            <circle cx="39" cy="60" r=".7" fill="#c27f71" opacity=".55" />
            <circle cx="71" cy="60" r=".7" fill="#c27f71" opacity=".55" />
            <!-- 说话时嘴一张一合 -->
            <g v-if="speaking" class="g-mouth-talk">
              <ellipse cx="55" cy="63" rx="3.4" ry="2.8" fill="#a65d50" />
            </g>
            <path v-else d="M50 62 Q55 66.5 60 62" fill="none" stroke="#966053" stroke-width="1.5" stroke-linecap="round" />
          </g>
        </g>
      </svg>
    </div>

    <div v-if="showSpeech" class="guide-speech">
      <div class="guide-meta">
        <span class="guide-name">{{ GUIDE_NAME }}</span>
        <span v-if="stageLabel" class="guide-stage">{{ stageLabel }}</span>
      </div>
      <div class="guide-bubble">{{ line }}</div>
    </div>
  </div>
</template>

<style scoped>
.guide {
  position: absolute; left: 10px; bottom: 40px; z-index: 2;
  display: flex; align-items: flex-end; gap: 6px; pointer-events: none;
}
.guide-figure {
  width: 78px; height: 94px; flex: none; pointer-events: auto; cursor: pointer;
  transition: transform .22s cubic-bezier(.2, 1.4, .4, 1);
  filter: drop-shadow(0 2px 3px rgba(40, 35, 30, .16));
}
.guide-figure:hover { transform: translateY(-5px) scale(1.05); }
.guide-svg { display: block; width: 100%; height: 100%; }

.g-body { transform-origin: 55px 118px; animation: gFloat 3.2s ease-in-out infinite; }
.g-head { transform-origin: 55px 74px; }
.speaking .g-head { animation: gNod 1.05s ease-in-out infinite; }
.g-ribbon { transform-origin: 55px 39px; animation: gRibbon 2.3s ease-in-out infinite; }
.g-tuft { transform-origin: 55px 18px; animation: gTuft 2.8s ease-in-out infinite; }
.g-eyes { transform-box: fill-box; transform-origin: center; animation: gBlink 4.3s infinite; }
.g-pendant { transform-origin: 42px 100px; animation: gPendant 2.6s ease-in-out infinite; }
.g-brush { transform-origin: 74px 84px; animation: gBrush 2.8s ease-in-out infinite; }
.speaking .g-brush { animation-duration: 1.05s; }
.g-inkdrop { transform-box: fill-box; transform-origin: center; animation: gInkDrop 2.4s ease-in infinite; }
.g-cloud { animation: gCloud 5s ease-in-out infinite; }
.g-mouth-talk { transform-box: fill-box; transform-origin: center; animation: gTalk .26s ease-in-out infinite alternate; }
.note { transform-box: fill-box; transform-origin: center; animation: gNote 1.8s ease-out infinite; }
.n2 { animation-delay: .5s; }
.n3 { animation-delay: 1s; }

@keyframes gFloat { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
@keyframes gNod { 0%,100% { transform: rotate(-2.5deg); } 50% { transform: rotate(3deg) translateY(1.2px); } }
@keyframes gRibbon { 0%,100% { transform: rotate(-4deg); } 50% { transform: rotate(5deg); } }
@keyframes gTuft { 0%,100% { transform: rotate(-3deg); } 50% { transform: rotate(4deg); } }
@keyframes gBlink { 0%, 88%, 92%, 100% { transform: scaleY(1); } 90%, 94% { transform: scaleY(.08); } }
@keyframes gPendant { 0%,100% { transform: rotate(-6deg); } 50% { transform: rotate(7deg); } }
@keyframes gBrush { 0%,100% { transform: rotate(-4deg); } 50% { transform: rotate(8deg); } }
@keyframes gInkDrop { 0%, 55% { transform: translateY(0) scale(.6); opacity: 0; } 65% { opacity: 1; transform: translateY(2px) scale(1); } 95%, 100% { transform: translateY(13px) scale(.35); opacity: 0; } }
@keyframes gCloud { 0%,100% { transform: translateX(-3px); } 50% { transform: translateX(3px); } }
@keyframes gTalk { from { transform: scaleY(.4); } to { transform: scaleY(1.2); } }
@keyframes gNote { 0% { transform: translateY(4px) scale(.4); opacity: 0; } 30% { opacity: .8; } 100% { transform: translateY(-14px) scale(1.1); opacity: 0; } }

.guide-speech { display: flex; flex-direction: column; align-items: flex-start; gap: 5px; margin-bottom: 6px; pointer-events: auto; }
.guide-meta { display: flex; align-items: center; gap: 6px; }
.guide-name {
  font-family: var(--font-serif); font-size: 11px; color: #8c4b3e;
  background: rgba(255,253,248,.94); border: 1px solid #d8cbb6;
  border-radius: 4px; padding: 1px 6px;
}
.guide-stage {
  font-size: 10px; color: #8c4b3e; background: rgba(184, 64, 44, .08);
  border: 1px solid rgba(184, 64, 44, .22); padding: 1px 7px; border-radius: 999px;
  transition: background .2s, color .2s;
}
.speaking .guide-stage { color: #fff; background: #b8402c; border-color: #b8402c; }
.guide-bubble {
  position: relative; max-width: 300px; min-height: 58px; font-size: 11.5px; line-height: 1.65; color: #4a3f36;
  background: rgba(255,253,248,.97); border: 1px solid #d8cbb6;
  border-radius: 11px 11px 11px 3px; padding: 7px 11px;
  box-shadow: 0 3px 12px rgba(60, 50, 35, .1);
  animation: bubblePop .3s cubic-bezier(.2, 1.3, .4, 1) both;
}
@keyframes bubblePop { from { opacity: 0; transform: translateY(5px) scale(.96); } to { opacity: 1; transform: translateY(0) scale(1); } }
@media (max-width: 700px) {
  .guide-figure { width: 62px; height: 74px; }
  .guide-bubble { max-width: 200px; font-size: 10.5px; }
}
@media (prefers-reduced-motion: reduce) {
  .g-body, .g-head, .g-ribbon, .g-tuft, .g-eyes, .g-pendant, .g-brush, .g-inkdrop, .g-cloud, .g-mouth-talk, .note { animation: none !important; }
}
</style>

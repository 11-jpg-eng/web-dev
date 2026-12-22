<script setup>
import { GUIDE_NAME } from '@/data/brushNarration'

/**
 * 「小墨童」：戴东坡巾、穿月白长衫、腰挂朱印、手持毛笔的水墨小人，
 * 用沉稳自然的口语陪着看画，说话时眨眼、点头、挥笔。
 */
defineProps({
  line: { type: String, default: '' },
  stageLabel: { type: String, default: '' },
  speaking: { type: Boolean, default: false }
})
const emit = defineEmits(['toggle'])
</script>

<template>
  <div class="guide" :class="{ speaking }">
    <div class="guide-figure" role="button" tabindex="0" title="点小墨童，听他慢慢讲"
      @click="emit('toggle')" @keydown.enter="emit('toggle')">
      <svg viewBox="0 0 96 116" class="guide-svg" aria-hidden="true">
        <defs>
          <linearGradient id="guideRobe" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#f4f6f3" />
            <stop offset="100%" stop-color="#dce5e4" />
          </linearGradient>
        </defs>
        <ellipse class="g-shadow" cx="48" cy="108" rx="30" ry="6" fill="rgba(60,64,70,.12)" />
        <g class="g-body">
          <!-- 小布鞋 -->
          <ellipse cx="38" cy="104" rx="7" ry="3.5" fill="#464b52" />
          <ellipse cx="58" cy="104" rx="7" ry="3.5" fill="#464b52" />
          <!-- 月白长衫 -->
          <path d="M31 62 Q26 78 22 102 Q48 106 74 102 Q70 78 65 62 Z"
            fill="url(#guideRobe)" stroke="#5b6168" stroke-width="1.2" />
          <path d="M38 62 L48 75 L58 62" fill="none" stroke="#5b6168" stroke-width="1.2" />
          <path d="M48 75 L60 98" fill="none" stroke="#8b9199" stroke-width="1" opacity=".7" />
          <!-- 朱红腰带与小印章 -->
          <rect x="30" y="80" width="36" height="5.5" rx="2" fill="#8c4b3e" opacity=".85" />
          <path d="M58 85 L58 92" stroke="#b8402c" stroke-width="2" />
          <rect x="54" y="91" width="8" height="8" rx="1" fill="#b8402c" />
          <text x="58" y="97.5" font-size="6" fill="#fff" text-anchor="middle" font-family="serif">墨</text>
          <!-- 左手捧画卷 -->
          <g class="g-scroll">
            <rect x="14" y="76" width="24" height="9" rx="2" fill="#f7f0e2" stroke="#a89880" stroke-width="1" />
            <circle cx="14" cy="80.5" r="2.8" fill="#8b6d4e" />
            <circle cx="38" cy="80.5" r="2.8" fill="#8b6d4e" />
          </g>
          <!-- 右手执笔 -->
          <g class="g-brush">
            <path d="M64 70 Q74 66 79 58" fill="none" stroke="#5b6168" stroke-width="4" stroke-linecap="round" />
            <path d="M79 58 L90 36" stroke="#8b6d4e" stroke-width="3.2" stroke-linecap="round" />
            <path d="M79 58 Q77 63 79 67 Q82 63 81 58 Z" fill="#2f3339" />
          </g>
          <!-- 小脑袋（说话时轻轻点头） -->
          <g class="g-head">
            <ellipse cx="26" cy="44" rx="3.5" ry="4.5" fill="#f6ead5" stroke="#8a7b68" stroke-width="1" />
            <ellipse cx="70" cy="44" rx="3.5" ry="4.5" fill="#f6ead5" stroke="#8a7b68" stroke-width="1" />
            <ellipse cx="48" cy="44" rx="21" ry="19" fill="#fdf5e6" stroke="#7a6d5d" stroke-width="1.2" />
            <path d="M28 34 Q26 44 29 50 M68 34 Q70 44 67 50" fill="none" stroke="#3d4248" stroke-width="3" stroke-linecap="round" />
            <!-- 东坡巾与飘带 -->
            <path d="M28 30 Q28 15 48 14 Q68 15 68 30 L68 33 L28 33 Z" fill="#3c4148" />
            <path d="M36 18 Q48 13 60 18 L60 22 Q48 18 36 22 Z" fill="#525861" />
            <rect x="26" y="30" width="44" height="4" rx="1.5" fill="#2f3339" />
            <g class="g-ribbon">
              <path d="M30 33 Q24 42 27 50" fill="none" stroke="#8c4b3e" stroke-width="2.2" stroke-linecap="round" />
              <path d="M66 33 Q72 42 69 50" fill="none" stroke="#8c4b3e" stroke-width="2.2" stroke-linecap="round" />
            </g>
            <!-- 弯眉、会眨的眼睛、淡腮红 -->
            <path d="M36 41 Q40 38 44 41 M52 41 Q56 38 60 41" fill="none" stroke="#4a4640" stroke-width="1.4" stroke-linecap="round" />
            <g class="g-eyes">
              <ellipse cx="40" cy="46" rx="2.6" ry="3.2" fill="#32363c" />
              <ellipse cx="56" cy="46" rx="2.6" ry="3.2" fill="#32363c" />
              <circle cx="41" cy="45" r=".9" fill="#fff" />
              <circle cx="57" cy="45" r=".9" fill="#fff" />
            </g>
            <ellipse cx="33.5" cy="50.5" rx="4" ry="2.2" fill="#d98b7c" opacity=".38" />
            <ellipse cx="62.5" cy="50.5" rx="4" ry="2.2" fill="#d98b7c" opacity=".38" />
            <!-- 说话时嘴一张一合 -->
            <g v-if="speaking" class="g-mouth-talk">
              <ellipse cx="48" cy="54" rx="3" ry="2.6" fill="#9b5a4e" />
            </g>
            <path v-else d="M44 53 Q48 56.5 52 53" fill="none" stroke="#8b5b4e" stroke-width="1.4" stroke-linecap="round" />
          </g>
        </g>
      </svg>
    </div>

    <div class="guide-speech">
      <div class="guide-meta">
        <span class="guide-name">{{ GUIDE_NAME }}</span>
        <span v-if="stageLabel" class="guide-stage">{{ stageLabel }}</span>
      </div>
      <div class="guide-bubble" :key="line">{{ line }}</div>
    </div>
  </div>
</template>

<style scoped>
.guide {
  position: absolute; left: 10px; bottom: 40px; z-index: 2;
  display: flex; align-items: flex-end; gap: 6px; pointer-events: none;
}
.guide-figure {
  width: 66px; height: 80px; flex: none; pointer-events: auto; cursor: pointer;
  transition: transform .2s;
  filter: drop-shadow(0 2px 3px rgba(40, 35, 30, .14));
}
.guide-figure:hover { transform: translateY(-3px) scale(1.03); }
.guide-svg { display: block; width: 100%; height: 100%; }
.g-body { transform-origin: 48px 104px; animation: gBreath 3.2s ease-in-out infinite; }
.g-head { transform-origin: 48px 62px; }
.speaking .g-head { animation: gNod 1.15s ease-in-out infinite; }
.g-ribbon { transform-origin: 48px 33px; animation: gRibbon 2.5s ease-in-out infinite; }
.g-eyes { transform-box: fill-box; transform-origin: center; animation: gBlink 4.6s infinite; }
.g-brush { transform-origin: 64px 70px; animation: gBrush 3s ease-in-out infinite; }
.speaking .g-brush { animation-duration: 1.2s; }
.g-mouth-talk { transform-box: fill-box; transform-origin: center; animation: gTalk .28s ease-in-out infinite alternate; }
@keyframes gBreath { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-2px); } }
@keyframes gNod { 0%,100% { transform: rotate(-2deg); } 50% { transform: rotate(3deg) translateY(1px); } }
@keyframes gRibbon { 0%,100% { transform: rotate(-3deg); } 50% { transform: rotate(4deg); } }
@keyframes gBlink { 0%, 92%, 100% { transform: scaleY(1); } 95% { transform: scaleY(.1); } }
@keyframes gBrush { 0%,100% { transform: rotate(-3deg); } 50% { transform: rotate(7deg); } }
@keyframes gTalk { from { transform: scaleY(.45); } to { transform: scaleY(1.15); } }

.guide-speech { display: flex; flex-direction: column; align-items: flex-start; gap: 5px; margin-bottom: 4px; pointer-events: auto; }
.guide-meta { display: flex; align-items: center; gap: 6px; }
.guide-name {
  font-family: var(--font-serif); font-size: 11px; color: #8c4b3e;
  background: rgba(255,253,248,.92); border: 1px solid #d8cbb6;
  border-radius: 4px; padding: 1px 6px;
}
.guide-stage { font-size: 10px; color: #7a6a5a; background: rgba(255,253,248,.86); padding: 1px 6px; border-radius: 4px; }
.guide-bubble {
  position: relative; max-width: 300px; font-size: 12px; line-height: 1.65; color: #4a3f36;
  background: rgba(255,253,248,.97); border: 1px solid #d8cbb6;
  border-radius: 11px 11px 11px 3px; padding: 7px 11px;
  box-shadow: 0 3px 12px rgba(60, 50, 35, .1);
  animation: bubblePop .3s cubic-bezier(.2, 1.3, .4, 1) both;
}
@keyframes bubblePop { from { opacity: 0; transform: translateY(5px) scale(.96); } to { opacity: 1; transform: translateY(0) scale(1); } }
@media (max-width: 700px) {
  .guide-figure { width: 54px; height: 66px; }
  .guide-bubble { max-width: 210px; font-size: 11px; }
}
@media (prefers-reduced-motion: reduce) {
  .g-body, .g-head, .g-ribbon, .g-eyes, .g-brush, .g-mouth-talk { animation: none !important; }
}
</style>

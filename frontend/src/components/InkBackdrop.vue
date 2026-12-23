<script setup>
/**
 * 墨夜整体背景 · 与首页「墨海寻踪」大厅同一片星空
 * ------------------------------------------------------------------
 * 深墨蓝渐变 + 暖金/青蓝柔光 + 星点闪烁 + 金尘缓升 + 流星划过
 * + 云雾横移 + 远山墨影 + 底部水纹流动，固定在页面最底层。
 */
const STARS = Array.from({ length: 40 }, (_, i) => {
  const r = (n) => {
    const x = Math.sin((i + 3) * 12.9898 + n * 78.233) * 43758.5453
    return x - Math.floor(x)
  }
  return {
    left: (r(1) * 100).toFixed(2) + '%',
    top: (r(2) * 78).toFixed(2) + '%',
    size: (1 + r(3) * 2).toFixed(1) + 'px',
    delay: (-r(4) * 6).toFixed(2) + 's',
    dur: (2.6 + r(5) * 4).toFixed(2) + 's'
  }
})
const MOTES = Array.from({ length: 12 }, (_, i) => {
  const r = (n) => {
    const x = Math.sin((i + 11) * 7.233 + n * 37.719) * 17351.713
    return x - Math.floor(x)
  }
  return {
    left: (4 + r(1) * 92).toFixed(2) + '%',
    bottom: (2 + r(2) * 34).toFixed(2) + '%',
    size: (2 + r(3) * 2.8).toFixed(1) + 'px',
    delay: (-r(4) * 26).toFixed(2) + 's',
    dur: (18 + r(5) * 16).toFixed(1) + 's'
  }
})
</script>

<template>
  <div class="ink-backdrop" aria-hidden="true">
    <span class="ib-glow ib-glow-a"></span>
    <span class="ib-glow ib-glow-b"></span>
    <span class="ib-glow ib-glow-c"></span>
    <span class="ib-cloud ib-cloud-1"></span>
    <span class="ib-cloud ib-cloud-2"></span>
    <span class="ib-cloud ib-cloud-3"></span>
    <span
      v-for="(s, i) in STARS" :key="i" class="ib-star"
      :style="{ left: s.left, top: s.top, width: s.size, height: s.size, animationDelay: s.delay, animationDuration: s.dur }"
    ></span>
    <span class="ib-shoot ib-shoot-1"></span>
    <span class="ib-shoot ib-shoot-2"></span>
    <span
      v-for="(m, i) in MOTES" :key="'m' + i" class="ib-mote"
      :style="{ left: m.left, bottom: m.bottom, width: m.size, height: m.size, animationDelay: m.delay, animationDuration: m.dur }"
    ></span>
    <svg class="ib-mountains" viewBox="0 0 1440 280" preserveAspectRatio="none">
      <path class="ib-mount m1" d="M0 186 Q150 108 300 156 Q430 92 590 150 Q740 76 900 146 Q1050 96 1200 152 Q1330 116 1440 148 L1440 280 L0 280Z" fill="rgba(118, 156, 200, .10)" />
      <path class="ib-mount m2" d="M0 216 Q190 152 370 198 Q560 138 740 194 Q930 140 1110 196 Q1280 164 1440 200 L1440 280 L0 280Z" fill="rgba(10, 22, 44, .5)" />
      <path d="M0 246 Q240 220 470 238 Q720 218 980 238 Q1220 222 1440 240 L1440 280 L0 280Z" fill="rgba(4, 10, 24, .72)" />
      <!-- 底部流动水纹：与赏析卷首的水波同一脉 -->
      <path class="ib-wave w1" d="M-80 252 Q-20 246 40 252 T160 252 T280 252 T400 252 T520 252 T640 252 T760 252 T880 252 T1000 252 T1120 252 T1240 252 T1360 252 T1480 252 T1600 252" fill="none" stroke="rgba(150, 205, 228, .2)" stroke-width="1.6" />
      <path class="ib-wave w2" d="M-120 263 Q-50 258 20 263 T160 263 T300 263 T440 263 T580 263 T720 263 T860 263 T1000 263 T1140 263 T1280 263 T1420 263 T1560 263" fill="none" stroke="rgba(150, 205, 228, .14)" stroke-width="1.4" />
      <path class="ib-wave w3" d="M-60 273 Q0 269 60 273 T180 273 T300 273 T420 273 T540 273 T660 273 T780 273 T900 273 T1020 273 T1140 273 T1260 273 T1380 273 T1500 273" fill="none" stroke="rgba(255, 209, 102, .12)" stroke-width="1.3" />
    </svg>
  </div>
</template>

<style scoped>
.ink-backdrop {
  position: fixed; inset: 0; z-index: 0; overflow: hidden; pointer-events: none;
  background:
    radial-gradient(circle at 80% -6%, rgba(255, 200, 105, .18), transparent 46%),
    radial-gradient(circle at 6% 28%, rgba(80, 168, 190, .14), transparent 42%),
    linear-gradient(180deg, #071126 0%, #0b1a34 38%, #10233f 70%, #0a1730 100%);
}
.ib-glow { position: absolute; border-radius: 50%; filter: blur(85px); will-change: transform, opacity; }
.ib-glow-a {
  width: 46vw; height: 46vw; right: -12vw; top: -18vw;
  background: radial-gradient(circle, rgba(255, 196, 96, .24) 0%, rgba(255, 196, 96, 0) 68%);
  animation: ibBreathA 13s ease-in-out infinite alternate;
}
.ib-glow-b {
  width: 40vw; height: 40vw; left: -14vw; top: 26vh;
  background: radial-gradient(circle, rgba(90, 180, 200, .2) 0%, rgba(90, 180, 200, 0) 70%);
  animation: ibBreathB 17s ease-in-out infinite alternate;
}
.ib-glow-c {
  width: 34vw; height: 34vw; left: 34vw; bottom: -18vw;
  background: radial-gradient(circle, rgba(196, 140, 96, .14) 0%, rgba(196, 140, 96, 0) 70%);
  animation: ibBreathA 21s ease-in-out -6s infinite alternate-reverse;
}
@keyframes ibBreathA {
  from { opacity: .6; transform: translate3d(0, 0, 0) scale(1); }
  to { opacity: 1; transform: translate3d(-18px, 14px, 0) scale(1.12); }
}
@keyframes ibBreathB {
  from { opacity: .55; transform: translate3d(0, 0, 0) scale(1); }
  to { opacity: .95; transform: translate3d(22px, -16px, 0) scale(1.14); }
}
/* 缓缓横移的云雾 */
.ib-cloud { position: absolute; border-radius: 50%; filter: blur(46px); pointer-events: none; will-change: transform; }
.ib-cloud-1 {
  width: 52vw; height: 13vw; left: -55vw; top: 12vh;
  background: radial-gradient(ellipse, rgba(190, 220, 240, .1) 0%, rgba(190, 220, 240, 0) 70%);
  animation: ibCloud 64s linear -8s infinite;
}
.ib-cloud-2 {
  width: 44vw; height: 11vw; left: -50vw; top: 38vh;
  background: radial-gradient(ellipse, rgba(255, 220, 170, .08) 0%, rgba(255, 220, 170, 0) 70%);
  animation: ibCloud 88s linear -34s infinite reverse;
}
.ib-cloud-3 {
  width: 58vw; height: 12vw; left: -60vw; top: 62vh;
  background: radial-gradient(ellipse, rgba(140, 190, 220, .09) 0%, rgba(140, 190, 220, 0) 70%);
  animation: ibCloud 76s linear -48s infinite;
}
@keyframes ibCloud {
  from { transform: translateX(0); }
  to { transform: translateX(165vw); }
}
.ib-star {
  position: absolute; border-radius: 50%;
  background: rgba(255, 242, 208, .92);
  box-shadow: 0 0 5px rgba(255, 220, 150, .8);
  animation: ibTwinkle 3.2s ease-in-out infinite;
}
@keyframes ibTwinkle {
  0%, 100% { opacity: .2; transform: scale(.85); }
  50% { opacity: .95; transform: scale(1.15); }
}
/* 流星：两颗不同节奏地斜划而过 */
.ib-shoot {
  position: absolute; width: 110px; height: 2px; border-radius: 999px; opacity: 0;
  background: linear-gradient(90deg, rgba(255, 236, 190, 0), rgba(255, 236, 190, .9));
  transform-origin: left center;
  filter: drop-shadow(0 0 4px rgba(255, 220, 150, .8));
}
.ib-shoot-1 { left: 62%; top: 9%; animation: ibShoot 11s ease-in 2.5s infinite; }
.ib-shoot-2 { left: 26%; top: 4%; animation: ibShoot 17s ease-in 9s infinite; }
@keyframes ibShoot {
  0% { opacity: 0; transform: translate(0, 0) rotate(24deg) scaleX(.3); }
  3% { opacity: 1; }
  9% { opacity: 1; transform: translate(190px, 78px) rotate(24deg) scaleX(1); }
  12% { opacity: 0; transform: translate(230px, 95px) rotate(24deg) scaleX(.8); }
  100% { opacity: 0; transform: translate(230px, 95px) rotate(24deg) scaleX(.8); }
}
.ib-mote {
  position: absolute; border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 224, 150, .95) 0%, rgba(255, 200, 110, 0) 70%);
  filter: blur(.4px);
  animation: ibRise 24s linear infinite;
  will-change: transform, opacity;
}
@keyframes ibRise {
  0% { transform: translate3d(0, 0, 0) scale(.8); opacity: 0; }
  12% { opacity: .85; }
  60% { opacity: .6; }
  100% { transform: translate3d(26px, -72vh, 0) scale(1.1); opacity: 0; }
}
.ib-mountains { position: absolute; left: 0; right: 0; bottom: -2px; width: 100%; height: 28vh; min-height: 170px; opacity: .9; }
.ib-mount.m1 { animation: ibDrift 22s ease-in-out infinite alternate; }
.ib-mount.m2 { animation: ibDrift 16s ease-in-out -4s infinite alternate-reverse; }
@keyframes ibDrift {
  from { transform: translateX(-14px); }
  to { transform: translateX(14px); }
}
.ib-wave { stroke-dasharray: 64 34; animation: ibWaveFlow 5.2s linear infinite; }
.ib-wave.w2 { animation-duration: 7.4s; animation-direction: reverse; animation-delay: -2s; }
.ib-wave.w3 { animation-duration: 9.6s; animation-delay: -1.2s; }
@keyframes ibWaveFlow { to { stroke-dashoffset: -196; } }
</style>

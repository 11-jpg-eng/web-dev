<script setup>
import { computed, onMounted, onBeforeUnmount, ref } from 'vue'
import { getPaintingList } from '@/api/business'
import { withCache } from '@/utils/cache'
import { useRequestState } from '@/composables/useRequestState'

// 首页精选：取真实作品数据的前 4 幅，图片由数据层自动补本地真迹图
const { data, run } = useRequestState(() => withCache('painting:list', () => getPaintingList()))
onMounted(() => {
  run()
  // 滚动进入视口渐显
  if (typeof IntersectionObserver !== 'undefined') {
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed')
          revealObserver.unobserve(entry.target)
        }
      })
    }, { threshold: 0.05, rootMargin: '0px 0px 60px 0px' })
    document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el))
  }
})
let revealObserver = null
onBeforeUnmount(() => { if (revealObserver) revealObserver.disconnect() })

const featured = computed(() => {
  const d = data.value
  const list = Array.isArray(d) ? d : Array.isArray(d?.list) ? d.list : []
  return list.slice(0, 4)
})

const modules = [
  {
    to: '/painters',
    no: '壹',
    title: '文人群体',
    desc: '观其生平，察其思想，识一代文人风骨。',
    mark: '人'
  },
  {
    to: '/paintings',
    no: '贰',
    title: '传世作品',
    desc: '以画框观名迹，细读构图、题跋与评析。',
    mark: '画'
  },
  {
    to: '/brush',
    no: '叁',
    title: '笔墨图式',
    desc: '析线条疏密、点簇聚散与留白之境。',
    mark: '墨'
  },
  {
    to: '/learn',
    no: '肆',
    title: '跟着学画',
    desc: '选一幅名迹，分步看它画成，再亲手试笔。',
    mark: '学'
  },
  {
    to: '/pixel-lab',
    no: '伍',
    title: '拼豆工坊',
    desc: '以墨为珠、以皴点染为笔，拼临一幅名画。',
    mark: '拼'
  },
  {
    to: '/levels',
    no: '陆',
    title: '图式闯关',
    desc: '以笔墨图式为笔，逐格临摹名迹，闯关习得画法。',
    mark: '关'
  }
]

/* ===== 水墨动态元素 ===== */
// 标题逐字书写
const titleChars = '一纸山水　千年文心'.split('')
// 飘落竹叶
const leaves = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  left: Math.random() * 100,
  size: 10 + Math.random() * 14,
  delay: -(Math.random() * 12),
  duration: 10 + Math.random() * 10,
  drift: (Math.random() - 0.5) * 90
}))
// 飞鸟（不同大小/位置/速度，制造层次）
const birds = [
  { id: 1, top: '16%', scale: 0.9, duration: 30, delay: -6 },
  { id: 2, top: '24%', scale: 0.6, duration: 42, delay: -20 },
  { id: 3, top: '12%', scale: 1.1, duration: 36, delay: -30 }
]
</script>

<template>
  <div class="home">
    <section class="hero">
      <!-- 水墨动态背景层 -->
      <div class="ink-scene" aria-hidden="true">
        <!-- 三层远山，峰峦起伏 + 视差飘动 -->
        <svg class="ink-mountain mountain-far" viewBox="0 0 1440 320" preserveAspectRatio="none">
          <path d="M0 320 L0 235 Q90 225 150 172 Q185 205 225 202 Q275 135 312 132 Q355 182 395 188 Q435 152 475 158 Q520 212 565 212 Q605 108 642 112 Q690 185 735 182 Q785 140 832 148 Q880 208 925 202 Q975 118 1012 122 Q1060 192 1105 188 Q1155 150 1202 158 Q1250 212 1302 206 Q1350 172 1392 178 L1440 200 L1440 320 Z" />
        </svg>
        <svg class="ink-mountain mountain-mid" viewBox="0 0 1440 320" preserveAspectRatio="none">
          <path d="M0 320 L0 268 Q65 238 95 242 Q140 268 182 262 Q235 192 272 198 Q320 252 362 248 Q410 212 462 218 Q510 265 552 258 Q605 176 652 182 Q705 248 752 242 Q805 202 852 208 Q905 260 960 255 Q1015 188 1062 192 Q1110 252 1162 246 Q1210 210 1262 218 Q1310 258 1360 252 L1440 230 L1440 320 Z" />
        </svg>
        <svg class="ink-mountain mountain-near" viewBox="0 0 1440 320" preserveAspectRatio="none">
          <path d="M0 320 L0 292 Q60 272 122 278 Q180 298 242 292 Q300 260 362 264 Q420 292 482 288 Q540 252 602 258 Q660 290 722 286 Q780 262 842 266 Q900 296 962 292 Q1020 258 1082 262 Q1140 294 1202 290 Q1260 266 1322 272 L1440 290 L1440 320 Z" />
        </svg>
        <!-- 流动云雾 -->
        <div class="ink-mist mist-1"></div>
        <div class="ink-mist mist-2"></div>
        <!-- 墨滴涟漪 -->
        <span class="ripple ripple-1"></span>
        <span class="ripple ripple-2"></span>
        <span class="ripple ripple-3"></span>
        <!-- 飞鸟 -->
        <div v-for="b in birds" :key="b.id" class="ink-bird"
          :style="{ top: b.top, '--bird-scale': b.scale, animationDuration: b.duration + 's', animationDelay: b.delay + 's' }">
          <svg viewBox="0 0 40 18"><path d="M2 12 Q 11 3 20 12 Q 29 3 38 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" /></svg>
        </div>
        <!-- 飘落竹叶 -->
        <div v-for="l in leaves" :key="l.id" class="ink-leaf"
          :style="{ left: l.left + '%', animationDuration: l.duration + 's', animationDelay: l.delay + 's', '--drift': l.drift + 'px' }">
          <svg :style="{ width: l.size + 'px' }" viewBox="0 0 20 34">
            <path d="M10 2 Q 17 15 10 32 Q 3 15 10 2 Z" fill="currentColor" />
            <line x1="10" y1="4" x2="10" y2="28" stroke="rgba(255,255,255,.35)" stroke-width="0.8" />
          </svg>
        </div>
      </div>

      <div class="hero-inner">
        <p class="eyebrow">中国文人画数字赏析平台</p>
        <h1 class="title">
          <span v-for="(ch, i) in titleChars" :key="i" class="title-char"
            :style="{ animationDelay: (i * 0.11) + 's' }">{{ ch }}</span>
        </h1>
        <p class="lead">
          以画家为经、作品为纬、笔墨图式为径，
          在留白与皴擦之间，读懂中国文人画的气韵与精神。
        </p>
        <div class="actions">
          <router-link to="/painters" class="btn primary">开始赏析</router-link>
          <router-link to="/paintings" class="btn ghost">浏览名迹</router-link>
        </div>
      </div>
      <div class="seal" aria-hidden="true">文<br />心</div>
    </section>

    <section class="section reveal">
      <header class="section-head">
        <h2>三条赏析路径 · 三条动手之路</h2>
        <span class="section-note">由人及画，由画及墨，由墨及手</span>
      </header>
      <div class="module-grid">
        <router-link v-for="m in modules" :key="m.to" :to="m.to" class="module-card">
          <span class="module-no">{{ m.no }}</span>
          <span class="module-mark" aria-hidden="true">{{ m.mark }}</span>
          <h3>{{ m.title }}</h3>
          <p>{{ m.desc }}</p>
          <span class="module-more">进入 →</span>
        </router-link>
      </div>
    </section>

    <section class="section reveal" v-if="featured.length">
      <header class="section-head">
        <h2>精选名迹</h2>
        <router-link to="/paintings" class="section-more">查看全部 →</router-link>
      </header>
      <div class="feature-grid">
        <router-link
          v-for="p in featured"
          :key="p.pid"
          to="/paintings"
          class="feature-card"
        >
          <div class="feature-img">
            <img v-if="p.img_url" :src="p.img_url" :alt="p.name" />
            <span v-else class="feature-ph">画作留白</span>
          </div>
          <div class="feature-meta">
            <h4>{{ p.name }}</h4>
            <p>{{ p.theme || '山水' }}</p>
          </div>
        </router-link>
      </div>
    </section>
  </div>
</template>

<style scoped>
.home {
  max-width: var(--page-max);
  margin: 0 auto;
  padding: 0 20px 60px;
}

.hero {
  position: relative;
  margin: 28px 0 46px;
  padding: 72px 56px;
  min-height: 420px;
  background: linear-gradient(135deg, #fbf9f4 0%, #f2ede3 100%);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  overflow: hidden;
}

/* 水墨背景层 */
.ink-scene {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  z-index: 0;
}
.ink-mountain {
  position: absolute;
  left: -5%;
  bottom: 0;
  width: 110%;
  height: 62%;
}
.mountain-far { opacity: .16; animation: mountainDrift 26s ease-in-out infinite alternate; }
.mountain-mid { opacity: .22; bottom: -4%; height: 52%; animation: mountainDrift 34s ease-in-out infinite alternate-reverse; }
.mountain-near { opacity: .28; bottom: -10%; height: 42%; animation: mountainDrift 44s ease-in-out infinite alternate; }
.mountain-far path { fill: #5a626b; }
.mountain-mid path { fill: #3f4750; }
.mountain-near path { fill: #2b323a; }
@keyframes mountainDrift {
  from { transform: translateX(-1.5%); }
  to { transform: translateX(1.5%); }
}

/* 流动云雾 */
.ink-mist {
  position: absolute;
  height: 90px;
  width: 60%;
  border-radius: 50%;
  background: radial-gradient(ellipse, rgba(255,255,255,.9) 0%, rgba(255,255,255,.4) 45%, transparent 72%);
  filter: blur(6px);
}
.mist-1 { top: 46%; left: -30%; animation: mistFlow 32s linear infinite; }
.mist-2 { top: 62%; left: -45%; height: 70px; opacity: .7; animation: mistFlow 46s linear infinite 8s; }
@keyframes mistFlow {
  from { transform: translateX(0); }
  to { transform: translateX(260vw); }
}

/* 墨滴入水：柔和墨晕扩散 */
.ripple {
  position: absolute;
  border-radius: 50%;
  width: 90px;
  height: 90px;
  right: 14%;
  bottom: 22%;
  background: radial-gradient(circle, rgba(43, 50, 58, .22) 0%, rgba(43, 50, 58, .10) 40%, rgba(43, 50, 58, .03) 65%, transparent 78%);
  filter: blur(4px);
  opacity: 0;
}
.ripple-1 { animation: inkBloom 9s ease-out infinite; }
.ripple-2 { right: 22%; bottom: 30%; animation: inkBloom 9s ease-out infinite 3s; }
.ripple-3 { right: 9%; bottom: 34%; animation: inkBloom 9s ease-out infinite 6s; }
@keyframes inkBloom {
  0% { transform: scale(.15); opacity: 0; }
  18% { opacity: .85; }
  100% { transform: scale(2.6); opacity: 0; }
}

/* 飞鸟 */
.ink-bird {
  position: absolute;
  left: -8%;
  color: #4a5058;
  opacity: .55;
  width: 42px;
  animation: birdFly linear infinite;
}
.ink-bird svg { width: 100%; display: block; }
@keyframes birdFly {
  0% { left: -8%; transform: translateY(0) scale(var(--bird-scale, 1)); }
  50% { transform: translateY(-14px) scale(var(--bird-scale, 1)); }
  100% { left: 108%; transform: translateY(6px) scale(var(--bird-scale, 1)); }
}

/* 飘落竹叶 */
.ink-leaf {
  position: absolute;
  top: -40px;
  color: #6f7a6a;
  opacity: .5;
  animation: leafFall linear infinite;
}
.ink-leaf svg { display: block; }
@keyframes leafFall {
  0% { transform: translate(0, -40px) rotate(0deg); opacity: 0; }
  10% { opacity: .6; }
  85% { opacity: .45; }
  100% { transform: translate(var(--drift), 460px) rotate(420deg); opacity: 0; }
}

.hero-inner {
  position: relative;
  z-index: 2;
  max-width: 560px;
}

.eyebrow {
  margin: 0 0 14px;
  color: var(--color-accent);
  font-size: 13px;
  letter-spacing: 4px;
  animation: fadeUp .8s ease both;
}

.title {
  margin: 0 0 20px;
  font-family: var(--font-serif);
  font-size: 46px;
  line-height: 1.3;
  font-weight: 600;
  color: var(--color-ink);
}
.title-char {
  display: inline-block;
  opacity: 0;
  animation: inkWrite .9s cubic-bezier(.2,.7,.3,1) forwards;
}
@keyframes inkWrite {
  0% { opacity: 0; transform: translateY(16px); filter: blur(6px); }
  100% { opacity: 1; transform: translateY(0); filter: blur(0); }
}

.lead {
  margin: 0 0 30px;
  color: var(--color-ink-light);
  font-size: 15px;
  line-height: 2;
  animation: fadeUp .9s ease .7s both;
}

.actions {
  display: flex;
  gap: 14px;
  flex-wrap: wrap;
  animation: fadeUp .9s ease .9s both;
}
@keyframes fadeUp {
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: translateY(0); }
}

.btn {
  display: inline-block;
  padding: 11px 26px;
  border-radius: var(--radius-sm);
  font-size: 14px;
  text-decoration: none;
  transition: all 0.2s;
}

.btn.primary {
  background: var(--color-accent);
  color: #fff;
}

.btn.primary:hover {
  background: #753a2f;
}

.btn.ghost {
  border: 1px solid var(--color-line);
  color: var(--color-ink);
  background: transparent;
}

.btn.ghost:hover {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

.seal {
  position: absolute;
  right: 56px;
  top: 60px;
  z-index: 2;
  width: 74px;
  height: 74px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px solid var(--color-accent);
  border-radius: 6px;
  color: var(--color-accent);
  font-family: var(--font-serif);
  font-size: 22px;
  line-height: 1.15;
  text-align: center;
  opacity: 0;
  transform: rotate(-4deg);
  animation: sealStamp .7s cubic-bezier(.2,1.4,.4,1) 1.1s forwards;
}
@keyframes sealStamp {
  0% { opacity: 0; transform: scale(1.6) rotate(-14deg); }
  60% { opacity: .85; }
  100% { opacity: .75; transform: scale(1) rotate(-4deg); }
}

.section {
  margin-bottom: 52px;
}

/* 滚动渐显 */
.reveal {
  opacity: 0;
  transform: translateY(22px);
  transition: opacity .7s ease, transform .7s ease;
}
.reveal.revealed {
  opacity: 1;
  transform: translateY(0);
}

.section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--color-line);
}

.section-head h2 {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 24px;
  font-weight: 600;
}

.section-note {
  color: var(--color-muted);
  font-size: 13px;
}

.section-more {
  color: var(--color-accent);
  font-size: 13px;
  text-decoration: none;
}

.module-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
}

.module-card {
  position: relative;
  display: block;
  padding: 32px 28px 28px;
  background: var(--color-card);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-card);
  text-decoration: none;
  color: inherit;
  transition: transform 0.2s, box-shadow 0.2s, border-color 0.2s;
  overflow: hidden;
}

/* hover 墨迹晕开 */
.module-card::before {
  content: '';
  position: absolute;
  left: 50%;
  top: 50%;
  width: 0;
  height: 0;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(140, 75, 62, .10) 0%, rgba(140, 75, 62, .04) 55%, transparent 70%);
  transform: translate(-50%, -50%);
  transition: width .6s ease, height .6s ease;
  pointer-events: none;
}
.module-card:hover::before {
  width: 340px;
  height: 340px;
}

.module-card:hover {
  transform: translateY(-4px);
  border-color: var(--color-accent);
  box-shadow: 0 8px 24px rgba(31, 35, 40, 0.1);
}

.module-no {
  display: block;
  color: var(--color-accent);
  font-family: var(--font-serif);
  font-size: 14px;
  margin-bottom: 10px;
  position: relative;
  z-index: 1;
}

.module-mark {
  position: absolute;
  right: 20px;
  top: 18px;
  font-family: var(--font-serif);
  font-size: 76px;
  color: rgba(140, 75, 62, 0.07);
  line-height: 1;
  pointer-events: none;
  transition: transform .5s ease, color .5s ease;
}
.module-card:hover .module-mark {
  transform: rotate(-8deg) scale(1.08);
  color: rgba(140, 75, 62, 0.13);
}

.module-card h3 {
  margin: 0 0 12px;
  font-family: var(--font-serif);
  font-size: 22px;
  position: relative;
  z-index: 1;
}

.module-card p {
  margin: 0 0 22px;
  color: var(--color-ink-light);
  font-size: 14px;
  line-height: 1.8;
  position: relative;
  z-index: 1;
}

.module-more {
  color: var(--color-accent);
  font-size: 13px;
  position: relative;
  z-index: 1;
}

.feature-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 18px;
}

.feature-card {
  display: block;
  background: var(--color-card);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  overflow: hidden;
  text-decoration: none;
  color: inherit;
  box-shadow: var(--shadow-card);
  transition: transform 0.2s, box-shadow 0.2s;
}

.feature-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(31, 35, 40, 0.1);
}

.feature-img {
  aspect-ratio: 4 / 3;
  background: var(--color-paper);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.feature-img img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform .6s ease;
}
.feature-card:hover .feature-img img {
  transform: scale(1.06);
}

.feature-ph {
  color: var(--color-muted);
  font-family: var(--font-serif);
  font-size: 15px;
  letter-spacing: 2px;
}

.feature-meta {
  padding: 14px 16px 18px;
}

.feature-meta h4 {
  margin: 0 0 6px;
  font-family: var(--font-serif);
  font-size: 16px;
}

.feature-meta p {
  margin: 0;
  color: var(--color-muted);
  font-size: 12px;
}

@media (max-width: 1100px) {
  .module-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 900px) {
  .hero {
    padding: 52px 36px;
  }
  .title {
    font-size: 36px;
  }
  .module-grid {
    grid-template-columns: 1fr;
  }
  .feature-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  .seal {
    right: 30px;
    top: 30px;
    width: 56px;
    height: 56px;
    font-size: 17px;
  }
}

@media (max-width: 600px) {
  .home {
    padding: 0 16px 40px;
  }
  .hero {
    padding: 40px 24px;
    margin: 16px 0 36px;
  }
  .title {
    font-size: 30px;
  }
  .lead {
    font-size: 14px;
  }
  .feature-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }
  .seal {
    display: none;
  }
}

/* 尊重减少动态效果的偏好 */
@media (prefers-reduced-motion: reduce) {
  .ink-scene *,
  .title-char,
  .seal,
  .eyebrow,
  .lead,
  .actions,
  .reveal {
    animation: none !important;
    transition: none !important;
    opacity: 1 !important;
    transform: none !important;
  }
}
</style>

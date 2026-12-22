<script setup>
import { computed, nextTick, onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { getPaintingList } from '@/api/business'
import { withCache } from '@/utils/cache'
import { useRequestState } from '@/composables/useRequestState'

// 首页精选：取真实作品数据的前 4 幅，图片由数据层自动补本地真迹图
const { data, run } = useRequestState(() => withCache('painting:list', () => getPaintingList()))
let revealObserver = null
function observeReveals() {
  if (typeof IntersectionObserver === 'undefined') return
  if (!revealObserver) {
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed')
          revealObserver.unobserve(entry.target)
        }
      })
    }, { threshold: 0.05, rootMargin: '0px 0px 60px 0px' })
  }
  document.querySelectorAll('.reveal:not(.revealed)').forEach((el) => revealObserver.observe(el))
}
onMounted(() => {
  run()
  observeReveals()
})
onBeforeUnmount(() => { if (revealObserver) revealObserver.disconnect() })

const featured = computed(() => {
  const d = data.value
  const list = Array.isArray(d) ? d : Array.isArray(d?.list) ? d.list : []
  return list.slice(0, 4)
})
watch(featured, () => nextTick(observeReveals))

/* ===== 模块：两大主推 + 四个常规 ===== */
const modules = [
  { to: '/painters', no: '壹', title: '文人群体', desc: '观其生平，察其思想，识一代文人风骨。', mark: '人',
    icon: 'M16 6a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z M8 28c0-5 3.6-8 8-8s8 3 8 8' },
  { to: '/paintings', no: '贰', title: '传世作品', desc: '以画框观名迹，细读构图、题跋与评析。', mark: '画',
    icon: 'M4 6h24v20H4z M7 22l6-7 4 4 4-6 4 5' },
  { to: '/brush', no: '叁', title: '笔墨图式', desc: '析线条疏密、点簇聚散与留白之境。', mark: '墨',
    icon: 'M16 4c-4 6-7 10-7 14a7 7 0 0 0 14 0c0-4-3-8-7-14Z' },
  { to: '/learn', no: '肆', title: '跟着学画', desc: '选一幅名迹，分步看它画成，再亲手试笔。', mark: '学',
    icon: 'M5 7h9a3 3 0 0 1 3 3v16a3 3 0 0 0-3-3H5z M27 7h-9a3 3 0 0 0-3 3v16a3 3 0 0 1 3-3h9z',
    tag: '分步学画 · 亲手试笔' },
  { to: '/pixel-lab', no: '伍', title: '拼豆工坊', desc: '以墨为珠、以皴点染为笔，拼临一幅名画。', mark: '拼',
    icon: 'M5 5h8v8H5z M19 5h8v8h-8z M5 19h8v8H5z M19 19h8v8h-8z' },
  { to: '/levels', no: '陆', title: '图式闯关', desc: '以笔墨图式为笔，逐格临摹名迹，闯关习得画法。', mark: '关',
    icon: 'M9 4h14v24H9z M13 10h6 M13 16h6 M13 22h4',
    tag: '描红跟画 · 实时纠错' }
]
const majorPaths = [modules[3], modules[5]]
const minorPaths = [modules[0], modules[1], modules[2], modules[4]]

/* ===== 水墨动态元素 ===== */
const titleChars = '一纸山水　千年文心'.split('')
const leaves = Array.from({ length: 16 }, (_, i) => ({
  id: i,
  left: Math.random() * 100,
  size: 12 + Math.random() * 16,
  delay: -(Math.random() * 10),
  duration: 7 + Math.random() * 7,
  drift: (Math.random() - 0.5) * 130
}))
const birds = [
  { id: 1, top: '17%', scale: 1.3, duration: 10, delay: -2 },
  { id: 2, top: '29%', scale: 0.85, duration: 13, delay: -6 },
  { id: 3, top: '12%', scale: 1.05, duration: 12, delay: -9 },
  { id: 4, top: '39%', scale: 0.7, duration: 15, delay: -11 },
  { id: 5, top: '23%', scale: 0.95, duration: 11, delay: -4 }
]
const petals = Array.from({ length: 10 }, (_, i) => ({
  id: i,
  left: Math.random() * 100,
  size: 8 + Math.random() * 9,
  delay: -(Math.random() * 11),
  duration: 9 + Math.random() * 8,
  drift: (Math.random() - 0.5) * 140
}))
const fishes = [
  { id: 1, bottom: '13%', scale: 1, duration: 22, delay: -5 },
  { id: 2, bottom: '18%', scale: 0.72, duration: 28, delay: -16 }
]
// 鼠标落墨互动
const inkSpots = ref([])
let spotId = 0
let lastSpot = 0
function onHeroMove(e) {
  const now = Date.now()
  if (now - lastSpot < 150) return
  lastSpot = now
  const rect = e.currentTarget.getBoundingClientRect()
  const id = ++spotId
  inkSpots.value.push({ id, x: e.clientX - rect.left, y: e.clientY - rect.top })
  setTimeout(() => { inkSpots.value = inkSpots.value.filter(s => s.id !== id) }, 1400)
}
</script>

<template>
  <div class="home">
    <!-- ===== 全宽展陈卷首 ===== -->
    <section class="hero" @mousemove="onHeroMove">
      <div class="ink-scene" aria-hidden="true">
        <div class="ink-glow"></div>
        <svg class="ink-mountain mountain-far" viewBox="0 0 1440 320" preserveAspectRatio="none">
          <defs><linearGradient id="inkMtFar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#7b8490" stop-opacity=".25" />
            <stop offset="100%" stop-color="#4c5560" stop-opacity=".85" />
          </linearGradient></defs>
          <path fill="url(#inkMtFar)" d="M0 320 L0 235 Q90 225 150 172 Q185 205 225 202 Q275 135 312 132 Q355 182 395 188 Q435 152 475 158 Q520 212 565 212 Q605 108 642 112 Q690 185 735 182 Q785 140 832 148 Q880 208 925 202 Q975 118 1012 122 Q1060 192 1105 188 Q1155 150 1202 158 Q1250 212 1302 206 Q1350 172 1392 178 L1440 200 L1440 320 Z" />
        </svg>
        <svg class="ink-mountain mountain-mid" viewBox="0 0 1440 320" preserveAspectRatio="none">
          <defs><linearGradient id="inkMtMid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#59636e" stop-opacity=".3" />
            <stop offset="100%" stop-color="#333b44" stop-opacity=".9" />
          </linearGradient></defs>
          <path fill="url(#inkMtMid)" d="M0 320 L0 268 Q65 238 95 242 Q140 268 182 262 Q235 192 272 198 Q320 252 362 248 Q410 212 462 218 Q510 265 552 258 Q605 176 652 182 Q705 248 752 242 Q805 202 852 208 Q905 260 960 255 Q1015 188 1062 192 Q1110 252 1162 246 Q1210 210 1262 218 Q1310 258 1360 252 L1440 230 L1440 320 Z" />
        </svg>
        <svg class="ink-mountain mountain-near" viewBox="0 0 1440 320" preserveAspectRatio="none">
          <defs><linearGradient id="inkMtNear" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#3c444d" stop-opacity=".35" />
            <stop offset="100%" stop-color="#1f252b" stop-opacity=".92" />
          </linearGradient></defs>
          <path fill="url(#inkMtNear)" d="M0 320 L0 292 Q60 272 122 278 Q180 298 242 292 Q300 260 362 264 Q420 292 482 288 Q540 252 602 258 Q660 290 722 286 Q780 262 842 266 Q900 296 962 292 Q1020 258 1082 262 Q1140 294 1202 290 Q1260 266 1322 272 L1440 290 L1440 320 Z" />
        </svg>
        <div class="ink-mist mist-1"></div>
        <div class="ink-mist mist-2"></div>
        <div class="ink-mist mist-3"></div>
        <span class="ripple ripple-1"></span>
        <span class="ripple ripple-2"></span>
        <span class="ripple ripple-3"></span>
        <div v-for="b in birds" :key="b.id" class="ink-bird"
          :style="{ top: b.top, '--bird-scale': b.scale, animationDuration: b.duration + 's', animationDelay: b.delay + 's' }">
          <svg viewBox="0 0 40 18"><path d="M2 12 Q 11 3 20 12 Q 29 3 38 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" /></svg>
        </div>
        <div v-for="l in leaves" :key="l.id" class="ink-leaf"
          :style="{ left: l.left + '%', animationDuration: l.duration + 's', animationDelay: l.delay + 's', '--drift': l.drift + 'px' }">
          <svg :style="{ width: l.size + 'px' }" viewBox="0 0 20 34">
            <path d="M10 2 Q 17 15 10 32 Q 3 15 10 2 Z" fill="currentColor" />
            <line x1="10" y1="4" x2="10" y2="28" stroke="rgba(255,255,255,.35)" stroke-width="0.8" />
          </svg>
        </div>
        <div v-for="p in petals" :key="'p' + p.id" class="ink-petal"
          :style="{ left: p.left + '%', animationDuration: p.duration + 's', animationDelay: p.delay + 's', '--drift': p.drift + 'px' }">
          <svg :style="{ width: p.size + 'px' }" viewBox="0 0 20 20">
            <path d="M10 2 Q 18 6 14 16 Q 10 19 6 16 Q 2 6 10 2 Z" fill="currentColor" />
          </svg>
        </div>
        <svg class="ink-water" viewBox="0 0 2880 60" preserveAspectRatio="none">
          <path d="M0 30 Q 180 16 360 30 T 720 30 T 1080 30 T 1440 30 T 1800 30 T 2160 30 T 2520 30 T 2880 30" fill="none" stroke="currentColor" stroke-width="1.2" />
        </svg>
        <div class="ink-boat">
          <svg viewBox="0 0 130 54">
            <path d="M8 34 Q 65 48 122 34 Q 106 44 65 44 Q 24 44 8 34 Z" fill="currentColor" />
            <path d="M55 34 Q 55 14 72 14 Q 82 20 82 34 Z" fill="currentColor" opacity=".75" />
            <path d="M38 34 L32 14 M32 14 L26 38" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" />
          </svg>
        </div>
        <div v-for="f in fishes" :key="'f' + f.id" class="ink-fish"
          :style="{ bottom: f.bottom, '--fish-scale': f.scale, animationDuration: f.duration + 's', animationDelay: f.delay + 's' }">
          <svg viewBox="0 0 64 26">
            <path d="M8 13 Q 26 2 44 13 Q 26 24 8 13 Z" fill="currentColor" />
            <path d="M44 13 L60 4 L60 22 Z" fill="currentColor" />
            <circle cx="18" cy="11" r="1.2" fill="#f6f1e8" />
          </svg>
        </div>
        <svg class="ink-bamboo" viewBox="0 0 180 300" fill="currentColor">
          <g fill="none" stroke="currentColor" stroke-linecap="round">
            <path d="M172 300 Q 158 210 138 120 Q 126 70 118 22" stroke-width="4" />
            <path d="M150 220 Q 128 195 100 185" stroke-width="2" />
            <path d="M140 150 Q 118 128 92 118" stroke-width="2" />
            <path d="M130 95 Q 108 78 86 65" stroke-width="1.6" />
          </g>
          <path d="M100 185 Q 70 172 52 178 Q 74 190 100 185 Z" />
          <path d="M100 185 Q 78 200 62 212 Q 86 202 100 185 Z" />
          <path d="M92 118 Q 62 104 44 110 Q 68 124 92 118 Z" />
          <path d="M92 118 Q 70 134 56 146 Q 80 136 92 118 Z" />
          <path d="M86 65 Q 60 48 42 54 Q 66 68 86 65 Z" />
          <path d="M118 40 Q 136 20 152 16 Q 140 36 118 40 Z" />
        </svg>
        <span v-for="s in inkSpots" :key="s.id" class="ink-touch" :style="{ left: s.x + 'px', top: s.y + 'px' }"></span>
      </div>

      <span class="scroll-rod rod-top" aria-hidden="true"></span>
      <span class="scroll-rod rod-bottom" aria-hidden="true"></span>

      <div class="container hero-container">
        <div class="hero-meta">
          <span>中国文人画数字赏析平台</span>
          <span class="hero-vol">卷首 · 壹</span>
        </div>
        <div class="hero-inner">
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
      </div>

      <!-- 卷首底部快捷导览条 -->
      <div class="hero-dock">
        <div class="container dock-inner">
          <a href="#featured" class="dock-link"><span class="dock-no">01</span>精选名迹<i>→</i></a>
          <a href="#paths" class="dock-link"><span class="dock-no">02</span>探索板块<i>→</i></a>
          <router-link to="/levels" class="dock-link"><span class="dock-no">03</span>直接闯关<i>→</i></router-link>
        </div>
      </div>
    </section>

    <div class="container body-container">
      <!-- ===== 焦点展区：大图 + 侧列 ===== -->
      <section id="featured" class="section reveal" v-if="featured.length">
        <header class="section-head">
          <span class="section-index">01</span>
          <h2>精选名迹</h2>
          <span class="path-line"></span>
          <router-link to="/paintings" class="section-more">查看全部 →</router-link>
        </header>
        <div class="spotlight">
          <router-link to="/paintings" class="spotlight-main">
            <img v-if="featured[0].img_url" :src="featured[0].img_url" :alt="featured[0].name" />
            <div class="spotlight-shade"></div>
            <div class="spotlight-caption">
              <span class="spotlight-theme">{{ featured[0].theme || '山水' }}</span>
              <h3>{{ featured[0].name }}</h3>
              <p v-if="featured[0].keywords">{{ featured[0].keywords.split(',').slice(0, 3).join(' · ') }}</p>
            </div>
          </router-link>
          <div class="spotlight-list">
            <router-link v-for="p in featured.slice(1)" :key="p.pid" to="/paintings" class="spotlight-item">
              <img v-if="p.img_url" :src="p.img_url" :alt="p.name" />
              <div class="spotlight-item-text">
                <h4>{{ p.name }}</h4>
                <p>{{ p.theme || '山水' }}</p>
              </div>
              <span class="spotlight-arrow">→</span>
            </router-link>
          </div>
        </div>
      </section>

      <!-- ===== 板块入口：两大主推 + 四小卡 ===== -->
      <section id="paths" class="section reveal">
        <header class="section-head">
          <span class="section-index">02</span>
          <h2>探索板块</h2>
          <span class="path-line"></span>
        </header>
        <div class="path-grid">
          <router-link v-for="m in majorPaths" :key="m.to" :to="m.to" class="path-card major">
            <div class="major-top">
              <span class="major-no">{{ m.no }}</span>
              <span class="major-icon" aria-hidden="true">
                <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path :d="m.icon" /></svg>
              </span>
            </div>
            <div class="major-body">
              <h3>{{ m.title }}</h3>
              <p>{{ m.desc }}</p>
            </div>
            <div class="major-foot">
              <span>{{ m.tag }}</span>
              <i>进入 →</i>
            </div>
          </router-link>

          <router-link v-for="m in minorPaths" :key="m.to" :to="m.to" class="path-card minor">
            <span class="minor-no">{{ m.no }}</span>
            <span class="minor-icon" aria-hidden="true">
              <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path :d="m.icon" /></svg>
            </span>
            <h3>{{ m.title }}</h3>
            <p>{{ m.desc }}</p>
            <span class="minor-more">进入 →</span>
          </router-link>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.home { padding-bottom: 64px; }
.container {
  max-width: var(--page-max);
  margin: 0 auto;
  padding: 0 20px;
}

/* ===== 全宽卷首 ===== */
.hero {
  position: relative;
  margin: 0 0 48px;
  padding: 0 0 64px;
  min-height: 580px;
  background: linear-gradient(135deg, #fbf9f4 0%, #f2ede3 100%);
  border-top: 1px solid var(--color-line);
  border-bottom: 1px solid var(--color-line);
  overflow: hidden;
}
.scroll-rod {
  position: absolute;
  left: 0;
  right: 0;
  height: 8px;
  background: linear-gradient(180deg, #c8bba6, #a2937c 45%, #8d7c66);
  z-index: 3;
  box-shadow: 0 1px 4px rgba(60, 50, 35, .2);
}
.rod-top { top: 0; }
.rod-bottom { bottom: 0; }

.ink-scene {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  z-index: 0;
}
.ink-mountain {
  position: absolute;
  left: -10%;
  bottom: 0;
  width: 120%;
  height: 66%;
}
.mountain-far { opacity: .26; animation: mountainDrift 10s ease-in-out infinite alternate; filter: blur(1.5px); }
.mountain-mid { opacity: .34; bottom: -4%; height: 56%; animation: mountainDrift 14s ease-in-out infinite alternate-reverse; filter: blur(1px); }
.mountain-near { opacity: .4; bottom: -10%; height: 46%; animation: mountainDrift 18s ease-in-out infinite alternate; }
@keyframes mountainDrift {
  from { transform: translateX(-7%) translateY(0); }
  to { transform: translateX(7%) translateY(-12px); }
}
.ink-glow {
  position: absolute;
  left: -5%;
  top: -10%;
  width: 62%;
  height: 105%;
  background: radial-gradient(ellipse at 35% 45%, rgba(255,255,250,.9) 0%, rgba(255,252,244,.45) 45%, transparent 72%);
  animation: glowBreathe 8s ease-in-out infinite alternate;
}
@keyframes glowBreathe {
  from { opacity: .7; transform: scale(1); }
  to { opacity: 1; transform: scale(1.06); }
}
.ink-mist {
  position: absolute;
  height: 140px;
  width: 68%;
  border-radius: 50%;
  background: radial-gradient(ellipse, rgba(255,255,255,1) 0%, rgba(255,255,255,.72) 42%, transparent 72%);
  filter: blur(11px);
}
.mist-1 { top: 38%; left: -42%; animation: mistFlow 12s linear infinite -5s; }
.mist-2 { top: 60%; left: -55%; height: 100px; opacity: .85; animation: mistFlow 16s linear infinite -11s; }
.mist-3 { top: 28%; left: -68%; height: 80px; opacity: .7; animation: mistFlow 20s linear infinite -3s; }
@keyframes mistFlow {
  from { transform: translateX(0); }
  to { transform: translateX(320%); }
}
.ripple {
  position: absolute;
  border-radius: 50%;
  width: 130px;
  height: 130px;
  right: 16%;
  bottom: 22%;
  background: radial-gradient(circle, rgba(43, 50, 58, .28) 0%, rgba(43, 50, 58, .13) 40%, rgba(43, 50, 58, .03) 65%, transparent 78%);
  filter: blur(4px);
  opacity: 0;
}
.ripple-1 { animation: inkBloom 4.5s ease-out infinite; }
.ripple-2 { right: 26%; bottom: 30%; animation: inkBloom 4.5s ease-out infinite 1.5s; }
.ripple-3 { right: 10%; bottom: 34%; animation: inkBloom 4.5s ease-out infinite 3s; }
@keyframes inkBloom {
  0% { transform: scale(.15); opacity: 0; }
  18% { opacity: .95; }
  100% { transform: scale(3.2); opacity: 0; }
}
.ink-bird {
  position: absolute;
  left: -10%;
  color: #333a42;
  opacity: .8;
  width: 82px;
  animation: birdFly linear infinite;
}
.ink-bird svg {
  width: 100%;
  display: block;
  animation: wingFlap .38s ease-in-out infinite alternate;
  transform-origin: center;
}
@keyframes wingFlap {
  from { transform: scaleY(.5); }
  to { transform: scaleY(1); }
}
@keyframes birdFly {
  0% { left: -10%; transform: translateY(0) scale(var(--bird-scale, 1)); }
  50% { transform: translateY(-22px) scale(var(--bird-scale, 1)); }
  100% { left: 112%; transform: translateY(8px) scale(var(--bird-scale, 1)); }
}
.ink-leaf {
  position: absolute;
  top: -40px;
  color: #64705e;
  opacity: .6;
  animation: leafFall linear infinite;
}
.ink-leaf svg { display: block; }
@keyframes leafFall {
  0% { transform: translate(0, -40px) rotate(0deg); opacity: 0; }
  10% { opacity: .7; }
  85% { opacity: .55; }
  100% { transform: translate(var(--drift), 520px) rotate(420deg); opacity: 0; }
}
.ink-petal {
  position: absolute;
  top: -30px;
  color: #d79a9a;
  opacity: .55;
  animation: petalFall linear infinite;
}
.ink-petal svg { display: block; }
@keyframes petalFall {
  0% { transform: translate(0, -30px) rotate(0deg); opacity: 0; }
  10% { opacity: .65; }
  85% { opacity: .5; }
  100% { transform: translate(var(--drift), 520px) rotate(360deg); opacity: 0; }
}
.ink-water {
  position: absolute;
  left: 0;
  bottom: 3%;
  width: 200%;
  height: 60px;
  color: #3b444d;
  opacity: .22;
  animation: waterFlow 22s linear infinite;
}
@keyframes waterFlow {
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
}
.ink-boat {
  position: absolute;
  left: -160px;
  bottom: 11%;
  width: 116px;
  color: #2f363e;
  opacity: .52;
  animation: boatSail 26s linear infinite -7s;
}
.ink-boat svg { width: 100%; display: block; }
@keyframes boatSail {
  0% { left: -160px; transform: translateY(0) rotate(-1deg); }
  50% { transform: translateY(-5px) rotate(1deg); }
  100% { left: 105%; transform: translateY(3px) rotate(-1deg); }
}
.ink-fish {
  position: absolute;
  left: -80px;
  width: 54px;
  color: #3b444d;
  opacity: .4;
  animation: fishSwim linear infinite;
}
.ink-fish svg {
  width: 100%;
  display: block;
  transform-origin: 20% 50%;
  animation: fishWag .8s ease-in-out infinite alternate;
}
@keyframes fishWag {
  from { transform: rotate(-4deg); }
  to { transform: rotate(4deg); }
}
@keyframes fishSwim {
  0% { left: -80px; transform: scale(var(--fish-scale, 1)); }
  50% { transform: translateY(-6px) scale(var(--fish-scale, 1)); }
  100% { left: 108%; transform: translateY(4px) scale(var(--fish-scale, 1)); }
}
.ink-bamboo {
  position: absolute;
  right: -10px;
  bottom: 0;
  width: 190px;
  height: 316px;
  color: #3e4a3c;
  opacity: .22;
  transform-origin: 95% 100%;
  animation: bambooSway 6s ease-in-out infinite alternate;
}
@keyframes bambooSway {
  from { transform: rotate(-3deg); }
  to { transform: rotate(3deg); }
}
.ink-touch {
  position: absolute;
  width: 26px;
  height: 26px;
  margin: -13px 0 0 -13px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(45, 50, 56, .22) 0%, rgba(45, 50, 56, .1) 48%, transparent 72%);
  animation: touchBloom 1.4s ease-out forwards;
}
@keyframes touchBloom {
  0% { transform: scale(.3); opacity: .9; }
  100% { transform: scale(3.6); opacity: 0; }
}

.hero-container { position: relative; z-index: 2; padding-top: 34px; }
.hero-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(140, 75, 62, .22);
  color: var(--color-accent);
  font-size: 12px;
  letter-spacing: 3px;
  animation: fadeUp .7s ease both;
}
.hero-vol { font-family: var(--font-serif); }

.hero-inner {
  position: relative;
  z-index: 2;
  max-width: 620px;
  padding: 62px 0 0;
}
.title {
  margin: 0 0 22px;
  font-family: var(--font-serif);
  font-size: 60px;
  line-height: 1.25;
  font-weight: 600;
  letter-spacing: 2px;
  color: var(--color-ink);
  animation: titleFloat 7s ease-in-out 1.6s infinite alternate;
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
@keyframes titleFloat {
  from { transform: translateY(0); }
  to { transform: translateY(-5px); }
}
.lead {
  margin: 0 0 32px;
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
  padding: 12px 28px;
  border-radius: var(--radius-sm);
  font-size: 14px;
  text-decoration: none;
  transition: all 0.2s;
}
.btn.primary { background: var(--color-accent); color: #fff; box-shadow: 0 4px 14px rgba(140, 75, 62, .22); }
.btn.primary:hover { background: #753a2f; transform: translateY(-2px); }
.btn.ghost { border: 1px solid var(--color-line); color: var(--color-ink); background: rgba(255,255,255,.55); }
.btn.ghost:hover { border-color: var(--color-accent); color: var(--color-accent); transform: translateY(-2px); }

.seal {
  position: absolute;
  right: 20px;
  top: 86px;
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
  animation: sealStamp .7s cubic-bezier(.2,1.4,.4,1) 1.1s forwards, sealFloat 5s ease-in-out 1.9s infinite alternate;
}
@keyframes sealStamp {
  0% { opacity: 0; transform: scale(1.6) rotate(-14deg); }
  60% { opacity: .85; }
  100% { opacity: .75; transform: scale(1) rotate(-4deg); }
}
@keyframes sealFloat {
  from { transform: rotate(-4deg) translateY(0); }
  to { transform: rotate(-4deg) translateY(-6px); }
}

/* 卷首底部导览条 */
.hero-dock {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 8px;
  z-index: 3;
  background: rgba(250, 247, 240, .82);
  backdrop-filter: blur(8px);
  border-top: 1px solid rgba(140, 75, 62, .16);
}
.dock-inner {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
}
.dock-link {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 16px 20px;
  color: var(--color-ink);
  font-size: 14px;
  text-decoration: none;
  border-right: 1px solid var(--color-line);
  transition: background .2s, color .2s;
}
.dock-link:first-child { padding-left: 0; }
.dock-link:last-child { border-right: 0; }
.dock-link:hover { background: rgba(140, 75, 62, .06); color: var(--color-accent); }
.dock-no {
  font-family: var(--font-serif);
  font-size: 12px;
  color: var(--color-accent);
}
.dock-link i {
  margin-left: auto;
  font-style: normal;
  color: var(--color-accent);
  transition: transform .2s;
}
.dock-link:hover i { transform: translateX(4px); }

/* ===== 主体 ===== */
.section { margin-bottom: 54px; scroll-margin-top: 90px; }
.section:last-child { margin-bottom: 0; }
.reveal {
  opacity: 0;
  transform: translateY(22px);
  transition: opacity .7s ease, transform .7s ease;
}
.reveal.revealed { opacity: 1; transform: translateY(0); }

.section-head {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 22px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--color-line);
}
.section-index {
  font-family: var(--font-serif);
  font-size: 13px;
  color: var(--color-accent);
  letter-spacing: 1px;
}
.section-head h2 {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 24px;
  font-weight: 600;
  white-space: nowrap;
}
.path-line {
  flex: 1;
  height: 1px;
  background: var(--color-line);
}
.section-more {
  color: var(--color-accent);
  font-size: 13px;
  text-decoration: none;
  white-space: nowrap;
}

/* 焦点展区 */
.spotlight {
  display: grid;
  grid-template-columns: 1.55fr 1fr;
  gap: 18px;
  min-height: 400px;
}
.spotlight-main {
  position: relative;
  display: block;
  overflow: hidden;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-paper);
  text-decoration: none;
  color: inherit;
}
.spotlight-main img {
  width: 100%;
  height: 100%;
  position: absolute;
  inset: 0;
  object-fit: cover;
  transition: transform .7s ease;
}
.spotlight-main:hover img { transform: scale(1.05); }
.spotlight-shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, transparent 45%, rgba(24, 26, 28, .72) 100%);
}
.spotlight-caption {
  position: absolute;
  left: 28px;
  right: 28px;
  bottom: 24px;
  color: #fff;
}
.spotlight-theme {
  display: inline-block;
  padding: 3px 10px;
  border: 1px solid rgba(255,255,255,.45);
  border-radius: 3px;
  font-size: 11px;
  letter-spacing: 2px;
  margin-bottom: 10px;
}
.spotlight-caption h3 {
  margin: 0 0 8px;
  font-family: var(--font-serif);
  font-size: 30px;
  font-weight: 600;
  letter-spacing: 2px;
}
.spotlight-caption p {
  margin: 0;
  font-size: 12px;
  opacity: .82;
}
.spotlight-list {
  display: grid;
  grid-template-rows: repeat(3, 1fr);
  gap: 14px;
}
.spotlight-item {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 10px;
  background: var(--color-card);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  text-decoration: none;
  color: inherit;
  transition: transform .2s, border-color .2s, box-shadow .2s;
  overflow: hidden;
}
.spotlight-item:hover {
  transform: translateX(3px);
  border-color: var(--color-accent);
  box-shadow: var(--shadow-card);
}
.spotlight-item img {
  width: 96px;
  height: 100%;
  min-height: 104px;
  object-fit: cover;
  border-radius: 4px;
  flex: 0 0 auto;
}
.spotlight-item-text { min-width: 0; }
.spotlight-item-text h4 {
  margin: 0 0 6px;
  font-family: var(--font-serif);
  font-size: 16px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.spotlight-item-text p {
  margin: 0;
  color: var(--color-muted);
  font-size: 12px;
}
.spotlight-arrow {
  margin-left: auto;
  padding-right: 6px;
  color: var(--color-accent);
  font-size: 16px;
}

/* 非对称板块卡 */
.path-grid {
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  gap: 16px;
}
.path-card {
  text-decoration: none;
  color: inherit;
  display: block;
  overflow: hidden;
  transition: transform .25s, box-shadow .25s, border-color .25s;
}
.path-card.major {
  grid-column: span 6;
  min-height: 220px;
  padding: 26px 30px 22px;
  background: linear-gradient(135deg, #2c333b 0%, #1f252b 100%);
  border: 1px solid #2c333b;
  border-radius: var(--radius-md);
  color: #f5f1e8;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  position: relative;
}
.path-card.major::after {
  content: '';
  position: absolute;
  right: -40px;
  bottom: -60px;
  width: 200px;
  height: 200px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(184, 64, 44, .18) 0%, transparent 70%);
  transition: transform .5s ease;
}
.path-card.major:hover {
  transform: translateY(-5px);
  box-shadow: 0 14px 32px rgba(31, 37, 43, .24);
}
.path-card.major:hover::after { transform: scale(1.3); }
.major-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.major-no {
  font-family: var(--font-serif);
  font-size: 14px;
  color: #d98b78;
  letter-spacing: 2px;
}
.major-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 50px;
  height: 50px;
  border: 1px solid rgba(217, 139, 120, .35);
  border-radius: 10px;
  color: #e3a08d;
  background: rgba(217, 139, 120, .08);
  transition: transform .3s ease;
}
.major-icon svg { width: 28px; height: 28px; }
.path-card.major:hover .major-icon { transform: scale(1.1) rotate(-5deg); }
.major-body h3 {
  margin: 0 0 8px;
  font-family: var(--font-serif);
  font-size: 28px;
  font-weight: 600;
  letter-spacing: 2px;
}
.major-body p {
  margin: 0;
  font-size: 13px;
  line-height: 1.8;
  color: rgba(245, 241, 232, .72);
}
.major-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 14px;
  border-top: 1px solid rgba(255,255,255,.12);
  font-size: 12px;
  color: rgba(245, 241, 232, .6);
}
.major-foot i {
  font-style: normal;
  color: #e3a08d;
  font-size: 13px;
  transition: transform .25s;
}
.path-card.major:hover .major-foot i { transform: translateX(5px); }

.path-card.minor {
  grid-column: span 3;
  padding: 22px 20px 20px;
  background: var(--color-card);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-card);
}
.path-card.minor:hover {
  transform: translateY(-4px);
  border-color: var(--color-accent);
  box-shadow: 0 8px 24px rgba(31, 35, 40, .1);
}
.minor-no {
  display: block;
  color: var(--color-accent);
  font-family: var(--font-serif);
  font-size: 12px;
  margin-bottom: 12px;
}
.minor-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  margin-bottom: 14px;
  border: 1px solid rgba(140, 75, 62, .2);
  border-radius: 8px;
  color: var(--color-accent);
  background: rgba(140, 75, 62, .04);
  transition: transform .3s ease, background .3s ease;
}
.minor-icon svg { width: 24px; height: 24px; }
.path-card.minor:hover .minor-icon { transform: scale(1.08) rotate(-4deg); background: rgba(140, 75, 62, .1); }
.path-card.minor h3 {
  margin: 0 0 10px;
  font-family: var(--font-serif);
  font-size: 19px;
}
.path-card.minor p {
  margin: 0 0 16px;
  color: var(--color-ink-light);
  font-size: 13px;
  line-height: 1.75;
}
.minor-more {
  color: var(--color-accent);
  font-size: 13px;
  transition: transform .25s;
  display: inline-block;
}
.path-card.minor:hover .minor-more { transform: translateX(4px); }

@media (max-width: 1100px) {
  .spotlight { grid-template-columns: 1fr; min-height: 0; }
  .spotlight-main { min-height: 320px; }
  .spotlight-list { grid-template-rows: none; grid-template-columns: repeat(3, 1fr); }
  .spotlight-item { flex-direction: column; align-items: stretch; }
  .spotlight-item img { width: 100%; height: 110px; min-height: 0; }
  .spotlight-arrow { display: none; }
}

@media (max-width: 900px) {
  .hero { min-height: 520px; padding-bottom: 64px; }
  .title { font-size: 42px; }
  .seal { right: 20px; top: 80px; width: 60px; height: 60px; font-size: 18px; }
  .path-card.major { grid-column: span 12; }
  .path-card.minor { grid-column: span 6; }
}

@media (max-width: 600px) {
  .hero { min-height: 470px; }
  .hero-inner { padding-top: 42px; }
  .title { font-size: 32px; }
  .lead { font-size: 14px; }
  .seal { display: none; }
  .dock-inner { grid-template-columns: 1fr; }
  .dock-link { padding: 12px 0; border-right: 0; border-bottom: 1px solid var(--color-line); }
  .dock-link:last-child { border-bottom: 0; }
  .spotlight-list { grid-template-columns: 1fr; }
  .spotlight-item { flex-direction: row; align-items: center; }
  .spotlight-item img { width: 96px; height: 80px; }
  .spotlight-arrow { display: block; }
  .path-card.minor { grid-column: span 12; }
}

/* 尊重减少动态效果的偏好：只让文字入场直接到位，水墨画面动态保留 */
@media (prefers-reduced-motion: reduce) {
  .title-char,
  .seal,
  .hero-meta,
  .lead,
  .actions,
  .reveal {
    animation-duration: .01ms !important;
    animation-iteration-count: 1 !important;
    transition: none !important;
    opacity: 1 !important;
    transform: none !important;
  }
}
</style>

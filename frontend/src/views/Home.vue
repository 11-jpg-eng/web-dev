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
  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  if (revealObserver) revealObserver.disconnect()
})

const featured = computed(() => {
  const d = data.value
  const list = Array.isArray(d) ? d : Array.isArray(d?.list) ? d.list : []
  return list.slice(0, 4)
})
watch(featured, () => nextTick(observeReveals))

/* ===== 导览 ===== */
const navItems = [
  { id: 'appreciate', label: '赏析路径' },
  { id: 'practice', label: '动手之路' },
  { id: 'featured', label: '精选名迹' }
]
const activeSection = ref('appreciate')
function onScroll() {
  let cur = navItems[0].id
  for (const item of navItems) {
    const el = document.getElementById(item.id)
    if (el && el.getBoundingClientRect().top <= 180) cur = item.id
  }
  activeSection.value = cur
}
function goSection(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

/* ===== 模块 ===== */
const modules = [
  { to: '/painters', no: '壹', title: '文人群体', desc: '观其生平，察其思想，识一代文人风骨。', mark: '人',
    icon: 'M16 6a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z M8 28c0-5 3.6-8 8-8s8 3 8 8' },
  { to: '/paintings', no: '贰', title: '传世作品', desc: '以画框观名迹，细读构图、题跋与评析。', mark: '画',
    icon: 'M4 6h24v20H4z M7 22l6-7 4 4 4-6 4 5' },
  { to: '/brush', no: '叁', title: '笔墨图式', desc: '析线条疏密、点簇聚散与留白之境。', mark: '墨',
    icon: 'M16 4c-4 6-7 10-7 14a7 7 0 0 0 14 0c0-4-3-8-7-14Z' },
  { to: '/learn', no: '肆', title: '跟着学画', desc: '选一幅名迹，分步看它画成，再亲手试笔。', mark: '学',
    icon: 'M5 7h9a3 3 0 0 1 3 3v16a3 3 0 0 0-3-3H5z M27 7h-9a3 3 0 0 0-3 3v16a3 3 0 0 1 3-3h9z' },
  { to: '/pixel-lab', no: '伍', title: '拼豆工坊', desc: '以墨为珠、以皴点染为笔，拼临一幅名画。', mark: '拼',
    icon: 'M5 5h8v8H5z M19 5h8v8h-8z M5 19h8v8H5z M19 19h8v8h-8z' },
  { to: '/levels', no: '陆', title: '图式闯关', desc: '以笔墨图式为笔，逐格临摹名迹，闯关习得画法。', mark: '关',
    icon: 'M9 4h14v24H9z M13 10h6 M13 16h6 M13 22h4' }
]
const appreciatePaths = modules.slice(0, 3)
const practicePaths = modules.slice(3)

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
// 飞鸟：更大更快，负延时让打开瞬间就有鸟在画面里
const birds = [
  { id: 1, top: '15%', scale: 1.3, duration: 10, delay: -2 },
  { id: 2, top: '27%', scale: 0.85, duration: 13, delay: -6 },
  { id: 3, top: '11%', scale: 1.05, duration: 12, delay: -9 },
  { id: 4, top: '37%', scale: 0.7, duration: 15, delay: -11 },
  { id: 5, top: '21%', scale: 0.95, duration: 11, delay: -4 }
]
// 桃花瓣（与竹叶错落飘落）
const petals = Array.from({ length: 10 }, (_, i) => ({
  id: i,
  left: Math.random() * 100,
  size: 8 + Math.random() * 9,
  delay: -(Math.random() * 11),
  duration: 9 + Math.random() * 8,
  drift: (Math.random() - 0.5) * 140
}))
// 游鱼
const fishes = [
  { id: 1, bottom: '7%', scale: 1, duration: 22, delay: -5 },
  { id: 2, bottom: '12%', scale: 0.72, duration: 28, delay: -16 }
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
    <!-- ===== 全宽沉浸式卷首 ===== -->
    <section class="hero" @mousemove="onHeroMove">
      <div class="ink-scene" aria-hidden="true">
        <!-- 柔光基底：让左侧文字区更亮、画面更干净 -->
        <div class="ink-glow"></div>
        <!-- 三层远山：水墨渐层 + 明显反向视差 + 呼吸 -->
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
        <!-- 流动云雾：快速掠过山峦 -->
        <div class="ink-mist mist-1"></div>
        <div class="ink-mist mist-2"></div>
        <div class="ink-mist mist-3"></div>
        <!-- 墨滴入水 -->
        <span class="ripple ripple-1"></span>
        <span class="ripple ripple-2"></span>
        <span class="ripple ripple-3"></span>
        <!-- 飞鸟掠过 -->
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
        <!-- 飘落桃花瓣 -->
        <div v-for="p in petals" :key="'p' + p.id" class="ink-petal"
          :style="{ left: p.left + '%', animationDuration: p.duration + 's', animationDelay: p.delay + 's', '--drift': p.drift + 'px' }">
          <svg :style="{ width: p.size + 'px' }" viewBox="0 0 20 20">
            <path d="M10 2 Q 18 6 14 16 Q 10 19 6 16 Q 2 6 10 2 Z" fill="currentColor" />
          </svg>
        </div>
        <!-- 水波流线 -->
        <svg class="ink-water" viewBox="0 0 2880 60" preserveAspectRatio="none">
          <path d="M0 30 Q 180 16 360 30 T 720 30 T 1080 30 T 1440 30 T 1800 30 T 2160 30 T 2520 30 T 2880 30" fill="none" stroke="currentColor" stroke-width="1.2" />
        </svg>
        <!-- 一叶扁舟 -->
        <div class="ink-boat">
          <svg viewBox="0 0 130 54">
            <path d="M8 34 Q 65 48 122 34 Q 106 44 65 44 Q 24 44 8 34 Z" fill="currentColor" />
            <path d="M55 34 Q 55 14 72 14 Q 82 20 82 34 Z" fill="currentColor" opacity=".75" />
            <path d="M38 34 L32 14 M32 14 L26 38" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" />
          </svg>
        </div>
        <!-- 游鱼戏水 -->
        <div v-for="f in fishes" :key="'f' + f.id" class="ink-fish"
          :style="{ bottom: f.bottom, '--fish-scale': f.scale, animationDuration: f.duration + 's', animationDelay: f.delay + 's' }">
          <svg viewBox="0 0 64 26">
            <path d="M8 13 Q 26 2 44 13 Q 26 24 8 13 Z" fill="currentColor" />
            <path d="M44 13 L60 4 L60 22 Z" fill="currentColor" />
            <circle cx="18" cy="11" r="1.2" fill="#f6f1e8" />
          </svg>
        </div>
        <!-- 摇曳墨竹 -->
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
        <!-- 鼠标落墨 -->
        <span v-for="s in inkSpots" :key="s.id" class="ink-touch" :style="{ left: s.x + 'px', top: s.y + 'px' }"></span>
      </div>

      <span class="scroll-rod rod-top" aria-hidden="true"></span>
      <span class="scroll-rod rod-bottom" aria-hidden="true"></span>

      <div class="container hero-container">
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
      </div>
    </section>

    <!-- ===== 主体：左侧导览 + 右侧内容 ===== -->
    <div class="container main-layout">
      <aside class="side-nav">
        <div class="side-nav-inner">
          <p class="side-label">快速导览</p>
          <button v-for="item in navItems" :key="item.id" class="side-link"
            :class="{ active: activeSection === item.id }" @click="goSection(item.id)">
            <span class="side-dot"></span>{{ item.label }}
          </button>
        </div>
      </aside>

      <div class="main-col">
        <section id="appreciate" class="section reveal">
          <header class="section-head">
            <span class="path-seal">赏</span>
            <h2>三条赏析路径</h2>
            <span class="path-line"></span>
          </header>
          <div class="module-grid">
            <router-link v-for="m in appreciatePaths" :key="m.to" :to="m.to" class="module-card">
              <span class="module-no">{{ m.no }}</span>
              <span class="module-mark" aria-hidden="true">{{ m.mark }}</span>
              <span class="module-icon" aria-hidden="true">
                <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path :d="m.icon" /></svg>
              </span>
              <h3>{{ m.title }}</h3>
              <p>{{ m.desc }}</p>
              <span class="module-more">进入 →</span>
            </router-link>
          </div>
        </section>

        <section id="practice" class="section reveal">
          <header class="section-head">
            <span class="path-seal">习</span>
            <h2>三条动手之路</h2>
            <span class="path-line"></span>
          </header>
          <div class="module-grid">
            <router-link v-for="m in practicePaths" :key="m.to" :to="m.to" class="module-card">
              <span class="module-no">{{ m.no }}</span>
              <span class="module-mark" aria-hidden="true">{{ m.mark }}</span>
              <span class="module-icon" aria-hidden="true">
                <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path :d="m.icon" /></svg>
              </span>
              <h3>{{ m.title }}</h3>
              <p>{{ m.desc }}</p>
              <span class="module-more">进入 →</span>
            </router-link>
          </div>
        </section>

        <section id="featured" class="section reveal" v-if="featured.length">
          <header class="section-head">
            <span class="path-seal">观</span>
            <h2>精选名迹</h2>
            <span class="path-line"></span>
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
                <p v-if="p.keywords" class="feature-tags">{{ p.keywords.split(',').slice(0, 2).join(' · ') }}</p>
              </div>
            </router-link>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
.home { padding-bottom: 60px; }
.container {
  max-width: var(--page-max);
  margin: 0 auto;
  padding: 0 20px;
}

/* ===== 全宽卷首 ===== */
.hero {
  position: relative;
  margin: 0 0 46px;
  padding: 72px 0;
  min-height: 500px;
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
/* 大幅位移 + 短周期，三层反向视差一眼可见 */
.mountain-far { opacity: .26; animation: mountainDrift 10s ease-in-out infinite alternate; filter: blur(1.5px); }
.mountain-mid { opacity: .34; bottom: -4%; height: 56%; animation: mountainDrift 14s ease-in-out infinite alternate-reverse; filter: blur(1px); }
.mountain-near { opacity: .4; bottom: -10%; height: 46%; animation: mountainDrift 18s ease-in-out infinite alternate; }
@keyframes mountainDrift {
  from { transform: translateX(-7%) translateY(0); }
  to { transform: translateX(7%) translateY(-12px); }
}
/* 柔光基底 + 缓慢呼吸 */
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

/* 流动云雾 */
.ink-mist {
  position: absolute;
  height: 140px;
  width: 68%;
  border-radius: 50%;
  background: radial-gradient(ellipse, rgba(255,255,255,1) 0%, rgba(255,255,255,.72) 42%, transparent 72%);
  filter: blur(7px);
}
.mist-1 { top: 38%; left: -42%; animation: mistFlow 12s linear infinite -5s; }
.mist-2 { top: 60%; left: -55%; height: 100px; opacity: .85; animation: mistFlow 16s linear infinite -11s; }
.mist-3 { top: 28%; left: -68%; height: 80px; opacity: .7; animation: mistFlow 20s linear infinite -3s; }
@keyframes mistFlow {
  from { transform: translateX(0); }
  to { transform: translateX(320%); }
}

/* 墨滴入水 */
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

/* 飞鸟掠过 */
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

/* 飘落竹叶 */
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

/* 飘落桃花瓣 */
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

/* 水波流线 */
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

/* 一叶扁舟 */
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

/* 游鱼戏水 */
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

/* 摇曳墨竹 */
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

/* 鼠标落墨 */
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

.hero-container { position: relative; z-index: 2; }
.hero-inner { position: relative; z-index: 2; max-width: 560px; }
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
  font-size: 50px;
  line-height: 1.3;
  font-weight: 600;
  color: var(--color-ink);
}
.title-char {
  display: inline-block;
  opacity: 0;
  animation: inkWrite .9s cubic-bezier(.2,.7,.3,1) forwards;
}
/* 标题写完后持续轻微浮动，保持"活"的感觉 */
.hero-inner .title {
  animation: titleFloat 7s ease-in-out 1.6s infinite alternate;
}
@keyframes titleFloat {
  from { transform: translateY(0); }
  to { transform: translateY(-5px); }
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
.btn.primary { background: var(--color-accent); color: #fff; }
.btn.primary:hover { background: #753a2f; transform: translateY(-2px); }
.btn.ghost { border: 1px solid var(--color-line); color: var(--color-ink); background: transparent; }
.btn.ghost:hover { border-color: var(--color-accent); color: var(--color-accent); transform: translateY(-2px); }

.seal {
  position: absolute;
  right: 20px;
  top: -14px;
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
@keyframes sealFloat {
  from { transform: rotate(-4deg) translateY(0); }
  to { transform: rotate(-4deg) translateY(-6px); }
}
@keyframes sealStamp {
  0% { opacity: 0; transform: scale(1.6) rotate(-14deg); }
  60% { opacity: .85; }
  100% { opacity: .75; transform: scale(1) rotate(-4deg); }
}

/* ===== 左侧导览 + 右侧内容 ===== */
.main-layout {
  display: grid;
  grid-template-columns: 150px minmax(0, 1fr);
  gap: 30px;
  align-items: start;
}
.side-nav {
  position: sticky;
  top: calc(var(--header-height) + 22px);
}
.side-label {
  margin: 0 0 12px;
  color: var(--color-muted);
  font-size: 12px;
  letter-spacing: 2px;
}
.side-nav-inner { border-left: 1px solid var(--color-line); }
.side-link {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  padding: 10px 0 10px 14px;
  margin-left: -1px;
  border: 0;
  border-left: 2px solid transparent;
  background: transparent;
  color: var(--color-muted);
  font-family: inherit;
  font-size: 14px;
  text-align: left;
  cursor: pointer;
  transition: color .2s, border-color .2s, background .2s;
}
.side-link:hover { color: var(--color-ink); background: rgba(140, 75, 62, .04); }
.side-link.active {
  color: var(--color-accent);
  border-left-color: var(--color-accent);
  font-weight: 600;
}
.side-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: currentColor;
  opacity: .65;
}

.section { margin-bottom: 46px; scroll-margin-top: 90px; }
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
  gap: 12px;
  margin-bottom: 18px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--color-line);
}
.section-head h2 {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 22px;
  font-weight: 600;
  white-space: nowrap;
}
.path-seal {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border: 1px solid var(--color-accent);
  border-radius: 3px;
  color: var(--color-accent);
  font-family: var(--font-serif);
  font-size: 15px;
  flex: 0 0 auto;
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

.module-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
}
.module-card {
  position: relative;
  display: block;
  padding: 28px 24px 24px;
  background: var(--color-card);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-card);
  text-decoration: none;
  color: inherit;
  transition: transform 0.2s, box-shadow 0.2s, border-color 0.2s;
  overflow: hidden;
}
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
.module-card:hover::before { width: 300px; height: 300px; }
.module-card:hover {
  transform: translateY(-4px);
  border-color: var(--color-accent);
  box-shadow: 0 8px 24px rgba(31, 35, 40, 0.1);
}
.module-no {
  display: block;
  color: var(--color-accent);
  font-family: var(--font-serif);
  font-size: 13px;
  margin-bottom: 12px;
  position: relative;
  z-index: 1;
}
.module-mark {
  position: absolute;
  right: 16px;
  top: 14px;
  font-family: var(--font-serif);
  font-size: 68px;
  color: rgba(140, 75, 62, 0.05);
  line-height: 1;
  pointer-events: none;
  transition: transform .5s ease, color .5s ease;
}
.module-card:hover .module-mark {
  transform: rotate(-8deg) scale(1.08);
  color: rgba(140, 75, 62, 0.1);
}
.module-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  margin-bottom: 14px;
  border: 1px solid rgba(140, 75, 62, .2);
  border-radius: 8px;
  color: var(--color-accent);
  background: rgba(140, 75, 62, .04);
  position: relative;
  z-index: 1;
  transition: transform .3s ease, background .3s ease;
}
.module-icon svg { width: 26px; height: 26px; }
.module-card:hover .module-icon {
  transform: scale(1.08) rotate(-4deg);
  background: rgba(140, 75, 62, .1);
}
.module-card h3 {
  margin: 0 0 10px;
  font-family: var(--font-serif);
  font-size: 20px;
  position: relative;
  z-index: 1;
}
.module-card p {
  margin: 0 0 18px;
  color: var(--color-ink-light);
  font-size: 13px;
  line-height: 1.75;
  position: relative;
  z-index: 1;
}
.module-more {
  display: inline-block;
  color: var(--color-accent);
  font-size: 13px;
  position: relative;
  z-index: 1;
  transition: transform .25s ease;
}
.module-card:hover .module-more { transform: translateX(5px); }

.feature-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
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
.feature-card:hover .feature-img img { transform: scale(1.06); }
.feature-ph { color: var(--color-muted); font-family: var(--font-serif); font-size: 15px; letter-spacing: 2px; }
.feature-meta { padding: 12px 14px 16px; }
.feature-meta h4 { margin: 0 0 5px; font-family: var(--font-serif); font-size: 15px; }
.feature-meta p { margin: 0; color: var(--color-muted); font-size: 12px; }
.feature-tags {
  margin-top: 7px !important;
  padding-top: 7px;
  border-top: 1px dashed var(--color-line);
  color: var(--color-ink-light) !important;
}

@media (max-width: 1100px) {
  .module-grid { grid-template-columns: repeat(2, 1fr); }
  .feature-grid { grid-template-columns: repeat(2, 1fr); }
}

@media (max-width: 900px) {
  .hero { padding: 56px 0; min-height: 440px; }
  .title { font-size: 38px; }
  .seal { right: 20px; top: -10px; width: 60px; height: 60px; font-size: 18px; }
  .main-layout { grid-template-columns: 1fr; gap: 0; }
  .side-nav { display: none; }
}

@media (max-width: 600px) {
  .hero { padding: 44px 0; min-height: 400px; }
  .title { font-size: 30px; }
  .lead { font-size: 14px; }
  .module-grid { grid-template-columns: 1fr; }
  .feature-grid { grid-template-columns: repeat(2, 1fr); gap: 12px; }
  .seal { display: none; }
}

/* 尊重减少动态效果的偏好：只让文字入场直接到位，水墨画面动态保留 */
@media (prefers-reduced-motion: reduce) {
  .title-char,
  .seal,
  .eyebrow,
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

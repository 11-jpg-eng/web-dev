<script setup>
import { computed, nextTick, onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

/* ===== 游戏化开场：8 位全身立绘 + 背景音乐 ===== */
const router = useRouter()
const gameStands = [
  { name: '王维', hid: 1, img: '/game/standee1.png' },
  { name: '苏轼', hid: 2, img: '/game/standee2.png' },
  { name: '黄公望', hid: 3, img: '/game/standee3.png' },
  { name: '倪瓒', hid: 4, img: '/game/standee4.png' },
  { name: '赵孟頫', hid: 32, img: '/game/standee5.png' },
  { name: '沈周', hid: 44, img: '/game/standee6.png' },
  { name: '文徵明', hid: 45, img: '/game/standee7.png' },
  { name: '朱耷', hid: 55, img: '/game/standee8.png' }
]
const gameTitle = '中国文人画'.split('')

/* ===== 名画细观：放大镜 + 4D 视差立体观画 ===== */
const masterArt = '/images/p1.png'
const artHover = ref(false)
const artLens = ref({ x: 50, y: 50 })      // 鼠标在画中的百分比位置
const artTilt = ref({ rx: 0, ry: 0 })      // 3D 倾斜角度
const artStage = ref({ w: 0, h: 0 })       // 画幅实际尺寸
const LENS_SIZE = 190                     // 放大镜直径 px
const ART_ZOOM = 3.6                      // 放大倍率

const artTiltStyle = computed(() => ({
  transform: `rotateX(${artTilt.value.rx}deg) rotateY(${artTilt.value.ry}deg) scale(1.02)`
}))
// 各层随鼠标产生不同位移，形成 4D 立体观感（2D 位移，避免多层 3D 叠加畸变）
function artLayer(factor) {
  const dx = (artLens.value.x - 50) * factor
  const dy = (artLens.value.y - 50) * factor
  return { transform: `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px)` }
}
const lensBoxStyle = computed(() => ({
  left: artLens.value.x + '%',
  top: artLens.value.y + '%'
}))
const lensCanvasStyle = computed(() => {
  const w = artStage.value.w * ART_ZOOM
  const h = artStage.value.h * ART_ZOOM
  const tx = -(artLens.value.x / 100) * w + LENS_SIZE / 2
  const ty = -(artLens.value.y / 100) * h + LENS_SIZE / 2
  return { width: w + 'px', height: h + 'px', transform: `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px)` }
})
function onArtMove(e) {
  const rect = e.currentTarget.getBoundingClientRect()
  artStage.value = { w: rect.width, h: rect.height }
  const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width))
  const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height))
  artLens.value = { x: px * 100, y: py * 100 }
  artTilt.value = { rx: (0.5 - py) * 3.2, ry: (px - 0.5) * 4.5 }
}
function onArtLeave() {
  artHover.value = false
  artLens.value = { x: 50, y: 50 }
  artTilt.value = { rx: 0, ry: 0 }
}
const skyStars = Array.from({ length: 60 }, (_, i) => ({
  id: i, left: Math.random() * 100, top: Math.random() * 100,
  size: 1 + Math.random() * 2, delay: -(Math.random() * 5), dur: 2 + Math.random() * 4
}))
/* ===== 飘落文人：从画面顶端缓缓坠到底端，循环往复 ===== */
const fallingLiterati = Array.from({ length: 12 }, (_, i) => ({
  id: i,
  img: gameStands[i % gameStands.length].img,
  name: gameStands[i % gameStands.length].name,
  left: 3 + Math.random() * 94,          // 水平位置 %
  size: 46 + Math.random() * 46,         // 立绘宽度 px
  delay: -(Math.random() * 18),          // 负数延迟，页面打开即分布在不同高度
  dur: 12 + Math.random() * 10,          // 下落时长 s
  sway: 20 + Math.random() * 55,         // 左右摆动幅度 px
  spin: (Math.random() - 0.5) * 70,      // 旋转角度 deg
  opacity: 0.22 + Math.random() * 0.28   // 半透明，作背景点缀
}))
const musicOn = ref(false)
let bgm = null
function toggleMusic() {
  if (!bgm) {
    bgm = new Audio('/game/bgm.wav')
    bgm.loop = true
    bgm.volume = 0.45
  }
  if (musicOn.value) { bgm.pause(); musicOn.value = false }
  else { bgm.play().then(() => { musicOn.value = true }).catch(() => {}) }
}
/* ===== 绚烂跳转过渡页 ===== */
const transition = ref(null) // { label, icon }
let transTimer = null
let transTimer2 = null
function playTransition(label, icon, done) {
  transition.value = { label, icon }
  clearTimeout(transTimer); clearTimeout(transTimer2)
  transTimer = setTimeout(() => {
    if (done) done()
    transTimer2 = setTimeout(() => { transition.value = null }, 420)
  }, 780)
}
function goScene(path, label, icon) {
  playTransition(label || '前往', icon || '✦', () => router.push(path))
}
function openStand(hid, name) { goScene('/painters/' + hid, name, '🖼️') }
function openPortal(path, label, icon) { goScene(path, label, icon) }

/* ===== 游戏大厅 Hub ===== */
const hubStage = ref('home') // home 直接进六张选关卡；保留 splash/hub 封面代码备用
function enterHub() {
  playTransition('雅集大厅', '✦', () => { hubStage.value = 'hub'; nextTick(observeReveals) })
}
function backToSplash() {
  playTransition('欢迎再来', '◈', () => { hubStage.value = 'splash' })
}
const portals = [
  { key: 'painters', no: '01', title: '画家与作品', en: 'PAINTERS & WORKS', desc: '64 位文人真容与传世名迹，逐一收藏', icon: '🖼️', path: '/gallery', color: 'c1',
    art: '/images/p23.png' },
  { key: 'brush', no: '02', title: '笔墨图式', en: 'BRUSH & STYLE', desc: '皴、点、染、留白，读懂线条的秘密', icon: '🖌️', path: '/brush', color: 'c2',
    art: '/images/p15.png' },
  { key: 'learn', no: '03', title: '学作画', en: 'LEARN PAINTING', desc: '分步演示，亲手试笔，从零画一幅', icon: '✍️', path: '/learn', color: 'c3',
    art: '/images/p13.png' },
  { key: 'pixel', no: '04', title: '拼豆工坊', en: 'PIXEL LAB', desc: '用墨色拼珠，临摹一幅名画', icon: '🧩', path: '/pixel-lab', color: 'c4',
    art: '/images/p49.png' },
  { key: 'levels', no: '05', title: '图式闯关', en: 'CHALLENGE', desc: '描红跟画，实时纠错，闯关升级', icon: '⚔️', path: '/levels', color: 'c5',
    art: '/images/p39.png' }
]
function enterPortal(path, label, icon) { openPortal(path, label, icon) }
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
const VISIT_KEY = 'ink-home-visited-v1'
const visited = ref([])
function autoStartBgm() {
  if (bgm || musicOn.value) return
  bgm = new Audio('/game/bgm.wav')
  bgm.loop = true
  bgm.volume = 0.45
  bgm.play().then(() => { musicOn.value = true }).catch(() => {
    // 浏览器拦截自动播放：等首次用户交互再试
    window.addEventListener('pointerdown', firstTry, { once: true })
  })
}
function firstTry() {
  if (bgm) bgm.play().then(() => { musicOn.value = true }).catch(() => {})
}
onMounted(() => {
  run()
  observeReveals()
  try {
    const saved = JSON.parse(localStorage.getItem(VISIT_KEY) || '[]')
    if (Array.isArray(saved)) visited.value = saved
  } catch (_) {}
  autoStartBgm()
})
onBeforeUnmount(() => {
  if (revealObserver) revealObserver.disconnect()
  window.removeEventListener('pointerdown', firstTry)
  clearTimeout(transTimer); clearTimeout(transTimer2)
  if (bgm) { bgm.pause(); bgm = null }
})

function markVisited(to) {
  if (visited.value.includes(to)) return
  visited.value.push(to)
  try { localStorage.setItem(VISIT_KEY, JSON.stringify(visited.value)) } catch (_) {}
}
function visitedIn(items) {
  return items.filter(m => visited.value.includes(m.to)).length
}

const allPaintings = computed(() => {
  const d = data.value
  return Array.isArray(d) ? d : Array.isArray(d?.list) ? d.list : Array.isArray(d?.data) ? d.data : []
})
const galleryPage = ref(0)
const featured = computed(() => {
  const list = allPaintings.value
  if (!list.length) return []
  const start = (galleryPage.value * 4) % list.length
  return Array.from({ length: Math.min(4, list.length) }, (_, i) => list[(start + i) % list.length])
})
function nextGallery() { galleryPage.value++ }
watch(featured, () => nextTick(observeReveals))

/* ===== 游戏式关卡：每个入口只出现一次，分赏析 / 动手两条路线 ===== */
const routes = [
  {
    name: '赏析路线',
    en: 'APPRECIATE',
    items: [
      { to: '/painters', no: '01', title: '文人群体', desc: '认识画家与他们的故事', tag: '人物',
        art: '/images/p23.png', artName: '泼墨仙人图',
        icon: 'M16 6a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z M8 28c0-5 3.6-8 8-8s8 3 8 8' },
      { to: '/paintings', no: '02', title: '传世作品', desc: '细看名迹的构图与细节', tag: '名画',
        art: '/images/p1.png', artName: '富春山居图',
        icon: 'M4 6h24v20H4z M7 22l6-7 4 4 4-6 4 5' },
      { to: '/brush', no: '03', title: '笔墨图式', desc: '读懂线条、皴法与留白', tag: '图式',
        art: '/images/p15.png', artName: '墨竹图',
        icon: 'M16 4c-4 6-7 10-7 14a7 7 0 0 0 14 0c0-4-3-8-7-14Z' }
    ]
  },
  {
    name: '动手路线',
    en: 'CREATE',
    items: [
      { to: '/learn', no: '04', title: '跟着学画', desc: '分步演示，再亲手试笔', tag: '分步学画',
        art: '/images/p13.png', artName: '早春图',
        icon: 'M5 7h9a3 3 0 0 1 3 3v16a3 3 0 0 0-3-3H5z M27 7h-9a3 3 0 0 0-3 3v16a3 3 0 0 1 3-3h9z' },
      { to: '/pixel-lab', no: '05', title: '拼豆工坊', desc: '用墨色拼珠临一幅名画', tag: '拼画',
        art: '/images/p49.png', artName: '白云红树图',
        icon: 'M5 5h8v8H5z M19 5h8v8h-8z M5 19h8v8H5z M19 19h8v8h-8z' },
      { to: '/levels', no: '06', title: '图式闯关', desc: '描红跟画，实时纠错', tag: '描红闯关',
        art: '/images/p39.png', artName: '庐山高图',
        icon: 'M9 4h14v24H9z M13 10h6 M13 16h6 M13 22h4' }
    ]
  }
]
function enterGame() {
  document.getElementById('paths')?.scrollIntoView({ behavior: 'smooth' })
}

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
    <!-- ===== 绚烂跳转过渡页 ===== -->
    <transition name="fold">
      <div v-if="transition" class="scene-transition" aria-live="polite">
        <div class="trans-ripple r1"></div>
        <div class="trans-ripple r2"></div>
        <div class="trans-ripple r3"></div>
        <div class="trans-ring"></div>
        <div class="trans-core">
          <span class="trans-icon">{{ transition.icon }}</span>
          <span class="trans-label">{{ transition.label }}</span>
          <span class="trans-line"></span>
          <span class="trans-sub">正在展开画卷…</span>
        </div>
        <span class="trans-petal" v-for="i in 12" :key="i" :style="{ '--i': i }"></span>
      </div>
    </transition>

    <!-- ===== 游戏化开场：星空 + 全身立绘 + 大字 ===== -->
    <section class="game-hero" v-if="hubStage === 'splash'">
      <!-- 卷轴慢慢展开遮罩 -->
      <div class="unfold-curtain" aria-hidden="true">
        <div class="unfold-half top"></div>
        <div class="unfold-half bottom"></div>
        <div class="unfold-seal">文<br>心</div>
      </div>
      <div class="game-sky" aria-hidden="true">
        <div class="game-glow"></div>
        <span v-for="s in skyStars" :key="'s' + s.id" class="game-star"
          :style="{ left: s.left + '%', top: s.top + '%', width: s.size + 'px', height: s.size + 'px', animationDelay: s.delay + 's', animationDuration: s.dur + 's' }"></span>
        <div v-for="f in fallingLiterati" :key="'f' + f.id" class="fall-literati"
          :style="{
            left: f.left + '%', width: f.size + 'px',
            animationDelay: f.delay + 's', animationDuration: f.dur + 's', opacity: f.opacity,
            '--sway': f.sway + 'px', '--spin': f.spin + 'deg'
          }">
          <img :src="f.img" :alt="f.name" />
        </div>
      </div>
      <button type="button" class="music-btn" :class="{ on: musicOn }" @click="toggleMusic" :title="musicOn ? '关闭音乐' : '开启音乐'">
        <span class="music-ico">{{ musicOn ? '♪' : '✦' }}</span> {{ musicOn ? '音乐开' : '音乐关' }}
      </button>
      <div class="container game-hero-container">
        <div class="game-badge">DIGITAL LITERATI PAINTING · 雅集启幕</div>
        <h1 class="game-title">
          <span v-for="(ch, i) in gameTitle" :key="i" class="game-title-char" :style="{ animationDelay: (i * 0.1) + 's' }">{{ ch }}</span>
        </h1>
        <p class="game-subtitle">数 字 赏 析 平 台</p>
        <div class="stand-line">
          <div v-for="(s, i) in gameStands" :key="s.hid" class="stand" :style="{ animationDelay: (i * 0.08) + 's' }" @click="openStand(s.hid, s.name)">
            <img :src="s.img" :alt="s.name" />
            <span class="stand-name">{{ s.name }}</span>
          </div>
        </div>
        <div class="game-actions">
          <button type="button" class="game-cta" @click="enterHub">进入雅集 <i>▶</i></button>
          <p class="game-hint">点击上方文人，可直接拜访他的画室</p>
        </div>

        <!-- ===== 名画细观：放大镜 + 4D 视差 ===== -->
        <div class="master-section">
          <div class="master-head">
            <span class="master-tag">名 画 细 观 · 4D</span>
            <h2 class="master-name">富春山居图</h2>
            <span class="master-meta">元 · 黄公望　|　移动鼠标，执镜探入笔墨深处</span>
          </div>
          <div class="master-frame"
            @mouseenter="artHover = true" @mousemove="onArtMove" @mouseleave="onArtLeave">
            <div class="master-scene" :style="artTiltStyle">
              <img class="master-img" :src="masterArt" alt="富春山居图"
                :style="artLayer(-0.05)" />
              <div class="master-mist" :style="artLayer(0.1)"></div>
              <div class="master-glaze" :style="artLayer(0.04)"></div>
              <div class="master-seal" :style="artLayer(0.22)">富<br>春</div>
              <span v-if="!artHover" class="master-idle">◉ 移入鼠标 · 以镜观画</span>
            </div>
            <span class="master-lens" v-if="artHover" :style="lensBoxStyle">
              <img :src="masterArt" alt="" :style="lensCanvasStyle" />
              <span class="master-lens-ring"></span>
            </span>
            <span class="master-corner tl"></span><span class="master-corner tr"></span>
            <span class="master-corner bl"></span><span class="master-corner br"></span>
          </div>
          <div class="master-foot">
            <span>一山一水，皆藏笔意</span>
            <span class="master-foot-dots"><i></i><i></i><i></i></span>
            <span>执镜细察 · 见微知著</span>
          </div>
        </div>
      </div>
      <span class="scroll-rod rod-top" aria-hidden="true"></span>
      <span class="scroll-rod rod-bottom" aria-hidden="true"></span>
    </section>

    <!-- ===== 游戏大厅 Hub：中心大界面，各场景任意进 ===== -->
    <section class="hub-hall" v-else-if="hubStage === 'hub'">
      <div class="unfold-curtain" aria-hidden="true">
        <div class="unfold-half top"></div>
        <div class="unfold-half bottom"></div>
        <div class="unfold-seal">墨<br>海</div>
      </div>
      <div class="game-sky" aria-hidden="true">
        <div class="game-glow"></div>
        <span v-for="s in skyStars" :key="'h' + s.id" class="game-star"
          :style="{ left: s.left + '%', top: s.top + '%', width: s.size + 'px', height: s.size + 'px', animationDelay: s.delay + 's', animationDuration: s.dur + 's' }"></span>
      </div>
      <button type="button" class="music-btn" :class="{ on: musicOn }" @click="toggleMusic">
        <span class="music-ico">{{ musicOn ? '♪' : '✦' }}</span> {{ musicOn ? '音乐开' : '音乐关' }}
      </button>
      <button type="button" class="hub-back" @click="backToSplash">‹ 返回封面</button>
      <div class="container hub-container">
        <div class="hub-badge">THE GATHERING · 雅集大厅</div>
        <h2 class="hub-title">墨 海 寻 踪</h2>
        <p class="hub-sub">选择一处景致，开启你的文人画之旅</p>
        <div class="portal-grid">
          <button v-for="p in portals" :key="p.key" type="button" class="portal-card" :class="p.color" @click="enterPortal(p.path, p.title, p.icon)">
            <span class="portal-no">{{ p.no }}</span>
            <div class="portal-art"><img :src="p.art" :alt="p.title" loading="lazy" /></div>
            <span class="portal-icon">{{ p.icon }}</span>
            <div class="portal-body">
              <h3>{{ p.title }}</h3>
              <span class="portal-en">{{ p.en }}</span>
              <p>{{ p.desc }}</p>
              <span class="portal-go">进入 <i>→</i></span>
            </div>
            <span class="portal-glow"></span>
          </button>
        </div>
        <div class="hub-foot">
          <span>✦ 已收集 {{ visited.length }} / 6 关</span>
          <button type="button" @click="openPortal('/pixel-gallery', '名画图鉴', '🖼️')">逛名画图鉴 →</button>
        </div>
      </div>
    </section>

    <!-- 旧水墨卷首（保留元素引用，隐藏） -->
    <section class="hero hero-hidden" aria-hidden="true" style="display:none">
      <div class="ink-scene">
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
            <button type="button" class="btn primary" @click="enterGame">进入画卷 <i>→</i></button>
          </div>
        </div>
        <div class="seal" aria-hidden="true">文<br />心</div>
      </div>
    </section>

    <div class="container body-container" v-if="hubStage === 'home' || hubStage === 'hub'">
      <!-- ===== 游戏式选关面板：六个入口，各出现一次 ===== -->
      <section id="paths" class="section reveal">
        <header class="section-head">
          <span class="section-index">01</span>
          <h2>选择板块</h2>
          <span class="path-line"></span>
          <span class="section-note">已解锁 {{ visited.length }} / 6 关</span>
        </header>

        <div v-for="r in routes" :key="r.name" class="route-group">
          <div class="route-head">
            <span class="route-dot"></span>
            <h3>{{ r.name }}</h3>
            <span class="route-en">{{ r.en }}</span>
            <span class="route-progress">{{ visitedIn(r.items) }} / {{ r.items.length }}</span>
          </div>
          <div class="stage-grid">
            <router-link v-for="m in r.items" :key="m.to" :to="m.to" class="stage-card" @click="markVisited(m.to)">
              <div class="stage-visual">
                <img :src="m.art" :alt="m.artName" loading="lazy" />
                <span class="stage-veil"></span>
                <span class="stage-no">{{ m.no }}</span>
                <span class="stage-tag">{{ m.tag }}</span>
                <span class="stage-art-name">{{ m.artName }}</span>
                <span v-if="visited.includes(m.to)" class="stage-stamp">已打卡</span>
                <span class="stage-icon" aria-hidden="true">
                  <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path :d="m.icon" /></svg>
                </span>
              </div>
              <div class="stage-info">
                <h4>{{ m.title }}</h4>
                <p>{{ m.desc }}</p>
                <span class="stage-go">进入 <i>→</i></span>
              </div>
            </router-link>
          </div>
        </div>
      </section>

      <!-- ===== 名迹一览：纯观赏，不设重复入口 ===== -->
      <section class="section reveal" v-if="featured.length">
        <header class="section-head">
          <span class="section-index">02</span>
          <h2>名迹一览</h2>
          <span class="path-line"></span>
          <span class="gallery-count">第 {{ galleryPage + 1 }} 组 · 共 {{ allPaintings.length }} 幅</span>
          <button type="button" class="gallery-more" @click="nextGallery">换一批 ↻</button>
        </header>
        <div class="gallery-strip">
          <figure v-for="p in featured" :key="p.pid + '-' + galleryPage" class="gallery-item">
            <img v-if="p.img_url" :src="p.img_url" :alt="p.name" />
            <figcaption>
              <strong>{{ p.name }}</strong>
              <span>{{ p.theme || '山水' }}</span>
            </figcaption>
          </figure>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.home { padding-bottom: 0; }
.body-container { padding-top: 34px; padding-bottom: 56px; }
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
.btn.primary {
  background: var(--color-accent); color: #fff; border: 0;
  font-family: inherit; cursor: pointer;
  box-shadow: 0 4px 14px rgba(140, 75, 62, .22);
}
.btn.primary:hover { background: #753a2f; transform: translateY(-2px); }
.btn.primary:active { transform: scale(.97); }
.btn.primary i { font-style: normal; display: inline-block; margin-left: 6px; transition: transform .2s; }
.btn.primary:hover i { transform: translateX(4px); }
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

/* ===== 主体 ===== */
.section { margin-bottom: 54px; scroll-margin-top: 40px; }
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
  margin-bottom: 26px;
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
.path-line { flex: 1; height: 1px; background: var(--color-line); }
.section-note { color: var(--color-muted); font-size: 13px; white-space: nowrap; }

/* ===== 游戏选关面板 ===== */
.route-group { margin-bottom: 34px; }
.route-group:last-child { margin-bottom: 0; }
.route-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
}
.route-dot {
  width: 9px; height: 9px; border-radius: 50%;
  background: var(--color-accent);
  box-shadow: 0 0 0 4px rgba(140, 75, 62, .12);
}
.route-head h3 {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 1px;
}
.route-en {
  font-size: 11px;
  letter-spacing: 2px;
  color: var(--color-muted);
}
.route-progress {
  margin-left: auto;
  font-family: var(--font-serif);
  font-size: 12px;
  color: var(--color-accent);
  background: #f4eee3;
  padding: 3px 10px;
  border-radius: 20px;
}
.stage-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}
.stage-card {
  position: relative;
  display: flex;
  flex-direction: column;
  background: #fffdf8;
  border: 1px solid #e2d7c5;
  border-radius: 10px;
  box-shadow: 0 3px 0 rgba(140, 75, 62, .08), 0 8px 22px rgba(60, 50, 35, .05);
  text-decoration: none;
  color: inherit;
  overflow: hidden;
  transition: transform .24s, box-shadow .24s, border-color .24s;
  animation: cardIn .5s ease both;
}
.stage-grid .stage-card:nth-child(2) { animation-delay: .08s; }
.stage-grid .stage-card:nth-child(3) { animation-delay: .16s; }
@keyframes cardIn {
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: translateY(0); }
}
.stage-card:hover { animation: none; }
.stage-card::before {
  content: '';
  position: absolute;
  right: -42px; bottom: -42px;
  width: 150px; height: 150px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(140, 75, 62, .12) 0%, transparent 70%);
  opacity: 0;
  transition: opacity .3s, transform .3s;
  pointer-events: none;
  z-index: 2;
}
.stage-card:hover {
  transform: translateY(-6px);
  border-color: #b98a76;
  box-shadow: 0 6px 0 rgba(140, 75, 62, .12), 0 16px 32px rgba(60, 50, 35, .12);
}
.stage-card:hover::before { opacity: 1; transform: scale(1.3); }

/* 真迹画面区 */
.stage-visual {
  position: relative;
  height: 164px;
  overflow: hidden;
  background: #efe8dc;
}
.stage-visual img {
  display: block;
  width: 100%; height: 100%;
  object-fit: cover;
  object-position: center 42%;
  filter: sepia(.14) saturate(.82) contrast(.96);
  transition: transform .7s cubic-bezier(.2,.7,.3,1), filter .5s;
}
.stage-card:hover .stage-visual img { transform: scale(1.08); filter: sepia(.04) saturate(1) contrast(1); }
.stage-veil {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(246,241,232,.38) 0%, rgba(246,241,232,.02) 36%, rgba(255,253,248,.45) 78%, #fffdf8 100%);
  transition: opacity .4s;
  pointer-events: none;
}
.stage-card:hover .stage-veil { opacity: .62; }
.stage-no {
  position: absolute;
  left: 12px; top: 12px;
  z-index: 2;
  font-family: var(--font-serif);
  font-size: 13px;
  font-weight: 600;
  color: var(--color-accent);
  letter-spacing: 1px;
  padding: 2px 9px;
  background: rgba(255, 253, 248, .9);
  border: 1px solid rgba(140, 75, 62, .32);
  border-radius: 4px;
  box-shadow: 0 2px 8px rgba(40, 30, 20, .08);
}
.stage-tag {
  position: absolute;
  right: 12px; top: 12px;
  z-index: 2;
  font-size: 11px;
  color: #6d5b4c;
  background: rgba(255, 253, 248, .88);
  padding: 3px 9px;
  border-radius: 4px;
  box-shadow: 0 2px 8px rgba(40, 30, 20, .08);
}
.stage-art-name {
  position: absolute;
  left: 14px; bottom: 9px;
  z-index: 2;
  font-family: var(--font-serif);
  font-size: 12px;
  letter-spacing: 1px;
  color: #5c5045;
  background: rgba(255, 253, 248, .78);
  padding: 2px 8px;
  border-radius: 3px;
}
.stage-stamp {
  position: absolute;
  right: 14px; top: 46px;
  z-index: 3;
  font-family: var(--font-serif);
  font-size: 11px;
  letter-spacing: 1px;
  color: #b8402c;
  background: rgba(255, 253, 248, .82);
  border: 1.5px solid #b8402c;
  border-radius: 3px;
  padding: 2px 6px;
  transform: rotate(-9deg);
  opacity: .9;
  animation: stampPop .35s cubic-bezier(.2,1.5,.4,1) both;
}
@keyframes stampPop {
  from { opacity: 0; transform: scale(1.7) rotate(-18deg); }
  to { opacity: .9; transform: scale(1) rotate(-9deg); }
}
.stage-icon {
  position: absolute;
  right: 12px; bottom: 8px;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px; height: 34px;
  border-radius: 50%;
  background: rgba(246, 241, 232, .9);
  color: #8c4b3e;
  border: 1px solid rgba(140, 75, 62, .2);
  transition: background .22s, transform .22s;
}
.stage-icon svg { width: 19px; height: 19px; }
.stage-card:hover .stage-icon { background: #ecdfd2; transform: rotate(-6deg) scale(1.08); }

/* 卡片信息区 */
.stage-info {
  position: relative;
  flex: 1;
  padding: 10px 22px 18px;
}
.stage-info h4 {
  margin: 0 0 5px;
  font-family: var(--font-serif);
  font-size: 20px;
  font-weight: 600;
}
.stage-info p {
  margin: 0 0 14px;
  color: var(--color-ink-light);
  font-size: 13px;
  line-height: 1.5;
}
.stage-go {
  font-size: 13px;
  color: var(--color-accent);
}
.stage-go i { font-style: normal; display: inline-block; transition: transform .2s; }
.stage-card:hover .stage-go i { transform: translateX(5px); }

/* ===== 名迹一览：纯观赏 ===== */
.gallery-count { font-size: 12px; color: var(--color-muted); white-space: nowrap; }
.gallery-more {
  font-size: 13px;
  color: var(--color-accent);
  background: #f4eee3;
  border: 1px solid rgba(140, 75, 62, .28);
  border-radius: 6px;
  padding: 6px 13px;
  cursor: pointer;
  white-space: nowrap;
  transition: background .2s, transform .2s;
}
.gallery-more:hover { background: #ecdfd2; transform: translateY(-1px); }
.gallery-strip {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 14px;
}
.gallery-item {
  margin: 0;
  overflow: hidden;
  border: 1px solid var(--color-line);
  border-radius: 8px;
  background: #fffdf8;
  animation: fadeUp .5s ease both;
}
.gallery-item img {
  display: block;
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  transition: transform .5s ease;
}
.gallery-item:hover img { transform: scale(1.04); }
.gallery-item figcaption {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  padding: 11px 13px;
}
.gallery-item strong {
  font-family: var(--font-serif);
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.gallery-item span { font-size: 12px; color: var(--color-muted); white-space: nowrap; }

@media (max-width: 900px) {
  .hero { min-height: 520px; padding-bottom: 64px; }
  .title { font-size: 42px; }
  .seal { right: 20px; top: 80px; width: 60px; height: 60px; font-size: 18px; }
  .stage-grid { grid-template-columns: repeat(2, 1fr); }
  .gallery-strip { grid-template-columns: repeat(2, 1fr); }
}

@media (max-width: 600px) {
  .hero { min-height: 470px; }
  .hero-inner { padding-top: 42px; }
  .title { font-size: 32px; }
  .lead { font-size: 14px; }
  .seal { display: none; }
  .section-note { display: none; }
  .stage-grid { grid-template-columns: 1fr; }
  .gallery-strip { grid-template-columns: 1fr; }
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

/* ===== 游戏化开场 ===== */
.game-hero {
  position: relative;
  margin: 0;
  padding: 0 0 30px;
  min-height: 100vh;
  background: radial-gradient(ellipse 120% 80% at 50% 12%, #1c2b4a 0%, #101a30 45%, #080d1c 100%);
  border-bottom: 1px solid rgba(255, 209, 102, .25);
  overflow: hidden;
  color: #e8eef8;
}
.game-sky { position: absolute; inset: 0; overflow: hidden; pointer-events: none; z-index: 0; }
.game-glow {
  position: absolute; left: 50%; top: 34%; width: 900px; height: 520px;
  transform: translate(-50%, -50%);
  background: radial-gradient(ellipse, rgba(255, 209, 102, .16), transparent 65%);
  filter: blur(10px);
}
.game-star {
  position: absolute; border-radius: 50%; background: #ffe6a8;
  box-shadow: 0 0 6px rgba(255, 226, 160, .8);
  animation: twinkle ease-in-out infinite alternate;
}
@keyframes twinkle { from { opacity: .15; transform: scale(.6); } to { opacity: .9; transform: scale(1); } }
/* 飘落文人：自顶端坠到底端，伴随左右摆动与旋转 */
.fall-literati {
  position: absolute; top: 0; height: auto; aspect-ratio: 2 / 3;
  pointer-events: none; will-change: transform, opacity;
  animation-name: literatiFall; animation-timing-function: linear; animation-iteration-count: infinite;
  filter: drop-shadow(0 4px 10px rgba(0, 0, 0, .35)) sepia(.25);
}
.fall-literati img { width: 100%; height: 100%; object-fit: contain; display: block; }
@keyframes literatiFall {
  0%   { transform: translate3d(0, -180px, 0) rotate(0deg); }
  25%  { transform: translate3d(var(--sway), 25vh, 0) rotate(calc(var(--spin) * .5)); }
  50%  { transform: translate3d(0, 50vh, 0) rotate(var(--spin)); }
  75%  { transform: translate3d(calc(var(--sway) * -1), 75vh, 0) rotate(calc(var(--spin) * -.5)); }
  100% { transform: translate3d(0, calc(100vh + 200px), 0) rotate(0deg); }
}
.music-btn {
  position: absolute; top: 22px; right: 26px; z-index: 6;
  padding: 8px 16px; border-radius: 22px;
  border: 1px solid rgba(255, 209, 102, .45);
  background: rgba(10, 18, 36, .6); color: #ffd98a;
  font-size: 13px; letter-spacing: 1px; cursor: pointer;
  backdrop-filter: blur(6px); transition: .25s;
}
.music-btn:hover { background: rgba(255, 209, 102, .16); border-color: #ffd166; }
.music-btn.on { background: rgba(255, 209, 102, .18); box-shadow: 0 0 16px rgba(255, 209, 102, .35); }
.music-ico { font-size: 15px; margin-right: 3px; }
.game-hero-container { position: relative; z-index: 2; text-align: center; padding-top: 46px; }
.game-badge { font-size: 12px; letter-spacing: 3px; color: #6fd6c8; margin-bottom: 14px; }
.game-title {
  font-family: var(--font-serif, serif);
  font-size: clamp(48px, 8vw, 96px); font-weight: 800; letter-spacing: 10px;
  margin: 0; line-height: 1.1;
  color: #ffcf5c;
  text-shadow: 0 2px 0 #fff2c4, 0 4px 24px rgba(255, 190, 70, .6), 0 0 46px rgba(255, 170, 50, .35);
}
.game-title-char { display: inline-block; animation: titleFloat .8s ease both, titleGlow 3.2s ease-in-out infinite alternate; }
@keyframes titleFloat { from { opacity: 0; transform: translateY(26px) rotate(-8deg); } to { opacity: 1; transform: none; } }
@keyframes titleGlow { from { filter: brightness(1); } to { filter: brightness(1.25); } }
.game-subtitle { font-size: clamp(15px, 2.4vw, 22px); letter-spacing: 8px; color: #cfe0f5; margin: 10px 0 26px; }
.stand-line {
  display: flex; align-items: flex-end; justify-content: center;
  gap: clamp(6px, 1.1vw, 16px); padding: 0 16px; flex-wrap: nowrap;
}
.stand {
  position: relative; width: clamp(70px, 9vw, 128px); aspect-ratio: 2 / 3;
  cursor: pointer; border-radius: 60px 60px 8px 8px; overflow: hidden;
  border: 2px solid rgba(255, 209, 102, .6);
  box-shadow: 0 0 20px rgba(255, 209, 102, .28), inset 0 -40px 30px rgba(8, 13, 28, .55);
  background: #efe9dc;
  animation: standIn .75s ease both, floatY 4s ease-in-out infinite;
  transition: transform .25s, border-color .25s;
}
@keyframes standIn { from { opacity: 0; transform: translateY(50px); } to { opacity: 1; transform: none; } }
@keyframes floatY { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-9px); } }
.stand img { width: 100%; height: 100%; object-fit: contain; display: block; }
.stand:hover { transform: translateY(-14px) scale(1.06); border-color: #ff6b5b; box-shadow: 0 0 30px rgba(255, 107, 91, .6); z-index: 5; }
.stand-name {
  position: absolute; left: 0; right: 0; bottom: 0; text-align: center;
  font-size: 13px; letter-spacing: 2px; color: #ffd98a; padding: 6px 0 5px;
  background: linear-gradient(transparent, rgba(8, 13, 28, .9));
  text-shadow: 0 1px 5px #000;
}
.game-actions { margin-top: 28px; }
.game-cta {
  padding: 13px 40px; border-radius: 30px; cursor: pointer;
  border: 1px solid #ffd166; font-size: 17px; letter-spacing: 2px; font-weight: 700;
  color: #1a1206; background: linear-gradient(180deg, #ffe6a0, #f0ac3d);
  box-shadow: 0 6px 26px rgba(240, 172, 61, .4); transition: .25s;
}
.game-cta:hover { transform: translateY(-3px); box-shadow: 0 10px 34px rgba(240, 172, 61, .6); }
.game-cta i { font-style: normal; margin-left: 6px; }
.game-quick { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; margin-top: 20px; }
.game-quick button {
  padding: 8px 18px; border-radius: 20px; cursor: pointer;
  border: 1px solid rgba(111, 214, 200, .4); background: rgba(20, 40, 60, .5);
  color: #bfe9e2; font-size: 13px; letter-spacing: 1px; transition: .25s;
}
.game-quick button:hover { background: rgba(111, 214, 200, .18); border-color: #6fd6c8; color: #fff; transform: translateY(-2px); }

/* ===== 名画细观：4D 立体观画 ===== */
.master-section { margin: 44px auto 8px; max-width: 900px; }
.master-head { display: flex; flex-direction: column; align-items: center; gap: 4px; margin-bottom: 16px; }
.master-tag { font-size: 11px; letter-spacing: 6px; color: #6fd6c8; }
.master-name {
  font-family: var(--font-serif, serif); font-size: clamp(24px, 3.4vw, 38px); font-weight: 800;
  letter-spacing: 10px; margin: 2px 0; color: #ffcf5c;
  text-shadow: 0 2px 0 #7a5c1a, 0 4px 18px rgba(255, 190, 70, .45);
}
.master-meta { font-size: 12px; letter-spacing: 2px; color: #9fb6d4; }
.master-frame {
  position: relative; max-width: 760px; margin: 0 auto; padding: 12px;
  border-radius: 10px; cursor: zoom-in; perspective: 1500px;
  background: linear-gradient(135deg, #6b4f22, #b99147 22%, #e3c67c 50%, #a67c34 78%, #5b4119);
  box-shadow: 0 26px 60px rgba(0, 0, 0, .6), 0 0 0 1px rgba(255, 224, 160, .5), inset 0 0 0 2px rgba(60, 40, 12, .6);
}
.master-scene {
  position: relative; width: 100%; aspect-ratio: 16 / 9; overflow: hidden;
  border-radius: 3px; background: #efe7d3;
  box-shadow: inset 0 0 40px rgba(80, 55, 20, .4);
  transition: transform .18s ease-out;
}
.master-img {
  position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block;
  transition: transform .18s ease-out; filter: saturate(.92) contrast(1.03);
}
.master-mist {
  position: absolute; inset: -10%; pointer-events: none;
  background: radial-gradient(ellipse 60% 40% at 30% 70%, rgba(255, 255, 255, .22), transparent 70%),
              radial-gradient(ellipse 50% 35% at 75% 30%, rgba(255, 245, 220, .18), transparent 70%);
  mix-blend-mode: screen; transition: transform .18s ease-out;
}
.master-glaze {
  position: absolute; inset: 0; pointer-events: none;
  background: linear-gradient(115deg, rgba(255, 255, 255, .16) 0%, transparent 30%, transparent 70%, rgba(255, 255, 255, .1) 100%);
  transition: transform .18s ease-out;
}
.master-seal {
  position: absolute; right: 18px; bottom: 18px; z-index: 3;
  width: 42px; padding: 8px 0; text-align: center; line-height: 1.25;
  font-family: var(--font-serif, serif); font-size: 15px; color: #fff2e6;
  background: #b23a2e; border: 2px solid #8e2a20; border-radius: 4px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, .4); letter-spacing: 2px;
  transition: transform .18s ease-out; text-shadow: 0 1px 2px rgba(0,0,0,.3);
}
.master-idle {
  position: absolute; left: 50%; bottom: 14px; transform: translateX(-50%);
  font-size: 12px; letter-spacing: 2px; color: #fff; padding: 5px 14px; border-radius: 999px;
  background: rgba(20, 22, 26, .6); pointer-events: none;
  animation: idlePulse 2.2s ease-in-out infinite;
}
@keyframes idlePulse { 0%, 100% { opacity: .65; } 50% { opacity: 1; } }
.master-lens {
  position: absolute; z-index: 8; width: 190px; height: 190px; border-radius: 50%;
  transform: translate(-50%, -50%); overflow: hidden; pointer-events: none;
  border: 5px solid #f6e6b8;
  box-shadow: 0 0 0 2px rgba(90, 62, 20, .9), 0 14px 34px rgba(0, 0, 0, .65), inset 0 0 18px rgba(0,0,0,.35);
}
.master-lens img { position: absolute; left: 0; top: 0; max-width: none; object-fit: cover; }
.master-lens-ring {
  position: absolute; inset: 0; border-radius: 50%; pointer-events: none;
  background: radial-gradient(circle at 34% 28%, rgba(255, 255, 255, .35), transparent 42%),
              radial-gradient(circle at 50% 50%, transparent 62%, rgba(60, 40, 12, .25) 100%);
}
.master-corner { position: absolute; width: 22px; height: 22px; pointer-events: none; z-index: 4; border: 2px solid #f3d98a; }
.master-corner.tl { top: 6px; left: 6px; border-right: 0; border-bottom: 0; }
.master-corner.tr { top: 6px; right: 6px; border-left: 0; border-bottom: 0; }
.master-corner.bl { bottom: 6px; left: 6px; border-right: 0; border-top: 0; }
.master-corner.br { bottom: 6px; right: 6px; border-left: 0; border-top: 0; }
.master-foot {
  display: flex; align-items: center; justify-content: center; gap: 18px;
  margin-top: 14px; font-size: 11px; letter-spacing: 3px; color: #8fa9cc;
}
.master-foot-dots { display: inline-flex; gap: 6px; }
.master-foot-dots i { width: 5px; height: 5px; border-radius: 50%; background: #ffd166; opacity: .7; }
@media (max-width: 640px) {
  .game-hero { min-height: 600px; }
  .game-title { letter-spacing: 4px; }
  .stand { width: 60px; border-radius: 40px 40px 6px 6px; }
  .stand-line { gap: 4px; }
  .game-quick button { padding: 7px 12px; font-size: 12px; }
}

/* ===== 游戏大厅 Hub ===== */
.game-hint { margin-top: 16px; font-size: 13px; color: #8fa9cc; letter-spacing: 2px; }
.hub-hall {
  position: relative; margin: 0; padding: 0 0 44px;
  min-height: 100vh; overflow: hidden; color: #e8eef8;
  background: radial-gradient(ellipse 120% 80% at 50% 8%, #1a2b4d 0%, #0f1b33 45%, #070c19 100%);
  border-bottom: 1px solid rgba(255, 209, 102, .25);
}
.hub-back {
  position: absolute; top: 22px; left: 26px; z-index: 6;
  padding: 8px 16px; border-radius: 20px; cursor: pointer;
  border: 1px solid rgba(143, 169, 204, .4); background: rgba(10, 18, 36, .6);
  color: #b9cbe4; font-size: 13px; letter-spacing: 1px; transition: .25s;
}
.hub-back:hover { border-color: #ffd166; color: #ffd98a; }
.hub-container { position: relative; z-index: 2; text-align: center; padding-top: 46px; }
.hub-badge { font-size: 12px; letter-spacing: 3px; color: #6fd6c8; margin-bottom: 12px; }
.hub-title {
  font-family: var(--font-serif, serif); font-size: clamp(40px, 6vw, 72px); font-weight: 800;
  letter-spacing: 12px; margin: 0; color: #ffcf5c;
  text-shadow: 0 2px 0 #fff2c4, 0 4px 26px rgba(255, 190, 70, .55);
}
.hub-sub { font-size: 15px; letter-spacing: 3px; color: #b9cbe4; margin: 12px 0 34px; }
.portal-grid {
  display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px;
  max-width: 1080px; margin: 0 auto; text-align: left;
}
.portal-card {
  position: relative; overflow: hidden; cursor: pointer; padding: 0;
  border-radius: 16px; border: 1px solid rgba(255, 209, 102, .35);
  background: linear-gradient(160deg, rgba(30, 48, 78, .85), rgba(12, 20, 38, .92));
  color: #e8eef8; transition: transform .3s, box-shadow .3s, border-color .3s;
  min-height: 210px; animation: cardIn .6s ease both;
}
.portal-card:nth-child(1) { animation-delay: .05s; }
.portal-card:nth-child(2) { animation-delay: .12s; }
.portal-card:nth-child(3) { animation-delay: .19s; }
.portal-card:nth-child(4) { animation-delay: .26s; }
.portal-card:nth-child(5) { animation-delay: .33s; grid-column: 1 / -1; min-height: 150px; }
@keyframes cardIn { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: none; } }
.portal-card:hover { transform: translateY(-8px) scale(1.02); border-color: #ffd166; box-shadow: 0 14px 40px rgba(255, 190, 70, .28); }
.portal-no { position: absolute; top: 12px; right: 16px; z-index: 3; font-size: 26px; font-weight: 800; color: rgba(255, 209, 102, .5); }
.portal-art { position: absolute; inset: 0; z-index: 0; overflow: hidden; }
.portal-art img { width: 100%; height: 100%; object-fit: cover; opacity: .28; filter: grayscale(.4); transition: .4s; }
.portal-card:hover .portal-art img { opacity: .4; transform: scale(1.08); }
.portal-card::after { content: ''; position: absolute; inset: 0; z-index: 1; background: linear-gradient(180deg, rgba(10, 18, 36, .2), rgba(10, 18, 36, .92)); }
.portal-icon { position: absolute; top: 16px; left: 18px; z-index: 3; font-size: 30px; filter: drop-shadow(0 2px 8px rgba(0,0,0,.5)); }
.portal-body { position: relative; z-index: 3; padding: 58px 22px 20px; }
.portal-body h3 { font-size: 21px; margin: 0 0 3px; letter-spacing: 2px; }
.portal-en { font-size: 11px; letter-spacing: 2px; color: #6fd6c8; }
.portal-body p { font-size: 13px; color: #b9cbe4; margin: 10px 0 14px; line-height: 1.5; }
.portal-go { display: inline-block; font-size: 13px; color: #ffd98a; letter-spacing: 2px; }
.portal-go i { font-style: normal; transition: transform .2s; }
.portal-card:hover .portal-go i { transform: translateX(5px); }
.portal-glow { position: absolute; inset: -2px; z-index: 0; border-radius: 16px; opacity: 0; transition: .3s; pointer-events: none; }
.portal-card.c1 .portal-glow { box-shadow: inset 0 0 40px rgba(255, 209, 102, .3); }
.portal-card.c2 .portal-glow { box-shadow: inset 0 0 40px rgba(111, 214, 200, .3); }
.portal-card.c3 .portal-glow { box-shadow: inset 0 0 40px rgba(255, 138, 128, .3); }
.portal-card.c4 .portal-glow { box-shadow: inset 0 0 40px rgba(160, 150, 255, .3); }
.portal-card.c5 .portal-glow { box-shadow: inset 0 0 40px rgba(120, 200, 255, .3); }
.portal-card:hover .portal-glow { opacity: 1; }
.hub-foot { display: flex; justify-content: center; align-items: center; gap: 24px; margin-top: 30px; font-size: 13px; color: #8fa9cc; letter-spacing: 1px; }
.hub-foot button { padding: 8px 18px; border-radius: 20px; cursor: pointer; border: 1px solid rgba(111, 214, 200, .4); background: rgba(20, 40, 60, .5); color: #bfe9e2; font-size: 13px; transition: .25s; }
.hub-foot button:hover { background: rgba(111, 214, 200, .18); border-color: #6fd6c8; color: #fff; }
@media (max-width: 820px) { .portal-grid { grid-template-columns: repeat(2, 1fr); } .portal-card:nth-child(5) { grid-column: 1 / -1; } }
@media (max-width: 560px) { .portal-grid { grid-template-columns: 1fr; } .hub-title { letter-spacing: 6px; } }

/* ===== 卷轴慢慢展开入场 ===== */
.unfold-curtain { position: absolute; inset: 0; z-index: 20; pointer-events: none; overflow: hidden; }
.unfold-half {
  position: absolute; left: 0; right: 0; height: 50%;
  background: linear-gradient(180deg, #0a1122, #14213d);
}
.unfold-half.top { top: 0; transform-origin: top; animation: unfoldTop 1.5s cubic-bezier(.25,.8,.25,1) .15s forwards; }
.unfold-half.bottom { bottom: 0; transform-origin: bottom; animation: unfoldBottom 1.5s cubic-bezier(.25,.8,.25,1) .15s forwards; }
.unfold-half::after {
  content: ''; position: absolute; left: 0; right: 0; height: 10px;
  background: linear-gradient(180deg, #c8bba6, #8d7c66);
}
.unfold-half.top::after { bottom: -10px; }
.unfold-half.bottom::after { top: -10px; }
@keyframes unfoldTop { 0% { transform: scaleY(1); } 100% { transform: scaleY(0); } }
@keyframes unfoldBottom { 0% { transform: scaleY(1); } 100% { transform: scaleY(0); } }
.unfold-seal {
  position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
  width: 76px; height: 76px; display: flex; align-items: center; justify-content: center;
  border: 2px solid #b7332a; color: #fff; background: #a32d24;
  font-family: var(--font-serif, serif); font-size: 20px; line-height: 1.05; text-align: center;
  border-radius: 6px; z-index: 22; animation: sealFade 1.5s ease .2s forwards;
}
@keyframes sealFade { 0%, 45% { opacity: 1; transform: translate(-50%,-50%) scale(1); } 100% { opacity: 0; transform: translate(-50%,-50%) scale(1.5); } }

/* ===== 绚烂跳转过渡页 ===== */
.scene-transition {
  position: fixed; inset: 0; z-index: 9999; overflow: hidden;
  display: flex; align-items: center; justify-content: center;
  background: radial-gradient(circle at 50% 50%, #1b2b4d 0%, #0a1122 60%, #050810 100%);
}
.trans-ripple { position: absolute; left: 50%; top: 50%; border-radius: 50%; transform: translate(-50%, -50%) scale(0); border: 2px solid rgba(255, 209, 102, .5); animation: transRipple 1.2s ease-out forwards; }
.trans-ripple.r2 { animation-delay: .12s; border-color: rgba(111, 214, 200, .5); }
.trans-ripple.r3 { animation-delay: .24s; border-color: rgba(255, 138, 128, .45); }
@keyframes transRipple { 0% { width: 40px; height: 40px; opacity: 1; } 100% { width: 1600px; height: 1600px; opacity: 0; } }
.trans-ring {
  position: absolute; width: 320px; height: 320px; border-radius: 50%;
  border: 1px dashed rgba(255, 209, 102, .4); animation: ringSpin 6s linear infinite;
}
@keyframes ringSpin { to { transform: rotate(360deg); } }
.trans-core { position: relative; z-index: 2; text-align: center; animation: coreIn .5s ease both; }
@keyframes coreIn { from { opacity: 0; transform: scale(.8); } to { opacity: 1; transform: none; } }
.trans-icon { display: block; font-size: 58px; margin-bottom: 14px; filter: drop-shadow(0 0 18px rgba(255,209,102,.6)); animation: iconPulse 1.2s ease-in-out infinite alternate; }
@keyframes iconPulse { from { transform: scale(1); } to { transform: scale(1.12); } }
.trans-label {
  display: block; font-family: var(--font-serif, serif); font-size: clamp(30px, 5vw, 52px);
  font-weight: 800; letter-spacing: 8px; color: #ffcf5c;
  text-shadow: 0 2px 0 #fff2c4, 0 4px 26px rgba(255,190,70,.6);
}
.trans-line { display: block; width: 0; height: 2px; margin: 16px auto; background: linear-gradient(90deg, transparent, #ffd166, transparent); animation: lineGrow .8s ease .15s forwards; }
@keyframes lineGrow { to { width: 260px; } }
.trans-sub { display: block; font-size: 13px; letter-spacing: 4px; color: #8fa9cc; }
.trans-petal {
  position: absolute; left: 50%; top: 50%; width: 8px; height: 14px; border-radius: 50% 0 50% 0;
  background: rgba(255, 209, 102, .7); transform: rotate(calc(var(--i) * 30deg)) translateY(-160px);
  animation: petalSpin 2.4s ease-in-out infinite; animation-delay: calc(var(--i) * .08s);
}
@keyframes petalSpin { 0%,100% { transform: rotate(calc(var(--i) * 30deg)) translateY(-120px) scale(.6); opacity: .2; } 50% { transform: rotate(calc(var(--i) * 30deg + 40deg)) translateY(-200px) scale(1); opacity: 1; } }
.fold-enter-active, .fold-leave-active { transition: opacity .4s ease; }
.fold-enter-from, .fold-leave-to { opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .unfold-half, .unfold-seal { animation-duration: .01ms !important; }
  .trans-ripple, .trans-ring, .trans-icon, .trans-petal { animation: none !important; }
}
</style>

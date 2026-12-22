<script setup>
import { computed, onMounted, ref } from 'vue'
import { getPaintingList } from '@/api/business'
import { withCache } from '@/utils/cache'
import { useRequestState } from '@/composables/useRequestState'
import {
  LEVELS, NAV_GROUPS, scholarSVG, paintingSVG, bigArtSVG
} from '@/data/appreciationLevels'

/* ===== 精选名迹：真实作品数据 ===== */
const { data, run } = useRequestState(() => withCache('painting:list', () => getPaintingList()))
onMounted(run)
const featured = computed(() => {
  const d = data.value
  const list = Array.isArray(d) ? d : Array.isArray(d?.list) ? d.list : []
  return list.slice(0, 4)
})

/* ===== 动手功能入口 ===== */
const modules = [
  { to: '/painters', no: '壹', title: '文人群体', desc: '观其生平，察其思想，识一代文人风骨。', mark: '人' },
  { to: '/paintings', no: '贰', title: '传世作品', desc: '以画框观名迹，细读构图、题跋与评析。', mark: '画' },
  { to: '/brush', no: '叁', title: '笔墨图式', desc: '析线条疏密、点簇聚散与留白之境。', mark: '墨' },
  { to: '/learn', no: '肆', title: '跟着学画', desc: '选一幅名迹，分步看它画成，再亲手试笔。', mark: '学' },
  { to: '/pixel-lab', no: '伍', title: '拼豆工坊', desc: '以墨为珠、以皴点染为笔，拼临一幅名画。', mark: '拼' },
  { to: '/levels', no: '陆', title: '图式闯关', desc: '以笔墨图式为笔，逐格临摹名迹，闯关习得画法。', mark: '关' }
]

/* ===== 展示板状态：赏析进度 + 雅集币（localStorage 持久化，和队友展示板一致） ===== */
const STORE_KEY = 'wenzhi-appreciation-v1'
function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY)
    if (raw) {
      const s = JSON.parse(raw)
      return { coins: Number(s.coins) || 0, cleared: Array.isArray(s.cleared) ? s.cleared : [] }
    }
  } catch (e) { /* 忽略损坏缓存 */ }
  return { coins: 0, cleared: [] }
}
const state = ref(loadState())
const coins = computed(() => state.value.coins)
const clearedCount = computed(() => state.value.cleared.length)
const progressWidth = computed(() => (clearedCount.value / LEVELS.length * 100) + '%')
const isCleared = (i) => state.value.cleared.includes(i)
function persist() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state.value)) } catch (e) { /* 忽略 */ }
}

/* ===== 关卡详情 ===== */
const currentIndex = ref(-1)
const currentLevel = computed(() => currentIndex.value >= 0 ? LEVELS[currentIndex.value] : null)
const currentFacts = computed(() => {
  if (!currentLevel.value) return []
  return currentLevel.value.facts.map(f => {
    const [k, v] = f.split('：')
    return { k, v: v || '' }
  })
})
function openLevel(i) { currentIndex.value = i }
function closeLevel() { currentIndex.value = -1 }
function clearLevel() {
  if (currentIndex.value < 0) return
  if (!isCleared(currentIndex.value)) {
    state.value.cleared.push(currentIndex.value)
    state.value.coins += 10
    persist()
  }
}

/* ===== 封面：文人 + 画作队列 ===== */
const robes = ['#4a5a52', '#6b6353', '#5a4f47', '#6a5a48', '#4f5a63', '#63534a', '#556052', '#6b5d4a', '#4a5650', '#5f5347', '#54604f', '#6a6152']
const poses = ['scroll', 'fan', 'back', 'point']
const parade = computed(() => {
  const arr = []
  for (let i = 0; i < 12; i++) {
    arr.push({ key: 's' + i, svg: scholarSVG(robes[i], poses[i % 4], 1.02) })
    if (i % 2 === 0) arr.push({ key: 'p' + i, svg: paintingSVG(LEVELS[i].color, 0.98) })
  }
  return arr
})

/* ===== 花瓣粒子：负延时让动画一加载就处于中途，打开即满屏飘落 ===== */
const petals = Array.from({ length: 34 }, (_, i) => {
  const duration = 7 + Math.random() * 8
  return {
    id: i,
    left: Math.random() * 100,
    size: 12 + Math.random() * 16,
    color: Math.random() > 0.5 ? '#d98b8b' : '#e0b0a0',
    duration,
    delay: -(Math.random() * duration) // 关键：负延时，花瓣散布在飘落各阶段
  }
})

function scrollTo(id) {
  const el = document.getElementById(id)
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
</script>

<template>
  <div class="home">
    <!-- ========== 游戏风格封面 ========== -->
    <section class="hero">
      <div class="hero-paper"></div>
      <div class="mountains">
        <svg viewBox="0 0 1440 400" preserveAspectRatio="none">
          <path d="M0 400 L0 300 Q120 210 240 280 Q360 150 480 250 Q600 120 720 230 Q840 170 960 260 Q1080 130 1200 240 Q1320 190 1440 270 L1440 400 Z" fill="#8a9a8c" opacity=".35"/>
          <path d="M0 400 L0 340 Q160 270 300 330 Q440 230 580 320 Q720 220 860 310 Q1000 250 1140 330 Q1280 260 1440 340 L1440 400 Z" fill="#5f7266" opacity=".45"/>
          <path d="M0 400 L0 380 Q200 340 400 375 Q600 330 800 372 Q1000 335 1200 375 Q1320 350 1440 378 L1440 400 Z" fill="#3f4f45" opacity=".55"/>
        </svg>
      </div>
      <div class="cloud c1">☁ ☁ ☁</div>
      <div class="cloud c2">☁ ☁</div>
      <div class="petals">
        <span v-for="p in petals" :key="p.id" class="petal"
          :style="{ left: p.left + '%', fontSize: p.size + 'px', color: p.color, animation: `fall ${p.duration}s linear ${p.delay}s infinite` }">✿</span>
      </div>

      <div class="hud">
        <div class="hud-left">
          <div class="brand-seal">文人<br>画韵</div>
          <div>
            <div class="brand-title">中国文人画数字赏析平台</div>
            <div class="brand-sub">DIGITAL APPRECIATION OF LITERATI PAINTING</div>
          </div>
        </div>
        <div class="hud-right">
          <div class="hud-stat">赏析进度 <div class="bar"><i :style="{ width: progressWidth }"></i></div> <b>{{ clearedCount }}/12</b></div>
          <div class="hud-stat">✦ 雅集币 <b>{{ coins }}</b></div>
        </div>
      </div>

      <div class="cover-main">
        <div class="title-wrap">
          <div class="title-main"><span v-for="(ch, i) in '中国文人画'" :key="i">{{ ch }}</span></div>
          <div class="title-sub"><span>数字赏析平台</span></div>
        </div>
        <div class="actions">
          <button class="btn cinnabar" @click="scrollTo('levels')">进入雅集 · 赏析十二关</button>
          <button class="btn ghost" @click="scrollTo('modules')">开始动手 →</button>
        </div>
      </div>

      <div class="parade">
        <div v-for="u in parade" :key="u.key" class="unit" v-html="u.svg"></div>
      </div>
    </section>

    <!-- ========== 十二关赏析地图 ========== -->
    <section class="section" id="levels">
      <header class="section-head">
        <div>
          <h2>十 二 关 · 画 中 行</h2>
          <span class="section-note">名画 · 文人 · 朝代脉络 ｜ 点击卡面进入赏析</span>
        </div>
        <span class="section-count">已通关 {{ clearedCount }}/12 · ✦ {{ coins }}</span>
      </header>
      <div class="level-grid">
        <button v-for="(lv, i) in LEVELS" :key="i" class="level-card" @click="openLevel(i)">
          <span class="lv-no">第 {{ String(i + 1).padStart(2, '0') }} 关</span>
          <span class="lv-type">{{ lv.type }}</span>
          <div class="lv-title">{{ lv.title }}</div>
          <div class="lv-meta">{{ lv.author }}</div>
          <div class="lv-desc">{{ lv.desc1.slice(0, 42) }}…</div>
          <div class="lv-enter">{{ isCleared(i) ? '✓ 已赏析 · 重看' : '进入关卡 →' }}</div>
        </button>
      </div>
    </section>

    <!-- ========== 动手功能入口 ========== -->
    <section class="section" id="modules">
      <header class="section-head">
        <div>
          <h2>三条赏析路径 · 三条动手之路</h2>
          <span class="section-note">由人及画，由画及墨，由墨及手</span>
        </div>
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

    <!-- ========== 精选名迹 ========== -->
    <section class="section" v-if="featured.length">
      <header class="section-head">
        <div><h2>精选名迹</h2></div>
        <router-link to="/paintings" class="section-more">查看全部 →</router-link>
      </header>
      <div class="feature-grid">
        <router-link v-for="p in featured" :key="p.pid" to="/paintings" class="feature-card">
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

    <!-- ========== 赏析详情（墨滴转场） ========== -->
    <transition name="ink">
      <div v-if="currentLevel" class="modal-mask" @click.self="closeLevel">
        <div class="modal">
          <div class="modal-close" @click="closeLevel">×</div>
          <div class="detail-layout">
            <div class="detail-art" v-html="bigArtSVG(currentLevel)"></div>
            <div class="detail-info">
              <span class="detail-tag">{{ currentLevel.type }}</span>
              <h2>{{ currentLevel.title }}</h2>
              <div class="detail-author">{{ currentLevel.author }}</div>
              <p>{{ currentLevel.desc1 }}</p>
              <p>{{ currentLevel.desc2 }}</p>
              <div class="detail-facts">
                <div v-for="(f, i) in currentFacts" :key="i" class="fact">{{ f.k }}：<b>{{ f.v }}</b></div>
              </div>
              <div class="detail-foot">{{ currentLevel.dynasty }} · {{ currentLevel.year }}</div>
              <div class="detail-btns">
                <button class="btn cinnabar" @click="clearLevel">
                  {{ isCleared(currentIndex) ? '✓ 已赏析 · 再看一遍' : '完成赏析 · 领取雅集币' }}
                </button>
                <button class="btn ghost" @click="closeLevel">返回关卡地图</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<style scoped>
.home {
  /* 队友展示板的国风配色，整页统一取用 */
  --home-paper: #f3e9d2;
  --home-paper-2: #e9dcc0;
  --home-ink: #2b2b2b;
  --home-ink-soft: #4a453d;
  --home-cinnabar: #b8402c;
  --home-gold: #c9a24b;
  --home-jade: #6f8e7d;
  position: relative;
  isolation: isolate;
  max-width: var(--page-max);
  margin: 0 auto;
  padding: 0 20px 60px;
  font-family: var(--font-serif);
}
/* 宣纸底铺满视口，让各区块过渡自然、不出现白色断层 */
.home::before {
  content: '';
  position: absolute;
  top: 0; bottom: 0; left: 50%; width: 100vw;
  transform: translateX(-50%);
  background-color: var(--home-paper);
  background-image:
    radial-gradient(circle at 20% 30%, rgba(120,100,60,.04) 0, transparent 40%),
    radial-gradient(circle at 80% 70%, rgba(120,100,60,.04) 0, transparent 45%),
    repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(90,70,40,.02) 4px);
  z-index: -1;
  pointer-events: none;
}

/* ========== 封面 ========== */
.hero {
  position: relative;
  margin: 20px 0 46px;
  min-height: 640px;
  border: 2px solid var(--home-ink);
  border-radius: var(--radius-lg);
  box-shadow: 5px 6px 0 rgba(43,43,43,.35);
  overflow: hidden;
  background: radial-gradient(circle at 20% 30%, rgba(120,100,60,.05) 0, transparent 40%),
              radial-gradient(circle at 80% 70%, rgba(120,100,60,.05) 0, transparent 45%),
              repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(90,70,40,.02) 4px),
              linear-gradient(160deg, #f3e9d2, #e9dcc0);
  padding: 0 34px 0;
  display: flex;
  flex-direction: column;
}
.hero-paper { position: absolute; inset: 0; pointer-events: none; }
.mountains { position: absolute; left: 0; right: 0; bottom: 0; height: 58%; z-index: 0; opacity: .9; pointer-events: none; }
.mountains svg { width: 100%; height: 100%; }
.cloud { position: absolute; z-index: 1; opacity: .5; pointer-events: none; white-space: nowrap; color: #fff; font-size: 60px; filter: blur(1px); }
.c1 { top: 24%; left: -30%; animation: drift 34s linear infinite; }
.c2 { top: 40%; left: -60%; animation: drift 48s linear infinite; opacity: .35; font-size: 90px; }
@keyframes drift { from { transform: translateX(0); } to { transform: translateX(200vw); } }
.petal { position: absolute; top: -20px; z-index: 2; pointer-events: none; opacity: .75; }
@keyframes fall {
  0% { transform: translateY(-30px) rotate(0); opacity: 0; }
  8% { opacity: .9; }
  88% { opacity: .9; }
  100% { transform: translateY(680px) rotate(360deg); opacity: 0; }
}

.hud {
  display: flex; align-items: center; justify-content: space-between;
  border-bottom: 2px solid #2b2b2b; padding: 20px 0 10px; position: relative; z-index: 5; gap: 16px; flex-wrap: wrap;
}
.hud-left { display: flex; align-items: center; gap: 14px; }
.brand-seal {
  width: 42px; height: 42px; background: #b8402c; color: #fff; border-radius: 3px;
  display: flex; align-items: center; justify-content: center; font-size: 13px; line-height: 1.05;
  text-align: center; box-shadow: 2px 2px 0 rgba(0,0,0,.25); letter-spacing: 1px;
}
.brand-title { font-family: var(--font-serif); font-size: 18px; font-weight: 700; letter-spacing: 3px; color: #2b2b2b; }
.brand-sub { font-size: 10px; color: #4a453d; letter-spacing: 3px; margin-top: 2px; }
.hud-right { display: flex; align-items: center; gap: 20px; font-size: 13px; letter-spacing: 1px; }
.hud-stat { display: flex; align-items: center; gap: 7px; }
.hud-stat b { font-size: 16px; color: #b8402c; }
.bar { width: 130px; height: 9px; border: 1.5px solid #2b2b2b; border-radius: 5px; overflow: hidden; background: #fff8e8; }
.bar > i { display: block; height: 100%; background: linear-gradient(90deg, #6f8e7d, #c9a24b); transition: width .5s; }

.cover-main { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; position: relative; z-index: 3; text-align: center; padding: 30px 0 90px; }
.title-main { display: flex; gap: .12em; justify-content: center; flex-wrap: wrap; }
.title-main span {
  display: inline-block; font-family: var(--font-serif); font-size: clamp(46px, 8vw, 92px); line-height: 1; font-weight: 700;
  color: #c9a24b; text-shadow: 2px 3px 0 #2b2b2b, 4px 6px 0 rgba(184,64,44,.35), 0 0 22px rgba(201,162,75,.5);
  -webkit-text-stroke: 1px #2b2b2b; animation: float 4s ease-in-out infinite;
}
.title-main span:nth-child(2n) { animation-delay: .4s; }
.title-main span:nth-child(3n) { animation-delay: .8s; }
.title-sub { display: flex; gap: .5em; justify-content: center; margin-top: 16px; }
.title-sub span { font-family: var(--font-serif); font-size: clamp(20px, 3.4vw, 36px); letter-spacing: .35em; color: #2b2b2b; text-shadow: 1px 2px 0 rgba(255,255,255,.6); }
@keyframes float { 0%, 100% { transform: translateY(0) rotate(-1deg); } 50% { transform: translateY(-14px) rotate(1deg); } }

.actions { display: flex; gap: 14px; margin-top: 30px; flex-wrap: wrap; justify-content: center; }
.btn {
  display: inline-block; padding: 11px 24px; border: 2px solid #2b2b2b; border-radius: var(--radius-sm);
  font-family: inherit; font-size: 14px; letter-spacing: 2px; cursor: pointer;
  box-shadow: 3px 3px 0 #2b2b2b; transition: transform .15s, box-shadow .15s;
}
.btn:hover { transform: translate(-2px,-2px); box-shadow: 5px 5px 0 #b8402c; }
.btn.cinnabar { background: #b8402c; color: #fff; }
.btn.ghost { background: #e9dcc0; color: #2b2b2b; }

.parade { position: absolute; left: 0; right: 0; bottom: 0; height: 210px; z-index: 3; display: flex; align-items: flex-end; justify-content: center; gap: 4px; padding: 0 14px; pointer-events: none; overflow: hidden; }
.parade .unit { animation: bob 3.2s ease-in-out infinite; filter: drop-shadow(0 6px 4px rgba(0,0,0,.18)); }
.parade .unit:nth-child(even) { animation-delay: .8s; }
.parade .unit:nth-child(3n) { animation-delay: 1.6s; }
.parade svg { display: block; }
@keyframes bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }

/* ========== 通用 section ========== */
.section { margin-bottom: 52px; }
.section-head {
  display: flex; align-items: end; justify-content: space-between; gap: 16px;
  margin-bottom: 22px; padding-bottom: 10px;
  border-bottom: 3px double var(--home-cinnabar);
}
.section-head h2 {
  margin: 0 0 7px; font-family: var(--font-serif); font-size: 25px; font-weight: 700;
  letter-spacing: 8px; color: var(--home-ink); display: inline-block;
  text-shadow: 1px 1px 0 rgba(232,207,138,.7);
}
.section-head h2::before {
  content: '印'; display: inline-flex; align-items: center; justify-content: center;
  width: 22px; height: 22px; margin-right: 12px; vertical-align: 3px;
  background: var(--home-cinnabar); color: #fff; font-size: 12px; letter-spacing: 0;
  border-radius: 2px; box-shadow: 1px 1px 0 rgba(0,0,0,.25);
}
.section-note { color: var(--home-ink-soft); font-size: 13px; letter-spacing: 2px; }
.section-count, .section-more { color: var(--home-cinnabar); font-size: 13px; text-decoration: none; white-space: nowrap; font-weight: 700; letter-spacing: 1px; }
.section-more:hover { text-decoration: underline; }

/* ========== 关卡地图 ========== */
.level-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
.level-card {
  position: relative; text-align: left; min-height: 168px; padding: 16px 14px 14px;
  background: linear-gradient(160deg, #fff9ea, #e9dcc0); border: 2px solid #2b2b2b; border-radius: 4px;
  box-shadow: 4px 4px 0 rgba(43,43,43,.85); cursor: pointer; color: #2b2b2b; font-family: inherit;
  transition: transform .2s, box-shadow .2s; overflow: hidden; display: flex; flex-direction: column;
}
.level-card:hover { transform: translateY(-6px) rotate(-1deg); box-shadow: 7px 9px 0 #b8402c; }
.lv-no { font-size: 12px; color: #b8402c; letter-spacing: 2px; font-weight: 700; }
.lv-type { position: absolute; top: 12px; right: 12px; font-size: 11px; padding: 2px 8px; border: 1px solid #6f8e7d; color: #6f8e7d; border-radius: 10px; }
.lv-title { font-family: var(--font-serif); font-size: 21px; font-weight: 700; margin: 12px 0 6px; letter-spacing: 2px; }
.lv-meta { font-size: 12px; color: #4a453d; line-height: 1.7; }
.lv-desc { font-size: 12px; color: #4a453d; margin-top: 8px; line-height: 1.6; flex: 1; }
.lv-enter { margin-top: 10px; text-align: right; font-size: 12px; color: #b8402c; letter-spacing: 2px; }

/* ========== 功能入口 ========== */
.module-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
.module-card {
  position: relative; display: block; padding: 30px 26px 26px;
  background: linear-gradient(160deg, #fff9ea, var(--home-paper-2));
  border: 2px solid var(--home-ink); border-radius: 4px;
  box-shadow: 4px 4px 0 rgba(43,43,43,.85);
  text-decoration: none; color: var(--home-ink);
  transition: transform .2s, box-shadow .2s; overflow: hidden;
}
.module-card:hover { transform: translateY(-6px) rotate(-1deg); box-shadow: 7px 9px 0 var(--home-cinnabar); }
.module-no { display: block; color: var(--home-cinnabar); font-family: var(--font-serif); font-size: 14px; margin-bottom: 10px; letter-spacing: 2px; font-weight: 700; }
.module-mark { position: absolute; right: 20px; top: 14px; font-family: var(--font-serif); font-size: 76px; color: rgba(140,75,62,.09); line-height: 1; pointer-events: none; }
.module-card h3 { margin: 0 0 12px; font-family: var(--font-serif); font-size: 22px; font-weight: 700; letter-spacing: 2px; }
.module-card p { margin: 0 0 22px; color: var(--home-ink-soft); font-size: 14px; line-height: 1.8; }
.module-more { color: var(--home-cinnabar); font-size: 13px; letter-spacing: 2px; }

/* ========== 精选名迹 ========== */
.feature-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
.feature-card {
  display: block; background: linear-gradient(160deg, #fff9ea, var(--home-paper-2));
  border: 2px solid var(--home-ink); border-radius: 4px; overflow: hidden;
  text-decoration: none; color: var(--home-ink);
  box-shadow: 4px 4px 0 rgba(43,43,43,.85); transition: transform .2s, box-shadow .2s;
}
.feature-card:hover { transform: translateY(-6px); box-shadow: 7px 9px 0 var(--home-cinnabar); }
.feature-img { aspect-ratio: 4 / 3; background: var(--home-paper); border-bottom: 2px solid var(--home-ink); overflow: hidden; display: flex; align-items: center; justify-content: center; }
.feature-img img { width: 100%; height: 100%; object-fit: cover; }
.feature-ph { color: var(--home-ink-soft); font-family: var(--font-serif); font-size: 15px; letter-spacing: 2px; }
.feature-meta { padding: 12px 14px 16px; }
.feature-meta h4 { margin: 0 0 6px; font-family: var(--font-serif); font-size: 16px; font-weight: 700; letter-spacing: 1px; }
.feature-meta p { margin: 0; color: var(--home-ink-soft); font-size: 12px; }

/* ========== 赏析详情 ========== */
.modal-mask {
  position: fixed; inset: 0; z-index: 100; display: flex; align-items: center; justify-content: center;
  padding: 20px; background: rgba(31,35,40,.55); backdrop-filter: blur(3px);
}
.modal {
  position: relative; width: min(860px, 100%); max-height: 90vh; overflow-y: auto;
  padding: 32px 38px; border-radius: var(--radius-lg); border: 2px solid #2b2b2b;
  background: radial-gradient(circle at 15% 20%, rgba(120,100,60,.05), transparent 40%),
              repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(90,70,40,.02) 4px), #f3e9d2;
  box-shadow: 0 20px 60px rgba(0,0,0,.35);
}
.modal-close { position: absolute; top: 14px; right: 18px; width: 34px; height: 34px; border: 2px solid #2b2b2b; background: #b8402c; color: #fff; font-size: 22px; line-height: 1; cursor: pointer; border-radius: 3px; }
.detail-layout { display: flex; gap: 30px; align-items: center; }
.detail-art { width: 220px; flex-shrink: 0; }
.detail-art svg { width: 100%; filter: drop-shadow(6px 8px 5px rgba(0,0,0,.2)); }
.detail-info { flex: 1; }
.detail-tag { display: inline-block; font-size: 12px; padding: 3px 12px; border: 1px solid #b8402c; color: #b8402c; border-radius: 12px; letter-spacing: 2px; }
.detail-info h2 { font-family: var(--font-serif); font-size: 40px; letter-spacing: 6px; margin: 14px 0 6px; color: #2b2b2b; text-shadow: 2px 2px 0 #e8cf8a; }
.detail-author { font-size: 15px; color: #6f8e7d; letter-spacing: 2px; margin-bottom: 16px; }
.detail-info p { font-size: 15px; line-height: 2; color: #4a453d; text-indent: 2em; margin-bottom: 10px; }
.detail-facts { display: flex; gap: 10px; flex-wrap: wrap; margin: 16px 0; }
.fact { border: 1px solid rgba(43,43,43,.18); padding: 7px 12px; font-size: 13px; background: rgba(255,255,255,.35); }
.fact b { color: #b8402c; }
.detail-foot { font-size: 12px; color: #4a453d; letter-spacing: 2px; margin-bottom: 18px; }
.detail-btns { display: flex; gap: 14px; flex-wrap: wrap; }

/* 墨滴转场 */
.ink-enter-active, .ink-leave-active { transition: opacity .35s ease; }
.ink-enter-active .modal, .ink-leave-active .modal { transition: transform .35s cubic-bezier(.2,.8,.3,1), opacity .35s; }
.ink-enter-from, .ink-leave-to { opacity: 0; }
.ink-enter-from .modal, .ink-leave-to .modal { transform: scale(.9); }

@media (max-width: 1050px) {
  .level-grid { grid-template-columns: repeat(3, 1fr); }
}
@media (max-width: 900px) {
  .module-grid { grid-template-columns: repeat(2, 1fr); }
  .feature-grid { grid-template-columns: repeat(2, 1fr); }
  .detail-layout { flex-direction: column; align-items: flex-start; }
  .detail-art { width: 160px; align-self: center; }
  .detail-info h2 { font-size: 30px; }
}
@media (max-width: 600px) {
  .home { padding: 0 14px 40px; }
  .hero { padding: 0 18px; min-height: 560px; }
  .hud-right { gap: 10px; font-size: 11px; }
  .bar { width: 80px; }
  .brand-sub { display: none; }
  .level-grid, .module-grid, .feature-grid { grid-template-columns: 1fr; }
  .modal { padding: 24px 20px; }
}
</style>

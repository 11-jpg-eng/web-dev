<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import LoadingMask from '@/components/LoadingMask.vue'
import EmptyTip from '@/components/EmptyTip.vue'
import PaintingInfo from '@/components/PaintingInfo.vue'
import FavoriteButton from '@/components/FavoriteButton.vue'
import { getPainter, getPaintingList } from '@/api/business'
import { withCache } from '@/utils/cache'
import { useRequestState } from '@/composables/useRequestState'

const route = useRoute()
const router = useRouter()
const hid = computed(() => route.params.hid)

/* ===== 与封面一致的 8 位文人立绘 ===== */
const stands = [
  { name: '王维', hid: 1, img: '/game/standee1.png' },
  { name: '苏轼', hid: 2, img: '/game/standee2.png' },
  { name: '黄公望', hid: 3, img: '/game/standee3.png' },
  { name: '倪瓒', hid: 4, img: '/game/standee4.png' },
  { name: '赵孟頫', hid: 32, img: '/game/standee5.png' },
  { name: '沈周', hid: 44, img: '/game/standee6.png' },
  { name: '文徵明', hid: 45, img: '/game/standee7.png' },
  { name: '朱耷', hid: 55, img: '/game/standee8.png' }
]
const currentStand = computed(() => stands.find((s) => String(s.hid) === String(hid.value)) || null)
const skyStars = Array.from({ length: 60 }, (_, i) => ({
  id: i, left: Math.random() * 100, top: Math.random() * 100,
  size: 1 + Math.random() * 2, delay: -(Math.random() * 5), dur: 2 + Math.random() * 4
}))
const fallingLiterati = Array.from({ length: 12 }, (_, i) => ({
  id: i,
  img: stands[i % stands.length].img,
  name: stands[i % stands.length].name,
  left: 3 + Math.random() * 94,
  size: 46 + Math.random() * 46,
  delay: -(Math.random() * 18),
  dur: 12 + Math.random() * 10,
  sway: 20 + Math.random() * 55,
  spin: (Math.random() - 0.5) * 70,
  opacity: 0.22 + Math.random() * 0.28
}))

/* ===== 绚烂跳转过渡页 ===== */
const transition = ref(null)
let transTimer = null
let transTimer2 = null
let transiting = false
function playTransition(label, icon, done) {
  if (transiting) return
  transiting = true
  transition.value = { label, icon }
  clearTimeout(transTimer); clearTimeout(transTimer2)
  transTimer = setTimeout(() => {
    if (done) done()
    transTimer2 = setTimeout(() => {
      transition.value = null
      transiting = false
    }, 420)
  }, 780)
}
function goScene(path, label, icon) {
  if (path === route.fullPath) return
  playTransition(label || '前往', icon || '✦', () => router.push(path))
}
function backToCover() {
  playTransition('返回封面', '卷', () => router.push('/'))
}
function visitPainter(s) {
  goScene('/painters/' + s.hid, s.name, '✦')
}

/* ===== 原有数据逻辑 ===== */
const {
  data: painter,
  showLoading,
  empty,
  error,
  run
} = useRequestState(() => withCache(`painter:${hid.value}`, () => getPainter(hid.value)))

const allPaintings = ref([])
const activePid = ref('')

const related = computed(() => {
  const p = painter.value
  if (!p || !allPaintings.value.length) return []
  const keys = [p.hid, p.id, p.painter_hid, p.author_id, p.name, p.author].filter(Boolean).map(String)
  return allPaintings.value.filter((item) => {
    const candidates = [item.hid, item.painter_hid, item.author_id, item.author, item.painter].filter(Boolean).map(String)
    return candidates.some((c) => keys.includes(c))
  })
})

const paragraphs = (text) => String(text || '').split(/\n+/).map((s) => s.trim()).filter(Boolean)

watch(
  hid,
  () => {
    activePid.value = ''
    run()
    withCache('painting:list', () => getPaintingList())
      .then((res) => {
        allPaintings.value = Array.isArray(res) ? res : res?.list || res?.items || []
      })
      .catch(() => {
        allPaintings.value = []
      })
  },
  { immediate: true }
)
onBeforeUnmount(() => {
  clearTimeout(transTimer); clearTimeout(transTimer2)
  transiting = false
})
</script>

<template>
  <div class="painter-game-page">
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

    <!-- 卷轴慢慢展开遮罩 -->
    <div class="unfold-curtain" aria-hidden="true">
      <div class="unfold-half top"></div>
      <div class="unfold-half bottom"></div>
      <div class="unfold-seal">画<br>室</div>
    </div>

    <!-- 星空 + 飘落文人 -->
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

    <button type="button" class="hub-back" @click="backToCover">‹ 返回封面</button>
    <span class="scroll-rod rod-top" aria-hidden="true"></span>
    <span class="scroll-rod rod-bottom" aria-hidden="true"></span>

    <div class="container painter-container">
      <div class="game-badge">LITERATI STUDIO · 文人画室</div>
      <h1 class="game-title">{{ painter?.name || currentStand?.name || '文人画室' }}</h1>
      <p class="game-subtitle">{{ painter?.dynasty || '朝代未详' }}　{{ painter?.category || '文人画家' }}</p>

      <div class="stage">
        <LoadingMask :visible="showLoading" />
        <EmptyTip v-if="error" type="error" :message="error" retryable @retry="run">
          <button type="button" class="back-link" @click="backToCover">返回封面</button>
        </EmptyTip>
        <EmptyTip v-else-if="empty" message="未找到该画家或数据为空">
          <button type="button" class="back-link" @click="backToCover">返回封面</button>
        </EmptyTip>

        <div v-else class="studio-grid">
          <!-- 左侧：全身立绘主视觉 -->
          <div class="studio-portrait">
            <img v-if="currentStand" :src="currentStand.img" :alt="painter?.name || currentStand.name" />
            <img v-else-if="painter?.img_url" :src="painter.img_url" :alt="painter.name" />
            <div v-else class="no-portrait"><span>{{ (painter?.name || '画').charAt(0) }}</span></div>
            <span class="portrait-name">{{ painter?.name || currentStand?.name }}</span>
          </div>

          <!-- 右侧：生平与作品 -->
          <div class="studio-info">
            <div class="info-top">
              <h2>生平与绘画思想</h2>
              <FavoriteButton type="painter" :item="painter" show-label />
            </div>
            <p v-if="painter?.intro || painter?.summary" class="lead">{{ painter.intro || painter.summary }}</p>
            <p v-for="(para, i) in paragraphs(painter?.biography || painter?.bio || painter?.thought || painter?.introduction)" :key="i">{{ para }}</p>
            <p v-if="!paragraphs(painter?.biography || painter?.bio || painter?.thought || painter?.introduction).length" class="muted">暂无相关内容</p>

            <div class="info-sub">
              <h3>代表作品 <small>点击细看</small></h3>
              <div v-if="related.length" class="works">
                <button v-for="w in related" :key="w.pid" type="button" class="work" @click="activePid = w.pid">
                  <img :src="w.img_url" :alt="w.name" @error="($event.target.style.display = 'none')" />
                  <span>{{ w.name || '未命名作品' }}</span>
                </button>
              </div>
              <p v-else class="muted">暂无关联作品</p>
            </div>

            <div v-if="paragraphs(painter?.reference).length" class="info-ref">
              <h3>参考来源</h3>
              <p v-for="(para, i) in paragraphs(painter.reference)" :key="i" class="reference">{{ para }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- ===== 其他文人：立绘传送门，点击切换画室 ===== -->
      <div class="switch-section">
        <div class="switch-head">
          <span class="master-tag">文 人 传 送 · 拜 访 他 人</span>
          <h2>寻访其他文人</h2>
          <p>点击任意立绘，即刻奔赴他的画室</p>
        </div>
        <div class="stand-line">
          <div v-for="s in stands" :key="s.hid" class="stand"
            :class="{ active: String(s.hid) === String(hid) }"
            @click="visitPainter(s)">
            <img :src="s.img" :alt="s.name" />
            <span class="stand-name">{{ s.name }}</span>
          </div>
        </div>
        <div class="studio-actions">
          <button type="button" class="game-cta" @click="backToCover">返回封面 <i>◈</i></button>
          <button type="button" class="game-cta alt" @click="goScene('/gallery', '画家与作品', '🖼️')">画家与作品 <i>▶</i></button>
        </div>
      </div>
    </div>

    <PaintingInfo :visible="!!activePid" :pid="activePid" @close="activePid = ''" />
  </div>
</template>

<style scoped>
.painter-game-page {
  position: relative;
  min-height: 100vh;
  overflow: hidden;
  color: #e8eef8;
  background: radial-gradient(ellipse 120% 80% at 50% 12%, #1c2b4a 0%, #101a30 45%, #080d1c 100%);
  padding-bottom: 48px;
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
.hub-back {
  position: absolute; top: 22px; left: 26px; z-index: 8;
  padding: 8px 18px; border-radius: 20px; cursor: pointer;
  border: 1px solid rgba(255, 209, 102, .45); background: rgba(10, 18, 36, .65);
  color: #ffd98a; font-size: 13px; letter-spacing: 1px; transition: .25s;
}
.hub-back:hover { background: rgba(255, 209, 102, .18); border-color: #ffd166; }
.painter-container { position: relative; z-index: 2; text-align: center; padding-top: 64px; }
.game-badge { font-size: 12px; letter-spacing: 3px; color: #6fd6c8; margin-bottom: 10px; }
.game-title {
  font-family: var(--font-serif, serif);
  font-size: clamp(44px, 7vw, 84px); font-weight: 800; letter-spacing: 10px;
  margin: 0; line-height: 1.15; color: #ffcf5c;
  text-shadow: 0 2px 0 #fff2c4, 0 4px 24px rgba(255, 190, 70, .6), 0 0 46px rgba(255, 170, 50, .35);
}
.game-subtitle { font-size: clamp(14px, 2vw, 18px); letter-spacing: 5px; color: #cfe0f5; margin: 10px 0 28px; }
.stage { position: relative; min-height: 260px; }
.studio-grid {
  display: grid; grid-template-columns: 280px 1fr; gap: 28px;
  max-width: 1000px; margin: 0 auto; text-align: left; align-items: start;
}
.studio-portrait {
  position: relative; aspect-ratio: 2 / 3; border-radius: 140px 140px 10px 10px;
  border: 2px solid rgba(255, 209, 102, .6); overflow: hidden; background: #efe9dc;
  box-shadow: 0 0 30px rgba(255, 209, 102, .28), inset 0 -40px 30px rgba(8, 13, 28, .5);
  animation: standIn .75s ease both, floatY 4s ease-in-out infinite;
}
@keyframes standIn { from { opacity: 0; transform: translateY(40px); } to { opacity: 1; transform: none; } }
@keyframes floatY { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-7px); } }
.studio-portrait img { width: 100%; height: 100%; object-fit: contain; display: block; }
.no-portrait {
  width: 100%; height: 100%; display: grid; place-items: center;
  background: linear-gradient(135deg, #efe9dd, #e6ddcc);
  font-family: var(--font-serif, serif); font-size: 84px; color: rgba(120, 108, 90, .35);
}
.portrait-name {
  position: absolute; left: 0; right: 0; bottom: 0; text-align: center;
  font-size: 16px; letter-spacing: 4px; color: #ffd98a; padding: 10px 0 8px;
  background: linear-gradient(transparent, rgba(8, 13, 28, .92));
  text-shadow: 0 1px 5px #000;
}
.studio-info {
  padding: 24px 26px; border-radius: 14px;
  background: linear-gradient(160deg, rgba(30, 48, 78, .8), rgba(12, 20, 38, .92));
  border: 1px solid rgba(255, 209, 102, .3);
  box-shadow: 0 18px 46px rgba(0, 0, 0, .35);
}
.info-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.studio-info h2 {
  font-family: var(--font-serif, serif); font-size: 20px; letter-spacing: 2px;
  color: #ffcf5c; margin: 0 0 12px;
}
.studio-info h3 {
  font-family: var(--font-serif, serif); font-size: 16px; letter-spacing: 2px;
  color: #ffd98a; margin: 0 0 12px;
}
.studio-info h3 small { font-size: 11px; color: #8fa9cc; letter-spacing: 1px; margin-left: 8px; }
.studio-info p { margin: 0 0 10px; line-height: 1.95; color: #c8d7ec; font-size: 14px; }
.studio-info .lead { color: #ffe6b0; }
.studio-info .muted, .studio-info .reference { color: #8fa9cc; font-size: 12px; }
.info-sub { margin-top: 20px; padding-top: 18px; border-top: 1px solid rgba(255, 209, 102, .18); }
.info-ref { margin-top: 16px; padding-top: 14px; border-top: 1px solid rgba(255, 209, 102, .14); }
.works { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 12px; }
.work {
  padding: 0; border-radius: 8px; overflow: hidden; cursor: pointer;
  border: 1px solid rgba(255, 209, 102, .28); background: rgba(10, 18, 36, .7);
  color: #e8eef8; text-align: left; transition: .25s;
}
.work:hover { transform: translateY(-4px); border-color: #ffd166; box-shadow: 0 8px 22px rgba(255, 190, 70, .25); }
.work img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; display: block; }
.work span { display: block; padding: 6px 8px; font-size: 12px; color: #ffd98a; }
.back-link { color: #ffd98a; font-size: 13px; cursor: pointer; background: none; border: 0; }

/* ===== 其他文人传送门 ===== */
.switch-section { margin-top: 52px; }
.switch-head { display: flex; flex-direction: column; align-items: center; gap: 4px; margin-bottom: 20px; }
.switch-head .master-tag { font-size: 11px; letter-spacing: 6px; color: #6fd6c8; }
.switch-head h2 {
  font-family: var(--font-serif, serif); font-size: clamp(24px, 3.4vw, 36px);
  letter-spacing: 10px; margin: 2px 0; color: #ffcf5c;
  text-shadow: 0 2px 0 #7a5c1a, 0 4px 18px rgba(255, 190, 70, .45);
}
.switch-head p { font-size: 12px; letter-spacing: 2px; color: #9fb6d4; margin: 0; }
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
.stand img { width: 100%; height: 100%; object-fit: contain; display: block; }
.stand:hover { transform: translateY(-14px) scale(1.06); border-color: #ff6b5b; box-shadow: 0 0 30px rgba(255, 107, 91, .6); z-index: 5; }
.stand.active { border-color: #6fd6c8; box-shadow: 0 0 26px rgba(111, 214, 200, .65); }
.stand-name {
  position: absolute; left: 0; right: 0; bottom: 0; text-align: center;
  font-size: 13px; letter-spacing: 2px; color: #ffd98a; padding: 6px 0 5px;
  background: linear-gradient(transparent, rgba(8, 13, 28, .9));
  text-shadow: 0 1px 5px #000;
}
.studio-actions { display: flex; justify-content: center; gap: 16px; margin-top: 30px; flex-wrap: wrap; }
.game-cta {
  padding: 12px 34px; border-radius: 30px; cursor: pointer;
  border: 1px solid #ffd166; font-size: 16px; letter-spacing: 2px; font-weight: 700;
  color: #1a1206; background: linear-gradient(180deg, #ffe6a0, #f0ac3d);
  box-shadow: 0 6px 26px rgba(240, 172, 61, .4); transition: .25s;
}
.game-cta:hover { transform: translateY(-3px); box-shadow: 0 10px 34px rgba(240, 172, 61, .6); }
.game-cta.alt {
  color: #bfe9e2; border-color: rgba(111, 214, 200, .5);
  background: rgba(20, 40, 60, .6); box-shadow: none;
}
.game-cta.alt:hover { background: rgba(111, 214, 200, .18); border-color: #6fd6c8; }
.game-cta i { font-style: normal; margin-left: 6px; }

/* ===== 与封面一致的入场卷轴 / 场景跳转过渡 ===== */
.unfold-curtain { position: absolute; inset: 0; z-index: 40; pointer-events: none; overflow: hidden; }
.unfold-half { position: absolute; left: 0; right: 0; height: 50%; background: linear-gradient(#0b1122, #101a30); }
.unfold-half.top { top: 0; animation: unfoldTop 1.5s cubic-bezier(.7, 0, .3, 1) forwards; }
.unfold-half.bottom { bottom: 0; animation: unfoldBottom 1.5s cubic-bezier(.7, 0, .3, 1) forwards; }
.unfold-seal {
  position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
  width: 76px; padding: 14px 0; text-align: center; line-height: 1.3;
  border-radius: 8px; background: #b23a2e; color: #fff2e6;
  font-family: var(--font-serif, serif); font-size: 22px; letter-spacing: 4px;
  box-shadow: 0 8px 30px rgba(0, 0, 0, .5);
  animation: sealOut 1.5s ease forwards;
}
@keyframes unfoldTop { 0%, 25% { transform: translateY(0); } 100% { transform: translateY(-100%); } }
@keyframes unfoldBottom { 0%, 25% { transform: translateY(0); } 100% { transform: translateY(100%); } }
@keyframes sealOut { 0%, 35% { opacity: 1; transform: translate(-50%, -50%) scale(1); } 100% { opacity: 0; transform: translate(-50%, -50%) scale(1.4); } }
.scroll-rod { position: absolute; left: -2%; right: -2%; height: 14px; z-index: 3; border-radius: 8px; background: linear-gradient(#e3c67c, #8e6b2e, #e3c67c); box-shadow: 0 4px 14px rgba(0, 0, 0, .5); pointer-events: none; }
.rod-top { top: 0; }
.rod-bottom { bottom: 0; }

.scene-transition {
  position: fixed; inset: 0; z-index: 9999; display: grid; place-items: center;
  background: radial-gradient(circle at 50% 50%, #1c2b4a 0%, #0a1124 60%, #050914 100%);
  overflow: hidden;
}
.trans-ripple {
  position: absolute; left: 50%; top: 50%; border-radius: 50%;
  border: 1px solid rgba(255, 209, 102, .35); transform: translate(-50%, -50%);
  animation: rippleOut 1.3s ease-out infinite;
}
.trans-ripple.r2 { animation-delay: .25s; }
.trans-ripple.r3 { animation-delay: .5s; }
@keyframes rippleOut { from { width: 80px; height: 80px; opacity: .9; } to { width: 900px; height: 900px; opacity: 0; } }
.trans-ring {
  position: absolute; width: 320px; height: 320px; border-radius: 50%;
  border: 2px dashed rgba(255, 209, 102, .45);
  animation: spinRing 8s linear infinite;
}
@keyframes spinRing { to { transform: rotate(360deg); } }
.trans-core { position: relative; z-index: 2; display: flex; flex-direction: column; align-items: center; gap: 10px; }
.trans-icon { font-size: 44px; filter: drop-shadow(0 0 18px rgba(255, 209, 102, .8)); }
.trans-label {
  font-family: var(--font-serif, serif); font-size: clamp(30px, 5vw, 54px); font-weight: 800;
  letter-spacing: 10px; color: #ffcf5c;
  text-shadow: 0 2px 0 #fff2c4, 0 4px 26px rgba(255, 190, 70, .6);
}
.trans-line { width: 120px; height: 1px; background: linear-gradient(90deg, transparent, #ffd166, transparent); }
.trans-sub { font-size: 13px; letter-spacing: 4px; color: #9fb6d4; }
.trans-petal {
  position: absolute; width: 10px; height: 14px; border-radius: 60% 20% 60% 20%;
  background: rgba(255, 209, 102, .75); top: -20px;
  left: calc(var(--i) * 8.33%);
  animation: petalFall 1.6s linear infinite;
  animation-delay: calc(var(--i) * -.15s);
}
@keyframes petalFall { to { transform: translateY(110vh) rotate(540deg); opacity: .2; } }
.fold-enter-active, .fold-leave-active { transition: opacity .4s ease; }
.fold-enter-from, .fold-leave-to { opacity: 0; }

@media (max-width: 820px) {
  .studio-grid { grid-template-columns: 1fr; }
  .studio-portrait { width: 220px; margin: 0 auto; }
}
@media (max-width: 640px) {
  .stand { width: 60px; border-radius: 40px 40px 6px 6px; }
  .stand-line { gap: 4px; }
  .game-title { letter-spacing: 4px; }
}
</style>

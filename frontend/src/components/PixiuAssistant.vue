<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { askPixiu, GREETING, QUICK_ASK } from '@/data/pixiuBrain'

/**
 * 小貔貅 AI 小助手 · 画家与作品页
 * 离线知识问答：画家生平/趣事、作品赏析、画史术语、玩法引导，
 * 回答中的画家与作品可直接点击跳转。
 * 宠物模式：可拖拽摆放、在页面内自主溜达与做小动作，位置本地记忆。
 */
const props = defineProps({
  painters: { type: Array, default: () => [] },
  paintings: { type: Array, default: () => [] }
})
const emit = defineEmits(['open-painter', 'open-painting'])

const PET = 64
const PAD = 12
const MIN_Y = 74

const open = ref(false)
const input = ref('')
const thinking = ref(false)
const bump = ref(0)
const listEl = ref(null)
const messages = ref([])
const petEl = ref(null)

// 宠物状态
const vw = ref(typeof window === 'undefined' ? 1280 : window.innerWidth)
const vh = ref(typeof window === 'undefined' ? 800 : window.innerHeight)
const pos = ref({ x: 0, y: 0 })
const chatPos = ref({ left: 0, top: 0, origin: 'bottom right' })
const walking = ref(false)
const dragging = ref(false)
const action = ref(null)
const bumpText = ref('')

const ACTIONS = [
  { cls: 'act-hop', speech: '蹦一蹦~', ms: 1100 },
  { cls: 'act-spin', speech: '转个圈 ✦', ms: 1200 },
  { cls: 'act-stretch', speech: '伸个懒腰~', ms: 1400 },
  { cls: 'act-nod', speech: '嘿嘿~', ms: 1000 },
  { cls: 'act-sleep', speech: '打个盹 zZ', ms: 2200 },
  { cls: 'act-wiggle', speech: '摇摇尾巴~', ms: 1100 },
  { cls: 'act-treasure', speech: '招财进宝~', ms: 1300 }
]

const reducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

let seq = 0
const uid = () => ++seq
let wanderTimer = null
let walkTimer = null
let actionTimer = null
let bumpTimer = null
let pauseUntil = 0
let dragFrom = null
let actionStreak = 0

function greet() {
  messages.value = [{
    id: uid(),
    role: 'assistant',
    text: GREETING[Math.floor(Math.random() * GREETING.length)],
    links: [],
    suggestions: QUICK_ASK
  }]
}

onMounted(greet)

function clampPos(x, y) {
  const maxX = Math.max(PAD, vw.value - PET - PAD)
  const maxY = Math.max(MIN_Y, vh.value - PET - 20)
  return {
    x: Math.min(maxX, Math.max(PAD, x)),
    y: Math.min(maxY, Math.max(MIN_Y, y))
  }
}

function loadPos() {
  try {
    const saved = JSON.parse(localStorage.getItem('pixiu-pet-pos') || 'null')
    if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) {
      pos.value = clampPos(saved.x, saved.y)
      return
    }
  } catch (_) {}
  pos.value = clampPos(vw.value - 90, vh.value - 168)
}

function savePos() {
  try { localStorage.setItem('pixiu-pet-pos', JSON.stringify(pos.value)) } catch (_) {}
}

function updateChatPos() {
  const w = Math.min(376, vw.value - 32)
  const h = Math.min(540, vh.value - 190)
  let left = pos.value.x - w - 14
  if (left < PAD) left = pos.value.x + PET + 14
  left = Math.min(Math.max(PAD, left), Math.max(PAD, vw.value - w - PAD))
  const top = Math.min(
    Math.max(PAD, pos.value.y + PET - h),
    Math.max(PAD, vh.value - h - PAD)
  )
  const origin = left < pos.value.x ? 'bottom right' : 'bottom left'
  chatPos.value = { left, top, origin }
}

// 气泡显示在宠物靠近屏幕中心的一侧，避免贴边被裁掉
const tipOnRight = computed(() => pos.value.x < vw.value / 2)
const speechText = computed(() => {
  if (dragging.value) return '放我下来呀~'
  if (action.value) return action.value.speech
  if (bumpText.value) return bumpText.value
  return '问小貔貅 ✦'
})
const showSpeech = computed(() => !open.value)

function flashSpeech(text, ms = 1400) {
  bumpText.value = text
  clearTimeout(bumpTimer)
  bumpTimer = setTimeout(() => { bumpText.value = '' }, ms)
}

function doAction() {
  const a = ACTIONS[Math.floor(Math.random() * ACTIONS.length)]
  action.value = a
  clearTimeout(actionTimer)
  actionTimer = setTimeout(() => { action.value = null }, a.ms)
}

function wander() {
  const maxX = Math.max(PAD, vw.value - PET - PAD)
  const maxY = Math.max(MIN_Y, vh.value - PET - 20)
  let tx = pos.value.x
  let ty = pos.value.y
  for (let i = 0; i < 12; i++) {
    tx = PAD + Math.random() * (maxX - PAD)
    ty = MIN_Y + Math.random() * (maxY - MIN_Y)
    // 尽量避开右下角收藏悬浮球
    if (tx > vw.value - 130 && ty > vh.value - 130) continue
    if (Math.hypot(tx - pos.value.x, ty - pos.value.y) >= 130) break
  }
  walking.value = true
  pos.value = { x: tx, y: ty }
  savePos()
  clearTimeout(walkTimer)
  walkTimer = setTimeout(() => { walking.value = false }, 2800)
}

function scheduleNext() {
  clearTimeout(wanderTimer)
  if (reducedMotion()) return
  const delay = 1800 + Math.random() * 2200
  wanderTimer = setTimeout(() => {
    if (open.value || dragging.value || Date.now() < pauseUntil) {
      scheduleNext()
      return
    }
    if (actionStreak < 2 && Math.random() < 0.4) {
      actionStreak++
      doAction()
    } else {
      actionStreak = 0
      wander()
    }
    scheduleNext()
  }, delay)
}

// 拖拽：移动超过 6px 视为拖动，否则视为点击打开聊天
function onPointerDown(e) {
  if (e.pointerType === 'mouse' && e.button !== 0) return
  dragging.value = true
  walking.value = false
  action.value = null
  clearTimeout(walkTimer)
  clearTimeout(actionTimer)
  dragFrom = { px: e.clientX, py: e.clientY, x: pos.value.x, y: pos.value.y, moved: false }
  try { petEl.value?.setPointerCapture?.(e.pointerId) } catch (_) {}
}

function onPointerMove(e) {
  if (!dragging.value || !dragFrom) return
  const dx = e.clientX - dragFrom.px
  const dy = e.clientY - dragFrom.py
  if (Math.hypot(dx, dy) > 6) dragFrom.moved = true
  if (dragFrom.moved) {
    pos.value = clampPos(dragFrom.x + dx, dragFrom.y + dy)
    if (open.value) updateChatPos()
  }
}

function onPointerUp() {
  if (!dragging.value) return
  const moved = !!dragFrom?.moved
  dragging.value = false
  dragFrom = null
  if (moved) {
    savePos()
    pauseUntil = Date.now() + 7000
    flashSpeech('拖着走咯~', 1300)
  } else {
    toggle()
  }
  scheduleNext()
}

function onPointerCancel() {
  dragging.value = false
  dragFrom = null
  scheduleNext()
}

function onKeydown(e) {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    toggle()
  }
}

function onResize() {
  vw.value = window.innerWidth
  vh.value = window.innerHeight
  pos.value = clampPos(pos.value.x, pos.value.y)
  savePos()
  updateChatPos()
}

watch(open, (isOpen) => {
  if (isOpen) {
    walking.value = false
    action.value = null
    clearTimeout(walkTimer)
    clearTimeout(actionTimer)
    updateChatPos()
    scrollBottom()
  } else {
    pauseUntil = Date.now() + 3500
    scheduleNext()
  }
})

onMounted(() => {
  loadPos()
  updateChatPos()
  window.addEventListener('resize', onResize)
  scheduleNext()
})

onUnmounted(() => {
  clearTimeout(wanderTimer)
  clearTimeout(walkTimer)
  clearTimeout(actionTimer)
  clearTimeout(bumpTimer)
  window.removeEventListener('resize', onResize)
})

async function scrollBottom() {
  await nextTick()
  if (listEl.value) listEl.value.scrollTop = listEl.value.scrollHeight
}

function toggle() {
  open.value = !open.value
  bump.value = 0
  if (open.value) scrollBottom()
}

function send(text) {
  const q = String(text ?? input.value).trim()
  if (!q || thinking.value) return
  input.value = ''
  messages.value.push({ id: uid(), role: 'user', text: q, links: [], suggestions: [] })
  thinking.value = true
  flashSpeech('翻画谱中…', 1500)
  scrollBottom()
  // 稍微停顿，让「翻画谱」的小动作看得见
  setTimeout(() => {
    const res = askPixiu(q, { painters: props.painters, paintings: props.paintings })
    messages.value.push({ id: uid(), role: 'assistant', ...res })
    thinking.value = false
    scrollBottom()
  }, 420)
}

function onLink(link) {
  if (link.type === 'painter') emit('open-painter', link.id)
  else if (link.type === 'painting') emit('open-painting', link.id)
}
</script>

<template>
  <div class="pixiu-assistant">
    <!-- 可拖拽、会自己溜达的小貔貅 -->
    <div
      ref="petEl"
      class="px-pet"
      :class="{ 'is-walking': walking, 'is-dragging': dragging, 'is-acting': !!action }"
      :style="{ left: pos.x + 'px', top: pos.y + 'px' }"
      role="button"
      tabindex="0"
      aria-label="小貔貅，点击提问，拖动可移动"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerCancel"
      @keydown="onKeydown"
    >
      <button
        type="button"
        class="pixiu-fab"
        :class="{ 'is-open': open }"
        tabindex="-1"
        aria-label="向小貔貅提问"
      >
        <span class="px-halo" aria-hidden="true"></span>
        <span class="px-ring" aria-hidden="true"></span>
        <img
          src="/assistant/pixiu.jpg"
          alt="小貔貅"
          class="px-face"
          :class="action?.cls"
          draggable="false"
        />
      </button>
      <span v-if="showSpeech" class="px-tip" :class="{ 'on-right': tipOnRight }">
        {{ speechText }}
      </span>
    </div>

    <transition name="px-panel">
      <section
        v-if="open"
        class="px-chat"
        role="dialog"
        aria-label="小貔貅文人画小助手"
        :style="{
          left: chatPos.left + 'px',
          top: chatPos.top + 'px',
          transformOrigin: chatPos.origin
        }"
      >
        <header class="px-head">
          <div class="px-avatar">
            <img src="/assistant/pixiu.jpg" alt="小貔貅" />
            <span class="px-online" title="在线"></span>
          </div>
          <div class="px-title">
            <h3>小貔貅 · 画中小助手</h3>
            <p>不懂就问我，招财也答疑 ✦</p>
          </div>
          <button type="button" class="px-close" aria-label="收起" @click="open = false">×</button>
        </header>

        <div ref="listEl" class="px-body">
          <div
            v-for="m in messages" :key="m.id"
            class="px-row" :class="m.role"
          >
            <img v-if="m.role === 'assistant'" src="/assistant/pixiu.jpg" alt="" class="px-msg-face" />
            <div class="px-bubble">
              <p v-for="(line, i) in String(m.text).split('\n\n')" :key="i" class="px-line">{{ line }}</p>
              <div v-if="m.links?.length" class="px-links">
                <button
                  v-for="(l, i) in m.links" :key="i"
                  type="button" class="px-link" @click="onLink(l)"
                >{{ l.label }} →</button>
              </div>
              <div v-if="m.suggestions?.length" class="px-quicks">
                <button
                  v-for="s in m.suggestions" :key="s"
                  type="button" class="px-quick" @click="send(s)"
                >{{ s }}</button>
              </div>
            </div>
          </div>

          <div v-if="thinking" class="px-row assistant">
            <img src="/assistant/pixiu.jpg" alt="" class="px-msg-face" />
            <div class="px-bubble px-thinking">
              <span>小貔貅翻画谱中</span>
              <i></i><i></i><i></i>
            </div>
          </div>
        </div>

        <form class="px-input" @submit.prevent="send()">
          <input
            v-model="input"
            type="text"
            placeholder="问画家、作品、趣事或术语…"
            aria-label="输入问题"
            maxlength="120"
          />
          <button type="submit" :disabled="!input.trim() || thinking" aria-label="发送">发送</button>
        </form>
      </section>
    </transition>
  </div>
</template>

<style scoped>
/* 仅用于宠物气泡的可爱字体（站酷快乐体子集，SIL OFL），聊天窗问答字体不受影响 */
@font-face {
  font-family: 'PixiuCute';
  src: url('/assistant/pixiu-cute.woff2') format('woff2');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}

.pixiu-assistant {
  position: fixed;
  inset: 0;
  z-index: 65;
  pointer-events: none;
}
.pixiu-assistant > * { pointer-events: auto; }

/* 宠物本体 */
.px-pet {
  position: fixed;
  width: 64px;
  height: 64px;
  cursor: grab;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  outline: none;
}
.px-pet.is-walking {
  transition: left 2.7s ease-in-out, top 2.7s ease-in-out;
}
.px-pet.is-dragging { cursor: grabbing; }
.px-pet:focus-visible .px-face { box-shadow: 0 0 0 3px #ffe6a0, 0 6px 24px rgba(255, 190, 70, .55); }

.pixiu-fab {
  position: relative;
  width: 64px;
  height: 64px;
  border: 0;
  padding: 0;
  border-radius: 50%;
  background: transparent;
  cursor: inherit;
  animation: pxFloat 3.6s ease-in-out infinite;
}
.px-pet.is-walking .pixiu-fab { animation-duration: 1.1s; }
.px-pet.is-dragging .pixiu-fab,
.px-pet.is-acting .pixiu-fab { animation: none; }
.px-halo {
  position: absolute; inset: -8px; border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 209, 102, .42), transparent 70%);
  animation: pxHalo 2.8s ease-in-out infinite alternate;
}
.px-ring {
  position: absolute; inset: -3px; border-radius: 50%;
  border: 2px dashed rgba(255, 209, 102, .75);
  animation: pxSpin 18s linear infinite;
}
.px-face {
  position: relative; z-index: 1;
  width: 100%; height: 100%;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid #ffd166;
  box-shadow: 0 6px 24px rgba(255, 190, 70, .45), inset 0 0 0 2px rgba(255, 255, 255, .35);
  transition: transform .25s ease;
}
.px-pet:hover .px-face { transform: scale(1.08) rotate(-5deg); }
.px-pet.is-dragging .px-face { transform: scale(1.12); }
.pixiu-fab.is-open .px-ring { animation-duration: 9s; border-style: solid; }

/* 自主动作 */
.act-hop { animation: pxActHop 1.1s ease-in-out 1 !important; }
.act-spin { animation: pxActSpin 1.2s ease-in-out 1 !important; }
.act-stretch { animation: pxActStretch 1.4s ease-in-out 1 !important; }
.act-nod { animation: pxActNod 1s ease-in-out 1 !important; }
.act-sleep { animation: pxActSleep 2.2s ease-in-out 1 !important; }
.act-wiggle { animation: pxActWiggle 1.1s ease-in-out 1 !important; }
.act-treasure { animation: pxActTreasure 1.3s ease-in-out 1 !important; }

@keyframes pxFloat { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-7px); } }
@keyframes pxHalo { from { opacity: .5; transform: scale(.95); } to { opacity: 1; transform: scale(1.12); } }
@keyframes pxSpin { to { transform: rotate(360deg); } }
@keyframes pxActHop {
  0%, 100% { transform: translateY(0) scale(1, 1); }
  25% { transform: translateY(-18px) scale(.94, 1.08); }
  55% { transform: translateY(-2px) scale(1.08, .92); }
  75% { transform: translateY(-10px) scale(.97, 1.04); }
}
@keyframes pxActSpin {
  0% { transform: rotate(0) scale(1); }
  50% { transform: rotate(180deg) scale(1.1); }
  100% { transform: rotate(360deg) scale(1); }
}
@keyframes pxActStretch {
  0%, 100% { transform: scale(1, 1); }
  40% { transform: scale(1.16, .86) translateY(6px); }
  70% { transform: scale(.92, 1.12) translateY(-4px); }
}
@keyframes pxActNod {
  0%, 100% { transform: rotate(0); }
  30% { transform: rotate(12deg) translateY(2px); }
  65% { transform: rotate(-10deg) translateY(1px); }
}
@keyframes pxActSleep {
  0%, 100% { transform: rotate(0) scale(1); }
  40%, 70% { transform: rotate(-9deg) scale(.96, .92) translateY(5px); }
}
@keyframes pxActWiggle {
  0%, 100% { transform: rotate(0); }
  25% { transform: rotate(-14deg); }
  75% { transform: rotate(14deg); }
}
@keyframes pxActTreasure {
  0%, 100% { transform: scale(1) rotate(0); }
  30% { transform: scale(1.16) rotate(-8deg); }
  60% { transform: scale(1.1) rotate(8deg); }
}

/* 可爱字体气泡 */
.px-tip {
  position: absolute; right: 72px; top: 50%; transform: translateY(-50%);
  white-space: nowrap;
  padding: 6px 13px 7px;
  border-radius: 999px;
  border: 1px solid rgba(255, 209, 102, .68);
  background: linear-gradient(180deg, rgba(30, 48, 84, .95), rgba(14, 26, 50, .95));
  color: #ffe6a0;
  font-family: 'PixiuCute', 'STHupo', 'YouYuan', '幼圆', 'Comic Sans MS', cursive;
  font-size: 14px;
  letter-spacing: .5px;
  text-shadow: 0 1px 6px rgba(255, 190, 70, .45);
  box-shadow: 0 6px 18px rgba(0, 0, 0, .35), 0 0 12px rgba(255, 209, 102, .18);
  animation: pxTip 3s ease-in-out infinite;
  pointer-events: none;
}
.px-tip.on-right { right: auto; left: 72px; }
.px-tip::after {
  content: '';
  position: absolute; right: -6px; top: 50%;
  width: 10px; height: 10px; transform: translateY(-50%) rotate(45deg);
  background: rgba(14, 26, 50, .95);
  border-top: 1px solid rgba(255, 209, 102, .68);
  border-right: 1px solid rgba(255, 209, 102, .68);
}
.px-tip.on-right::after {
  right: auto; left: -6px;
  border: 0;
  border-bottom: 1px solid rgba(255, 209, 102, .68);
  border-left: 1px solid rgba(255, 209, 102, .68);
}
.px-pet.is-dragging .px-tip { animation: none; }
@keyframes pxTip { 0%, 100% { opacity: .94; transform: translateY(-50%); } 50% { opacity: 1; transform: translateY(calc(-50% - 3px)); } }

/* 聊天面板（问答字体沿用全站默认，保持不变） */
.px-chat {
  position: fixed;
  width: min(376px, calc(100vw - 32px));
  height: min(540px, calc(100vh - 190px));
  display: flex;
  flex-direction: column;
  border-radius: 16px;
  overflow: hidden;
  background: linear-gradient(165deg, rgba(24, 42, 74, .97), rgba(9, 17, 34, .98));
  border: 1px solid rgba(255, 209, 102, .55);
  box-shadow: 0 20px 54px rgba(0, 0, 0, .55), 0 0 28px rgba(255, 190, 70, .16);
  backdrop-filter: blur(10px);
}
.px-head {
  display: flex; align-items: center; gap: 10px;
  padding: 11px 14px;
  border-bottom: 1px solid rgba(255, 209, 102, .25);
  background: linear-gradient(90deg, rgba(255, 209, 102, .14), transparent);
}
.px-avatar { position: relative; flex: none; width: 42px; height: 42px; }
.px-avatar img {
  width: 100%; height: 100%; object-fit: cover; border-radius: 50%;
  border: 1.5px solid #ffd166;
}
.px-online {
  position: absolute; right: 0; bottom: 0;
  width: 10px; height: 10px; border-radius: 50%;
  background: #6fd6c8; border: 2px solid #10213e;
  box-shadow: 0 0 8px rgba(111, 214, 200, .8);
}
.px-title { flex: 1; min-width: 0; }
.px-title h3 {
  margin: 0; font-family: var(--font-serif); font-size: 15px; color: #ffcf5c;
  text-shadow: 0 0 12px rgba(255, 190, 70, .35);
}
.px-title p { margin: 2px 0 0; font-size: 11px; color: #9fb6d4; }
.px-close {
  border: 0; background: transparent; color: #9fb6d4;
  font-size: 24px; line-height: 1; cursor: pointer; padding: 2px 6px;
}
.px-close:hover { color: #ffd98a; }

.px-body {
  flex: 1; overflow-y: auto;
  padding: 14px 12px;
  display: flex; flex-direction: column; gap: 12px;
  scrollbar-width: thin; scrollbar-color: rgba(255, 209, 102, .3) transparent;
}
.px-row { display: flex; align-items: flex-start; gap: 8px; animation: pxIn .28s ease both; }
.px-row.user { justify-content: flex-end; }
.px-msg-face {
  flex: none; width: 30px; height: 30px; border-radius: 50%; object-fit: cover;
  border: 1px solid rgba(255, 209, 102, .6);
}
.px-bubble {
  max-width: calc(100% - 44px);
  padding: 9px 12px;
  border-radius: 12px;
  font-size: 12.5px;
  line-height: 1.75;
  color: #dbe8fa;
  background: rgba(16, 30, 56, .9);
  border: 1px solid rgba(143, 169, 204, .28);
  border-top-left-radius: 3px;
  word-break: break-word;
}
.px-row.user .px-bubble {
  background: linear-gradient(160deg, #ffe6a0, #f0ac3d);
  border-color: #ffd166;
  color: #1a1206;
  border-top-left-radius: 12px;
  border-top-right-radius: 3px;
  font-weight: 500;
}
.px-line { margin: 0 0 8px; white-space: pre-wrap; }
.px-line:last-child { margin-bottom: 0; }
.px-links, .px-quicks { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.px-link, .px-quick {
  font-size: 11px;
  border-radius: 999px;
  cursor: pointer;
  padding: 4px 10px;
  transition: transform .15s ease, background .15s ease;
}
.px-link {
  border: 1px solid rgba(255, 209, 102, .55);
  background: rgba(255, 209, 102, .14);
  color: #ffe6a0;
}
.px-link:hover { background: #ffd166; color: #1a1206; transform: translateY(-1px); }
.px-quick {
  border: 1px solid rgba(111, 214, 200, .35);
  background: rgba(111, 214, 200, .08);
  color: #bfe9e2;
}
.px-quick:hover { background: rgba(111, 214, 200, .22); transform: translateY(-1px); }

.px-thinking { display: flex; align-items: center; gap: 5px; color: #9fb6d4; }
.px-thinking i {
  width: 5px; height: 5px; border-radius: 50%; background: #ffd166;
  animation: pxDot 1s ease-in-out infinite;
}
.px-thinking i:nth-child(2) { animation-delay: .16s; }
.px-thinking i:nth-child(3) { animation-delay: .32s; }
@keyframes pxDot { 0%, 80%, 100% { opacity: .3; transform: translateY(0); } 40% { opacity: 1; transform: translateY(-4px); } }
@keyframes pxIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }

.px-input {
  display: flex; gap: 8px;
  padding: 10px 12px;
  border-top: 1px solid rgba(255, 209, 102, .25);
  background: rgba(8, 15, 30, .7);
}
.px-input input {
  flex: 1; min-width: 0;
  border: 1px solid rgba(143, 169, 204, .35);
  border-radius: 999px;
  background: rgba(16, 30, 56, .8);
  color: #e8eef8;
  font-size: 12.5px;
  padding: 8px 13px;
  outline: none;
}
.px-input input:focus { border-color: #ffd166; }
.px-input input::placeholder { color: #8fa9cc; }
.px-input button {
  flex: none;
  border: 1px solid #ffd166;
  border-radius: 999px;
  background: linear-gradient(180deg, #ffe6a0, #f0ac3d);
  color: #1a1206;
  font-weight: 700;
  font-size: 12.5px;
  padding: 0 15px;
  cursor: pointer;
}
.px-input button:disabled { opacity: .45; cursor: not-allowed; }

.px-panel-enter-active, .px-panel-leave-active {
  transition: opacity .22s ease, transform .22s cubic-bezier(.2, .8, .3, 1);
}
.px-panel-enter-from, .px-panel-leave-to { opacity: 0; transform: scale(.9) translateY(12px); }

@media (max-width: 600px) {
  .px-tip { font-size: 13px; padding: 5px 10px 6px; }
}
@media (prefers-reduced-motion: reduce) {
  .pixiu-fab, .px-halo, .px-ring, .px-tip, .px-face, .px-thinking i { animation: none !important; }
}
</style>

<script setup>
/**
 * OpeningTheater —— 全屏真人讲解式开场教学 / 视频教学剧场
 * 每一幕占满整个视口（100vh），以真实画家肖像作主讲老师，配中文语音朗读、
 * 大字幕、大画板同步演示与鎏金墨韵动效，取代小卡片示例与小弹窗教程。
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import PixelGrid from '@/components/PixelGrid.vue'
import {
  playTheaterOpen,
  playTheaterTransition,
  playTheaterClick,
  playTheaterBead,
  playTheaterFinish,
  playTheaterToggle,
  setTheaterAudioEnabled,
  unlockTheaterAudio
} from '@/utils/theaterAudio.js'

const props = defineProps({
  variant: { type: String, default: 'intro' }, // intro | tutorial
  cells: { type: Array, default: () => [] },   // 成品示例格子
  target: { type: Array, default: () => [] },  // 底稿目标
  workName: { type: String, default: '富春山居图' }
})
const emit = defineEmits(['finish', 'close'])

// 主讲老师：黄公望（元四家之首，《富春山居图》作者），与示例作品对应
const LECTURER = {
  name: '黄公望',
  title: '元四家之首 · 《富春山居图》作者',
  portrait: './portraits/p3.jpg'
}

const INTRO_SCENES = [
  {
    no: '01',
    kicker: '开场 · 欢迎来到拼豆工坊',
    title: '一幅名画，是怎样拼出来的？',
    subtitle: '五色墨阶，十二乘十二格，一格一豆',
    narration: '诸位好，我是黄公望。这幅《富春山居图》，用的是清、淡、重、浓、焦五色墨阶。今天我带大家，把它一格一格拼成拼豆画。别担心，跟着演示走，三步就能学会。',
    demo: 'finished',
    points: ['看一眼成品，心里先有个模样', '整幅画只由 12 × 12 个小格组成', '每格放一颗对应墨色的"豆"']
  },
  {
    no: '02',
    kicker: '第一步 · 认墨色、看底稿',
    title: '淡色底稿点，就是放豆的位置',
    subtitle: '清、淡、重、浓、焦 · 由浅入深五色墨',
    narration: '先看画板上的淡色底稿点。每一个点，就是一格该放的墨色：越浅越清，越深越浓。先认墨色，再看坐标，心里就有数了。',
    demo: 'guide',
    points: ['淡色圆点 = 提示你这一格该放什么墨', '墨色由淡到浓，共五阶', '打开"底稿提示"随时对照']
  },
  {
    no: '03',
    kicker: '第二步 · 照底稿逐格放豆',
    title: '选墨色、执笔刷，一格格点涂',
    subtitle: '点击或拖动上色 · 点「临摹步骤」一键取用建议笔墨',
    narration: '接下来选墨色、执笔刷，照着底稿逐格点涂。可以按住拖动连续上色；点「临摹步骤」，还能一键取用建议的笔墨，跟着一步步来更省心。',
    demo: 'fill',
    points: ['先选墨色，再选皴、点、染、留白笔刷', '照底稿逐格点涂，或直接拖动', '跟着右侧「临摹步骤」走更省心']
  },
  {
    no: '04',
    kicker: '第三步 · 评分、存最高分',
    title: '拼好点评分，成绩自动记住',
    subtitle: '按墨阶吻合度与笔刷契合度打分',
    narration: '拼好后，点「完成临摹 · 评分」，系统会按墨阶吻合度和笔刷契合度打分，最高分自动记住。现在，去看示例学会怎么拼，再搜一幅你喜欢的画吧。',
    demo: 'score',
    points: ['对照底稿检查深浅是否到位', '完成临摹 · 评分，看吻合度', '每幅画的最高分都会自动保存']
  }
]

const TUTORIAL_SCENES = [
  {
    no: '01', kicker: '教学第一章 · 看懂底稿', title: '每个底稿点，都是一格提示',
    subtitle: '清、淡、重、浓、焦五色墨阶',
    narration: '进入一幅画后，画板上会显示淡色底稿点。每一个点对应一格该放的墨色，深浅不同，代表清、淡、重、浓、焦五色墨。',
    demo: 'guide', points: ['底稿点会告诉你位置和墨色', '由浅到深共五阶', '不确定就开着"显示底稿提示"']
  },
  {
    no: '02', kicker: '教学第二章 · 选墨色与笔刷',
    title: '先选墨，再挑图式笔刷',
    subtitle: '皴写山石 · 点作苔痕 · 染分层次 · 留白作云雾',
    narration: '在下方调色板先选墨色，由淡到浓；再选图式笔刷：皴写山石肌理，点作苔痕，染分层次，留白作云雾流水。',
    demo: 'fill', points: ['墨色决定深浅', '笔刷决定皴、点、染、留白', '照底稿提示挑最贴近的笔墨']
  },
  {
    no: '03', kicker: '教学第三章 · 照图逐格点涂',
    title: '跟着临摹步骤，一格一格来',
    subtitle: '点击或拖动上色 · 一键取用当前步骤建议笔墨',
    narration: '按底稿提示逐格点击，或者按住拖动上色。点「临摹步骤」可一键取用当前步骤建议的墨色与笔刷，跟着步骤走更省心。',
    demo: 'fill', points: ['点格或拖动都能上色', '点步骤即可自动取用建议笔墨', '画错了就换墨色覆盖或擦除']
  },
  {
    no: '04', kicker: '教学第四章 · 完成评分',
    title: '拼完评分，越拼越熟',
    subtitle: '按墨阶吻合度和笔刷契合度打分',
    narration: '拼好后点「完成临摹 · 评分」，会按墨阶吻合度和笔刷契合度打分。勾选「显示底稿提示」能随时对照，不会拼也不怕。',
    demo: 'score', points: ['评分看墨阶与笔刷两项', '历史最高分自动保存', '随时可重看这段讲解']
  }
]

const scenes = computed(() => (props.variant === 'tutorial' ? TUTORIAL_SCENES : INTRO_SCENES))
const sceneIndex = ref(0)
const scene = computed(() => scenes.value[sceneIndex.value] || scenes.value[0])
const playing = ref(true)
const voiceOn = ref(true)
const sfxOn = ref(true)
const speaking = ref(false)
const fillProgress = ref(0) // 0..1 第三步逐格填色动画
const transitioning = ref(false)
const transDir = ref('next')
const enterDir = ref('next')

let playTimer = null
let fillTimer = null
let transTimer = null
let transEndTimer = null
let speakToken = 0
let beadStep = 0

function pickVoice() {
  try {
    const voices = window.speechSynthesis?.getVoices?.() || []
    const zh = voices.filter((v) => /zh|cmn/i.test(v.lang))
    // 沉稳成人讲解声，优先男声/沉稳音色
    const calm = zh.find((v) => /yunxi|yunjian|kangkang|男|male|成人/i.test(v.name))
    return calm || zh[0] || voices[0] || null
  } catch { return null }
}

function stopSpeech() {
  speakToken++
  speaking.value = false
  try { window.speechSynthesis?.cancel?.() } catch { /* 忽略浏览器差异 */ }
}

function speakCurrent() {
  stopSpeech()
  if (!voiceOn.value || !playing.value) return
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
  const token = speakToken
  try {
    const u = new SpeechSynthesisUtterance(scene.value.narration)
    u.lang = 'zh-CN'
    u.rate = 0.96
    u.pitch = 0.92
    u.volume = 1
    const v = pickVoice()
    if (v) u.voice = v
    u.onstart = () => { if (token === speakToken) speaking.value = true }
    u.onend = () => { if (token === speakToken) speaking.value = false }
    u.onerror = () => { if (token === speakToken) speaking.value = false }
    speaking.value = true
    window.speechSynthesis.speak(u)
  } catch { speaking.value = false }
}

function clearTimers() {
  if (playTimer) { clearTimeout(playTimer); playTimer = null }
  if (fillTimer) { clearInterval(fillTimer); fillTimer = null }
}
function clearTransTimers() {
  if (transTimer) { clearTimeout(transTimer); transTimer = null }
  if (transEndTimer) { clearTimeout(transEndTimer); transEndTimer = null }
}

function scheduleNext() {
  clearTimers()
  if (!playing.value) return
  // 按讲解词长度估算一幕时长，保证无音频设备时也能自动推进
  const ms = Math.max(5200, Math.min(15000, scene.value.narration.length * 175 + 1800))
  playTimer = setTimeout(() => {
    if (sceneIndex.value < scenes.value.length - 1) {
      activateScene(sceneIndex.value + 1, { dir: 'next' })
    } else {
      playing.value = false
      stopSpeech()
      playTheaterFinish()
    }
  }, ms)
}

function startFillAnimation() {
  if (fillTimer) { clearInterval(fillTimer); fillTimer = null }
  if (scene.value.demo !== 'fill') { fillProgress.value = 1; return }
  fillProgress.value = 0
  beadStep = 0
  let tick = 0
  fillTimer = setInterval(() => {
    fillProgress.value = Math.min(1, fillProgress.value + 0.02)
    tick++
    // 每两帧落一颗豆，配清脆五声木鱼音
    if (playing.value && tick % 2 === 0 && fillProgress.value < 1) {
      playTheaterBead(beadStep++)
    }
    if (fillProgress.value >= 1 && fillTimer) { clearInterval(fillTimer); fillTimer = null }
  }, 70)
}

function setScene(idx, dir = 'next') {
  sceneIndex.value = Math.max(0, Math.min(scenes.value.length - 1, idx))
  enterDir.value = dir
  startFillAnimation()
  speakCurrent()
  scheduleNext()
}

function activateScene(idx, opts = {}) {
  const target = Math.max(0, Math.min(scenes.value.length - 1, idx))
  const dir = opts.dir || (target >= sceneIndex.value ? 'next' : 'prev')
  clearTransTimers()
  if (opts.immediate) {
    transitioning.value = false
    setScene(target, dir)
    return
  }
  // 全屏转场：墨幕扫过 + 鎏金光晕 + 印章闪现，与风铃音效同步
  transDir.value = dir
  transitioning.value = true
  playTheaterTransition(dir)
  transTimer = setTimeout(() => {
    setScene(target, dir)
    transTimer = null
  }, 240)
  transEndTimer = setTimeout(() => {
    transitioning.value = false
    transEndTimer = null
  }, 760)
}

function nextScene() {
  playTheaterClick()
  if (sceneIndex.value < scenes.value.length - 1) activateScene(sceneIndex.value + 1, { dir: 'next' })
  else finish()
}
function prevScene() {
  playTheaterClick()
  if (sceneIndex.value > 0) activateScene(sceneIndex.value - 1, { dir: 'prev' })
}
function onSegmentClick(i) {
  playTheaterClick()
  activateScene(i, { dir: i >= sceneIndex.value ? 'next' : 'prev' })
}
function togglePlay() {
  playTheaterClick()
  playing.value = !playing.value
  if (playing.value) { speakCurrent(); scheduleNext(); startFillAnimation() }
  else { stopSpeech(); clearTimers() }
}
function toggleVoice() {
  unlockTheaterAudio()
  playTheaterToggle(!voiceOn.value)
  voiceOn.value = !voiceOn.value
  if (voiceOn.value && playing.value) speakCurrent()
  else stopSpeech()
}
function toggleSfx() {
  sfxOn.value = !sfxOn.value
  setTheaterAudioEnabled(sfxOn.value)
  if (sfxOn.value) {
    unlockTheaterAudio()
    playTheaterToggle(true)
  }
}
function replaySpeech() {
  playTheaterClick()
  speakCurrent()
}
function finish() {
  playTheaterFinish()
  stopSpeech()
  clearTimers()
  clearTransTimers()
  emit('finish')
}
function close() {
  playTheaterClick()
  stopSpeech()
  clearTimers()
  clearTransTimers()
  emit('close')
}
function goMainHub() {
  stopSpeech()
  clearTimers()
  clearTransTimers()
  window.location.href = '../#hub'
}

/** 演示画板：按当前幕展示成品 / 底稿 / 逐步填色 / 完成态 */
const demoCells = computed(() => {
  const base = props.target || []
  const prog = scene.value.demo === 'guide' ? 0 : scene.value.demo === 'fill' ? fillProgress.value : 1
  if (scene.value.demo === 'finished' || scene.value.demo === 'score') {
    return props.cells && props.cells.length ? props.cells : base.map((r) => r.map((v) => (v ? { ink: v, brush: 'cun' } : null)))
  }
  const total = base.flat().filter((v) => v > 0).length
  const need = Math.round(total * prog)
  let placed = 0
  return base.map((row) => row.map((v) => {
    if (!v) return null
    placed++
    return placed <= need ? { ink: v, brush: 'cun' } : null
  }))
})
const demoTarget = computed(() => (scene.value.demo === 'finished' ? [] : props.target || []))

watch(() => props.variant, () => activateScene(0, { immediate: true }))

onMounted(() => {
  // 浏览器通常要求用户手势后才允许语音/音频；先尝试一次，被拦截时由点击任意处解锁
  unlockTheaterAudio()
  setTheaterAudioEnabled(sfxOn.value)
  activateScene(0, { immediate: true })
  playTheaterOpen()
})
onBeforeUnmount(() => { stopSpeech(); clearTimers(); clearTransTimers() })
</script>

<template>
  <section class="theater" role="dialog" aria-modal="true" :aria-label="variant === 'tutorial' ? '真人讲解教学' : '开场教学'" @pointerdown="unlockTheaterAudio">
    <!-- 绚烂背景：墨夜渐变 + 鎏金光晕 + 流动云纹 + 星点 -->
    <div class="th-bg" aria-hidden="true">
      <div class="th-glow g1"></div>
      <div class="th-glow g2"></div>
      <div class="th-glow g3"></div>
      <div class="th-mountains">
        <svg viewBox="0 0 1440 320" preserveAspectRatio="none">
          <path d="M0 260 Q160 170 320 225 T640 200 T960 230 T1280 185 T1440 220 L1440 320 L0 320 Z" fill="rgba(212,175,110,.06)" />
          <path d="M0 285 Q220 215 440 258 T880 245 T1440 265 L1440 320 L0 320 Z" fill="rgba(196,164,102,.09)" />
        </svg>
      </div>
      <span v-for="i in 18" :key="i" class="th-sparkle" :style="{ '--i': i, '--x': ((i * 37) % 96) + '%', '--y': ((i * 53) % 88) + '%', '--d': (i % 5) + 's' }"></span>
    </div>

    <!-- 顶栏 -->
    <header class="th-top">
      <div class="th-brand">
        <span class="th-seal">拼</span>
        <div>
          <b>拼豆工坊 · 真人讲解课堂</b>
          <small>{{ variant === 'tutorial' ? '不会拼？跟着老师一步步学' : '先看示例，学会怎么拼' }}</small>
        </div>
      </div>
      <div class="th-top-right">
        <span class="th-chapter-count">{{ scene.no }} <i>/</i> 0{{ scenes.length }}</span>
        <button type="button" class="th-icon-btn" @click="toggleVoice" :title="voiceOn ? '关闭语音讲解' : '开启语音讲解'">
          {{ voiceOn ? '🗣 作者语音朗读 开' : '🔇 作者语音朗读 关' }}
        </button>
        <button type="button" class="th-icon-btn" @click="toggleSfx" :title="sfxOn ? '关闭音效与转场声' : '开启音效与转场声'">
          {{ sfxOn ? '🎵 音效开' : '🔕 音效关' }}
        </button>
        <button type="button" class="th-icon-btn th-home-btn" @click="goMainHub" title="返回主关卡（主界面）">🏯 返回主关卡</button>
        <button type="button" class="th-icon-btn" @click="close">跳过 ×</button>
      </div>
    </header>

    <!-- 主体：左侧主讲老师大立绘 + 讲解字幕，右侧大演示画板 + 要点 -->
    <main class="th-main">
      <div class="th-lecturer">
        <div class="th-portrait-wrap" :class="{ talking: speaking }">
          <div class="th-halo"></div>
          <div class="th-ring r1"></div>
          <div class="th-ring r2"></div>
          <div class="th-portrait-frame">
            <img :src="LECTURER.portrait" :alt="LECTURER.name + '肖像'" />
            <div class="th-nameplate">
              <b>{{ LECTURER.name }}</b>
              <span>主讲老师</span>
            </div>
          </div>
          <div class="th-title">{{ LECTURER.title }}</div>
          <div class="th-wave" :class="{ active: speaking }">
            <span v-for="i in 7" :key="i" :style="{ '--i': i }"></span>
          </div>
        </div>

        <div class="th-speech-card" :key="scene.no + '-speech'" :class="'enter-' + enterDir">
          <div class="th-speech-tag">{{ speaking ? '● 正在讲解' : '讲解词' }}</div>
          <p class="th-speech-text">{{ scene.narration }}</p>
          <button type="button" class="th-replay" @click="replaySpeech">↻ 重听这一句</button>
        </div>
      </div>

      <div class="th-stage" :key="scene.no + '-stage'" :class="'enter-' + enterDir">
        <div class="th-kicker">{{ scene.kicker }}</div>
        <h2 class="th-title-main">{{ scene.title }}</h2>
        <p class="th-subtitle">{{ scene.subtitle }}</p>

        <div class="th-demo-frame">
          <div class="th-demo-label">
            <span class="th-live-dot"></span>
            {{ scene.demo === 'finished' ? '成品示例 · ' + workName : scene.demo === 'guide' ? '底稿提示 · ' + workName : scene.demo === 'fill' ? '逐格填色演示' : '完成临摹 · 评分' }}
          </div>
          <div class="th-demo-grid">
            <PixelGrid
              :cells="demoCells"
              :target="demoTarget"
              :show-guide="scene.demo === 'guide' || scene.demo === 'fill'"
              readonly
            />
          </div>
          <div v-if="scene.demo === 'score'" class="th-score-badge">✦ 墨阶吻合 · 笔刷契合 · 最高分自动保存</div>
        </div>

        <ul class="th-points">
          <li v-for="(p, i) in scene.points" :key="i"><span>{{ i + 1 }}</span>{{ p }}</li>
        </ul>
      </div>
    </main>

    <!-- 底部：进度与分镜导航 -->
    <footer class="th-bottom">
      <div class="th-progress">
        <button v-for="(s, i) in scenes" :key="s.no" type="button" class="th-prog-seg" :class="{ done: i < sceneIndex, active: i === sceneIndex }" @click="onSegmentClick(i)" :title="s.title">
          <span>{{ s.no }}</span>
          <i></i>
        </button>
      </div>
      <div class="th-controls">
        <button type="button" class="th-nav" :disabled="sceneIndex === 0" @click="prevScene">← 上一幕</button>
        <button type="button" class="th-play" @click="togglePlay">{{ playing ? '❚❚ 暂停讲解' : '▶ 继续讲解' }}</button>
        <button v-if="sceneIndex < scenes.length - 1" type="button" class="th-next" @click="nextScene">下一幕 →</button>
        <button v-else type="button" class="th-next" @click="finish">看完了，去找画 →</button>
      </div>
    </footer>

    <!-- 全屏转场特效：墨幕横扫 + 鎏金光带 + 墨晕扩散 + 印章闪现，与风铃音效同步 -->
    <div v-if="transitioning" class="th-transition" :class="'dir-' + transDir" aria-hidden="true">
      <div class="th-curtain"></div>
      <div class="th-ink-bloom"></div>
      <div class="th-sweep"></div>
      <div class="th-seal-flash">拼</div>
    </div>
  </section>
</template>

<style scoped>
.theater {
  position: fixed; inset: 0; z-index: 200;
  display: flex; flex-direction: column;
  min-height: 100vh; min-height: 100dvh;
  color: #f7efe0;
  background: radial-gradient(ellipse at 20% 15%, #2d2a35 0%, #191a22 46%, #0f1118 100%);
  overflow: hidden;
  font-family: var(--font-sans, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif);
}
.th-bg { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
.th-glow { position: absolute; border-radius: 50%; filter: blur(70px); opacity: .5; animation: thFloat 14s ease-in-out infinite; }
.th-glow.g1 { width: 560px; height: 560px; left: -120px; top: -160px; background: radial-gradient(circle, rgba(214,165,92,.38), transparent 70%); }
.th-glow.g2 { width: 620px; height: 620px; right: -160px; bottom: -200px; background: radial-gradient(circle, rgba(164,86,66,.34), transparent 70%); animation-delay: -5s; }
.th-glow.g3 { width: 420px; height: 420px; right: 18%; top: 4%; background: radial-gradient(circle, rgba(96,132,138,.26), transparent 70%); animation-delay: -9s; }
.th-mountains { position: absolute; left: 0; right: 0; bottom: 0; height: 34vh; }
.th-mountains svg { width: 100%; height: 100%; }
.th-sparkle {
  position: absolute; left: var(--x); top: var(--y); width: 3px; height: 3px; border-radius: 50%;
  background: #f3d79b; box-shadow: 0 0 10px #f3d79b; opacity: .2;
  animation: thTwinkle var(--d) ease-in-out infinite; animation-delay: calc(var(--i) * -.4s);
}
@keyframes thFloat { 0%,100% { transform: translate(0,0); } 50% { transform: translate(28px,-22px); } }
@keyframes thTwinkle { 0%,100% { opacity: .12; transform: scale(.7); } 50% { opacity: .85; transform: scale(1.6); } }

/* 顶栏 */
.th-top {
  position: relative; z-index: 2; display: flex; align-items: center; justify-content: space-between;
  gap: 16px; padding: 18px 40px; border-bottom: 1px solid rgba(243,215,155,.14);
  background: rgba(15,17,24,.35); backdrop-filter: blur(8px);
}
.th-brand { display: flex; align-items: center; gap: 14px; }
.th-seal {
  width: 40px; height: 40px; display: grid; place-items: center; flex: none;
  font-family: var(--font-serif, serif); font-size: 21px; color: #fff;
  background: linear-gradient(145deg, #c0533c, #8c3728); border-radius: 8px;
  box-shadow: 0 4px 16px rgba(192,83,60,.4);
}
.th-brand b { display: block; font-family: var(--font-serif, serif); font-size: 18px; letter-spacing: 1px; color: #f6e7c8; }
.th-brand small { display: block; font-size: 12px; color: rgba(247,239,224,.58); margin-top: 2px; }
.th-top-right { display: flex; align-items: center; gap: 12px; }
.th-chapter-count { font-family: var(--font-serif, serif); font-size: 16px; color: #f3d79b; letter-spacing: 2px; margin-right: 6px; }
.th-chapter-count i { font-style: normal; opacity: .4; margin: 0 3px; }
.th-icon-btn {
  padding: 7px 14px; font-size: 13px; color: #f3e4c8; cursor: pointer;
  background: rgba(255,255,255,.07); border: 1px solid rgba(243,215,155,.28); border-radius: 999px;
}
.th-icon-btn:hover { background: rgba(243,215,155,.18); }
.th-home-btn {
  color: #231a12; font-weight: 600;
  background: linear-gradient(120deg, #f3d79b, #d6a55c);
  border-color: #f3d79b; box-shadow: 0 4px 16px rgba(214,165,92,.28);
}
.th-home-btn:hover { background: linear-gradient(120deg, #fbe4b3, #e2b56e); }

/* 主体 */
.th-main {
  position: relative; z-index: 1; flex: 1; min-height: 0;
  display: grid; grid-template-columns: minmax(330px, 44%) minmax(0, 56%);
  gap: 40px; align-items: center; padding: 22px 48px 14px;
}

/* 左侧：真人讲师 */
.th-lecturer { display: flex; flex-direction: column; align-items: center; gap: 20px; }
.th-portrait-wrap { position: relative; width: min(300px, 28vw); display: flex; flex-direction: column; align-items: center; }
.th-halo {
  position: absolute; top: -10%; left: 4%; width: 92%; aspect-ratio: 1; border-radius: 50%;
  background: radial-gradient(circle, rgba(243,215,155,.34), rgba(214,165,92,.06) 60%, transparent 72%);
  filter: blur(8px); animation: thHalo 4s ease-in-out infinite;
}
.th-ring { position: absolute; top: 2%; border: 1px solid rgba(243,215,155,.22); border-radius: 50%; pointer-events: none; }
.th-ring.r1 { width: 104%; aspect-ratio: 1; animation: thSpin 26s linear infinite; border-style: dashed; }
.th-ring.r2 { width: 118%; aspect-ratio: 1; top: -4%; opacity: .45; animation: thSpin 40s linear infinite reverse; }
@keyframes thHalo { 0%,100% { transform: scale(1); opacity: .8; } 50% { transform: scale(1.08); opacity: 1; } }
@keyframes thSpin { to { transform: rotate(360deg); } }
.th-portrait-frame {
  position: relative; width: 100%; aspect-ratio: 1 / 1.12; overflow: hidden;
  border-radius: 46% 46% 24px 24px;
  border: 3px solid rgba(243,215,155,.72);
  box-shadow: 0 22px 55px rgba(0,0,0,.55), 0 0 40px rgba(243,215,155,.2), inset 0 0 30px rgba(0,0,0,.2);
  transition: transform .4s ease;
}
.th-portrait-wrap.talking .th-portrait-frame { transform: translateY(-4px) scale(1.02); }
.th-portrait-frame img { width: 100%; height: 100%; object-fit: cover; object-position: center 18%; display: block; }
.th-portrait-frame::after {
  content: ''; position: absolute; inset: 0;
  background: linear-gradient(180deg, transparent 55%, rgba(18,16,20,.72) 100%);
}
.th-nameplate {
  position: absolute; z-index: 2; bottom: 5%; left: 50%; transform: translateX(-50%);
  display: flex; align-items: baseline; gap: 8px; white-space: nowrap;
  padding: 6px 16px; border-radius: 999px;
  background: rgba(20,18,22,.78); border: 1px solid rgba(243,215,155,.5);
}
.th-nameplate b { font-family: var(--font-serif, serif); font-size: 18px; color: #f6e7c8; }
.th-nameplate span { font-size: 11px; color: #f3d79b; letter-spacing: 1px; }
.th-title { margin-top: 10px; font-size: 12px; letter-spacing: 1px; color: rgba(247,239,224,.7); text-align: center; }
.th-wave { display: flex; align-items: center; gap: 4px; height: 22px; margin-top: 8px; opacity: .35; }
.th-wave.active { opacity: 1; }
.th-wave span { width: 3px; height: 6px; border-radius: 3px; background: #f3d79b; }
.th-wave.active span { animation: thWave .65s ease-in-out infinite alternate; animation-delay: calc(var(--i) * .08s); }
@keyframes thWave { from { height: 5px; } to { height: 20px; } }

.th-speech-card {
  width: 100%; max-width: 440px; padding: 16px 20px;
  background: rgba(255,251,242,.09); border: 1px solid rgba(243,215,155,.26);
  border-radius: 16px; backdrop-filter: blur(10px);
  animation: thEnterNext .55s cubic-bezier(.2,.9,.3,1) both;
}
.th-speech-tag { font-size: 11px; letter-spacing: 2px; color: #f3d79b; font-weight: 700; margin-bottom: 8px; }
.th-speech-text { margin: 0; font-size: 15px; line-height: 1.9; color: #fbf5e8; letter-spacing: .3px; }
.th-replay {
  margin-top: 10px; padding: 4px 0; font-size: 12px; color: #f3d79b;
  background: none; border: none; cursor: pointer;
}
.th-replay:hover { text-decoration: underline; }
@keyframes thEnterNext { from { opacity: 0; transform: translateX(38px) scale(.98); } to { opacity: 1; transform: translateX(0) scale(1); } }
@keyframes thEnterPrev { from { opacity: 0; transform: translateX(-38px) scale(.98); } to { opacity: 1; transform: translateX(0) scale(1); } }
.enter-prev { animation-name: thEnterPrev; }

/* 右侧：大演示舞台 */
.th-stage { animation: thEnterNext .55s cubic-bezier(.2,.9,.3,1) both; }
.th-kicker { font-size: 13px; letter-spacing: 3px; color: #f3d79b; font-weight: 600; }
.th-title-main {
  font-family: var(--font-serif, serif); font-size: clamp(28px, 3vw, 42px);
  line-height: 1.3; margin: 10px 0 6px; color: #fff8ea;
  text-shadow: 0 4px 24px rgba(0,0,0,.4);
}
.th-subtitle { font-size: 14px; color: rgba(247,239,224,.68); margin: 0 0 18px; }
.th-demo-frame {
  position: relative; display: flex; flex-direction: column; align-items: center;
  padding: 16px 20px 18px; border-radius: 18px;
  background: linear-gradient(160deg, rgba(255,250,238,.1), rgba(255,250,238,.03));
  border: 1px solid rgba(243,215,155,.28);
  box-shadow: 0 18px 50px rgba(0,0,0,.35);
}
.th-demo-label { align-self: flex-start; display: flex; align-items: center; gap: 8px; font-size: 12px; color: #f3d79b; letter-spacing: 1px; margin-bottom: 12px; }
.th-live-dot { width: 8px; height: 8px; border-radius: 50%; background: #e06d52; box-shadow: 0 0 10px #e06d52; animation: thTwinkle 1.6s ease-in-out infinite; }
.th-demo-grid { width: min(330px, 60%); background: #f4ead8; border-radius: 12px; padding: 10px; box-shadow: 0 10px 30px rgba(0,0,0,.3); }
.th-score-badge { margin-top: 12px; font-size: 12px; color: #f3d79b; letter-spacing: 1px; }
.th-points { list-style: none; margin: 16px 0 0; padding: 0; display: flex; flex-wrap: wrap; gap: 10px 18px; }
.th-points li { display: flex; align-items: center; gap: 8px; font-size: 13px; color: rgba(247,239,224,.86); }
.th-points li span {
  width: 22px; height: 22px; display: grid; place-items: center; flex: none;
  border-radius: 50%; background: rgba(243,215,155,.18); border: 1px solid rgba(243,215,155,.45);
  color: #f3d79b; font-size: 11px; font-weight: 700;
}

/* 底部导航 */
.th-bottom {
  position: relative; z-index: 2; padding: 14px 48px 20px;
  border-top: 1px solid rgba(243,215,155,.14); background: rgba(15,17,24,.45); backdrop-filter: blur(8px);
}
.th-progress { display: flex; gap: 10px; margin-bottom: 14px; }
.th-prog-seg {
  flex: 1; display: flex; align-items: center; gap: 8px; padding: 6px 0;
  background: none; border: none; cursor: pointer; color: rgba(247,239,224,.45);
  font-size: 12px; letter-spacing: 1px; text-align: left;
}
.th-prog-seg i { flex: 1; height: 4px; border-radius: 999px; background: rgba(243,215,155,.18); transition: background .3s; }
.th-prog-seg.active { color: #f6e7c8; font-weight: 700; }
.th-prog-seg.active i, .th-prog-seg.done i { background: linear-gradient(90deg, #d6a55c, #f3d79b); }
.th-controls { display: flex; align-items: center; justify-content: center; gap: 14px; }
.th-nav, .th-play, .th-next {
  padding: 11px 26px; font-size: 14px; font-weight: 600; border-radius: 999px; cursor: pointer;
  transition: transform .2s ease, filter .2s ease;
}
.th-nav:hover:not(:disabled), .th-play:hover, .th-next:hover { transform: translateY(-2px); filter: brightness(1.08); }
.th-nav { color: #f3e4c8; background: rgba(255,255,255,.07); border: 1px solid rgba(243,215,155,.3); }
.th-nav:disabled { opacity: .35; cursor: not-allowed; }
.th-play { color: #f3d79b; background: transparent; border: 1px solid rgba(243,215,155,.5); }
.th-next {
  color: #231a12; border: none;
  background: linear-gradient(120deg, #f3d79b, #d6a55c);
  box-shadow: 0 8px 24px rgba(214,165,92,.35);
}

/* ===== 全屏转场特效：墨幕横扫 + 墨晕扩散 + 鎏金光带 + 印章闪现 ===== */
.th-transition {
  position: absolute; inset: 0; z-index: 30; pointer-events: none; overflow: hidden;
}
.th-curtain {
  position: absolute; inset: -10% -20%;
  background: linear-gradient(105deg,
    rgba(11,12,18,0) 0%, rgba(23,22,30,.96) 22%, rgba(52,40,32,.98) 50%,
    rgba(20,20,28,.96) 78%, rgba(11,12,18,0) 100%);
  animation: thCurtainNext .76s cubic-bezier(.55,.05,.25,1) both;
}
.dir-prev .th-curtain { animation-name: thCurtainPrev; }
@keyframes thCurtainNext {
  0% { transform: translateX(-125%) skewX(-14deg); }
  30%, 46% { transform: translateX(0) skewX(0deg); }
  100% { transform: translateX(125%) skewX(-14deg); }
}
@keyframes thCurtainPrev {
  0% { transform: translateX(125%) skewX(14deg); }
  30%, 46% { transform: translateX(0) skewX(0deg); }
  100% { transform: translateX(-125%) skewX(14deg); }
}
.th-ink-bloom {
  position: absolute; left: 50%; top: 50%; width: 130vmax; height: 130vmax;
  margin: -65vmax 0 0 -65vmax; border-radius: 50%;
  background: radial-gradient(circle, rgba(243,215,155,.24) 0%, rgba(192,83,60,.16) 28%, rgba(15,16,24,.7) 56%, transparent 70%);
  animation: thBloom .76s ease-out both;
}
@keyframes thBloom {
  0% { transform: scale(.15); opacity: 0; }
  32% { opacity: 1; }
  100% { transform: scale(1.15); opacity: 0; }
}
.th-sweep {
  position: absolute; top: -20%; bottom: -20%; width: 26%; left: -30%;
  background: linear-gradient(90deg, transparent, rgba(255,231,175,.45), rgba(243,215,155,.14), transparent);
  filter: blur(6px);
  animation: thSweepNext .76s ease-in-out both;
}
.dir-prev .th-sweep { animation-name: thSweepPrev; }
@keyframes thSweepNext {
  0% { left: -30%; opacity: 0; }
  20% { opacity: 1; }
  80% { left: 110%; opacity: .8; }
  100% { left: 120%; opacity: 0; }
}
@keyframes thSweepPrev {
  0% { left: 110%; opacity: 0; }
  20% { opacity: 1; }
  80% { left: -30%; opacity: .8; }
  100% { left: -40%; opacity: 0; }
}
.th-seal-flash {
  position: absolute; left: 50%; top: 50%;
  width: 88px; height: 88px; display: grid; place-items: center;
  font-family: var(--font-serif, serif); font-size: 44px; color: #fff3d6;
  background: linear-gradient(145deg, rgba(192,83,60,.94), rgba(128,45,32,.94));
  border: 2px solid rgba(243,215,155,.82); border-radius: 14px;
  box-shadow: 0 0 60px rgba(243,215,155,.55), 0 16px 40px rgba(0,0,0,.5);
  animation: thSealFlash .76s ease-out both;
}
@keyframes thSealFlash {
  0% { opacity: 0; transform: translate(-50%,-50%) scale(.45) rotate(-12deg); }
  28% { opacity: 1; transform: translate(-50%,-50%) scale(1.06) rotate(0deg); }
  55% { opacity: 1; transform: translate(-50%,-50%) scale(1) rotate(0deg); }
  100% { opacity: 0; transform: translate(-50%,-50%) scale(1.25) rotate(6deg); }
}

@media (max-width: 980px) {
  .th-top { padding: 14px 20px; }
  .th-main { grid-template-columns: 1fr; gap: 16px; padding: 16px 20px; overflow-y: auto; }
  .th-portrait-wrap { width: min(200px, 42vw); }
  .th-speech-card { max-width: 100%; }
  .th-title-main { font-size: 26px; }
  .th-bottom { padding: 12px 20px 18px; }
  .th-controls { flex-wrap: wrap; }
}
@media (prefers-reduced-motion: reduce) {
  .th-glow, .th-sparkle, .th-ring, .th-halo, .th-wave span, .th-live-dot { animation: none !important; }
  .th-transition { display: none; }
}
</style>

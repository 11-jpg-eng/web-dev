<script setup>
import { ref, watch, computed, onMounted, onUnmounted } from 'vue'
import LoadingMask from './LoadingMask.vue'
import EmptyTip from './EmptyTip.vue'
import FavoriteButton from './FavoriteButton.vue'
import { getPainting } from '@/api/business'
import { withCache } from '@/utils/cache'
import { useRequestState } from '@/composables/useRequestState'

const props = defineProps({
  visible: { type: Boolean, default: false },
  pid: { type: [String, Number], default: '' }
})
const emit = defineEmits(['close'])

const expanded = ref(false)
const animate = ref(true)
const loaded = ref(false)
const reduceMotion = ref(false)
const px = ref(0)
const py = ref(0)

const { data, showLoading, empty, error, run } = useRequestState(() =>
  withCache(`painting:${props.pid}`, () => getPainting(props.pid))
)

const sections = computed(() => {
  if (!data.value) return []
  const p = data.value
  return [
    { key: 'composition', label: '构图', text: p.composition },
    { key: 'inscription', label: '题跋', text: p.inscription },
    { key: 'art_comment', label: '评析', text: p.art_comment },
    { key: 'collect_info', label: '收藏', text: p.collect_info },
    { key: 'reference', label: '来源', text: p.reference }
  ].filter((s) => s.text)
})

const canFold = computed(() => {
  const text = data.value?.art_comment
  return typeof text === 'string' && text.length > 200
})

const authorLine = computed(() => {
  const p = data.value
  if (!p) return ''
  return [p.author, p.dynasty].filter(Boolean).join(' · ')
})

function onKeydown(e) {
  if (e.key === 'Escape') emit('close')
}

function onOverlayClick(e) {
  if (e.target === e.currentTarget) emit('close')
}

function lockBody(locked) {
  document.body.style.overflow = locked ? 'hidden' : ''
}

function onFrameMove(e) {
  if (!animate.value || reduceMotion.value) return
  const r = e.currentTarget.getBoundingClientRect()
  px.value = ((e.clientX - r.left) / r.width - 0.5) * -12
  py.value = ((e.clientY - r.top) / r.height - 0.5) * -12
}

function onFrameLeave() {
  px.value = 0
  py.value = 0
}

onMounted(() => {
  reduceMotion.value = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false
})

watch(
  () => [props.visible, props.pid],
  ([visible, pid]) => {
    expanded.value = false
    loaded.value = false
    px.value = 0
    py.value = 0
    if (visible && pid) {
      run()
      window.addEventListener('keydown', onKeydown)
      lockBody(true)
    } else {
      window.removeEventListener('keydown', onKeydown)
      lockBody(false)
    }
  },
  { immediate: true }
)

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  lockBody(false)
})
</script>

<template>
  <teleport to="body">
    <transition name="fade-slide">
      <div v-if="visible" class="overlay" @click="onOverlayClick">
        <div class="dialog" role="dialog" aria-modal="true" aria-label="作品详情">
          <button type="button" class="close" aria-label="关闭" @click="emit('close')">×</button>

          <div class="body-wrap">
            <LoadingMask :visible="showLoading" />

            <EmptyTip
              v-if="error"
              type="error"
              :message="error"
              retryable
              @retry="run"
            />
            <EmptyTip v-else-if="empty" message="暂无该作品信息" />
            <div v-else-if="data" class="content">
              <div
                class="frame"
                :class="{ 'is-moving': animate && !reduceMotion && loaded }"
                :style="{ '--px': px + 'px', '--py': py + 'px' }"
                @mousemove="onFrameMove"
                @mouseleave="onFrameLeave"
              >
                <button
                  type="button"
                  class="motion-toggle"
                  :aria-pressed="animate"
                  @click="animate = !animate"
                >{{ animate ? '❚❚ 静态观赏' : '▶ 动态观赏' }}</button>
                <div :key="data.pid" class="canvas" :class="{ unroll: loaded }">
                  <div class="parallax">
                    <img
                      v-if="data.img_url"
                      :src="data.img_url"
                      :alt="data.name"
                      class="hero"
                      @load="loaded = true"
                      @error="loaded = true"
                    />
                    <span v-else class="no-image">图片暂缺</span>
                    <div class="mist mist-a"></div>
                    <div class="mist mist-b"></div>
                  </div>
                </div>
              </div>

              <div class="info">
                <div class="title-row">
                  <h2 class="title">{{ data.name || '未命名作品' }}</h2>
                  <FavoriteButton type="painting" :item="data" show-label />
                </div>
                <p class="subtitle">
                  <span>{{ data.theme || '题材未标注' }}</span>
                  <span v-if="authorLine">　{{ authorLine }}</span>
                </p>

                <section v-for="s in sections" :key="s.key" class="section">
                  <h3>{{ s.label }}</h3>
                  <p v-if="s.key !== 'art_comment' || !canFold || expanded" class="text">{{ s.text }}</p>
                  <template v-else>
                    <p class="text">{{ String(s.text).slice(0, 200) }}…</p>
                    <button type="button" class="fold" @click="expanded = true">展开全文</button>
                  </template>
                </section>
              </div>
            </div>
          </div>
        </div>
      </div>
    </transition>
  </teleport>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  z-index: 100;
  background: rgba(31, 35, 40, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.dialog {
  position: relative;
  width: min(960px, 100%);
  max-height: 88vh;
  background: var(--color-card);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-modal);
  overflow: hidden;
}

.close {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 10;
  width: 36px;
  height: 36px;
  border: none;
  border-radius: 50%;
  background: rgba(31, 35, 40, 0.6);
  color: #fff;
  font-size: 24px;
  line-height: 1;
}

.close:hover {
  background: var(--color-accent);
}

.body-wrap {
  position: relative;
  max-height: 88vh;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

.content {
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
  gap: 28px;
  padding: 28px;
}

.frame {
  position: sticky;
  top: 28px;
  align-self: start;
  border: 10px solid #f0e9dc;
  box-shadow: var(--shadow-card);
  background: #eee9df;
  min-height: 320px;
  overflow: hidden;
}

.canvas {
  position: relative;
  overflow: hidden;
}

.canvas.unroll {
  animation: unroll 0.9s cubic-bezier(0.22, 0.61, 0.36, 1) both;
}

@keyframes unroll {
  from { clip-path: inset(0 50% 0 50%); opacity: 0.35; }
  to { clip-path: inset(0 0 0 0); opacity: 1; }
}

.parallax {
  position: relative;
  transform: translate3d(var(--px, 0px), var(--py, 0px), 0);
  transition: transform 0.5s ease-out;
}

.hero {
  width: 100%;
  height: auto;
  max-height: 70vh;
  object-fit: contain;
  display: block;
}

.frame.is-moving .hero {
  animation: breathe 18s ease-in-out infinite;
  transform-origin: center center;
  will-change: transform;
}

@keyframes breathe {
  0%, 100% { transform: scale(1.015) translate(0, 0); }
  50% { transform: scale(1.065) translate(-1.2%, -0.8%); }
}

.mist {
  position: absolute;
  inset: -20%;
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.8s ease;
}

.frame.is-moving .mist { opacity: 1; }

.mist-a {
  background:
    radial-gradient(ellipse 55% 35% at 30% 40%, rgba(255, 250, 238, 0.55), transparent 70%),
    radial-gradient(ellipse 45% 30% at 75% 65%, rgba(255, 250, 238, 0.4), transparent 70%);
  mix-blend-mode: screen;
  animation: driftA 24s ease-in-out infinite alternate;
}

.mist-b {
  background: radial-gradient(ellipse 40% 30% at 60% 25%, rgba(80, 70, 55, 0.12), transparent 72%);
  mix-blend-mode: multiply;
  animation: driftB 30s ease-in-out infinite alternate;
}

@keyframes driftA {
  0% { transform: translate3d(-6%, -2%, 0) scale(1); }
  100% { transform: translate3d(7%, 4%, 0) scale(1.08); }
}

@keyframes driftB {
  0% { transform: translate3d(5%, 3%, 0); }
  100% { transform: translate3d(-6%, -4%, 0); }
}

.motion-toggle {
  position: absolute;
  top: 18px;
  right: 18px;
  z-index: 3;
  border: 1px solid rgba(140, 75, 62, 0.35);
  background: rgba(250, 246, 238, 0.9);
  color: var(--color-accent);
  font-family: var(--font-serif);
  font-size: 12px;
  padding: 5px 11px;
  border-radius: 999px;
  cursor: pointer;
  backdrop-filter: blur(4px);
  transition: background 0.18s ease, color 0.18s ease;
}

.motion-toggle:hover {
  background: var(--color-accent);
  color: #fff;
}

@media (prefers-reduced-motion: reduce) {
  .canvas.unroll,
  .frame.is-moving .hero,
  .mist-a,
  .mist-b { animation: none; }
  .parallax { transition: none; }
}

.no-image {
  display: block;
  padding: 48px 0;
  text-align: center;
  color: var(--color-muted);
}

.title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 4px;
}

.title {
  font-family: var(--font-serif);
  font-size: 26px;
  margin: 0;
}

.subtitle {
  color: var(--color-muted);
  font-size: 14px;
  margin: 0 0 24px;
}

.section {
  margin-bottom: 18px;
}

.section h3 {
  font-family: var(--font-serif);
  font-size: 15px;
  color: var(--color-accent);
  margin: 0 0 6px;
  padding-left: 10px;
  border-left: 2px solid var(--color-accent);
}

.text {
  margin: 0;
  font-size: 14px;
  line-height: 1.9;
  color: var(--color-ink-light);
  white-space: pre-line;
}

.fold {
  margin-top: 6px;
  padding: 0;
  border: none;
  background: none;
  color: var(--color-accent);
  font-size: 13px;
}

/* 手机端弹窗近全屏，内容纵向滚动 */
@media (max-width: 640px) {
  .overlay {
    padding: 0;
  }

  .dialog {
    width: 100vw;
    height: 100vh;
    max-height: 100vh;
    border-radius: 0;
  }

  .body-wrap {
    max-height: 100vh;
    padding-bottom: env(safe-area-inset-bottom);
  }

  .content {
    grid-template-columns: 1fr;
    gap: 18px;
    padding: 20px 16px 32px;
  }

  .frame {
    position: static;
    border-width: 6px;
    min-height: 0;
  }

  .hero {
    height: auto;
    max-height: none;
  }

  .title {
    font-size: 22px;
  }
}
</style>

<script setup>
import { ref, watch, computed, onUnmounted } from 'vue'
import LoadingMask from './LoadingMask.vue'
import EmptyTip from './EmptyTip.vue'
import { getPainting } from '@/api/business'
import { withCache } from '@/utils/cache'
import { useRequestState } from '@/composables/useRequestState'

const props = defineProps({
  visible: { type: Boolean, default: false },
  pid: { type: [String, Number], default: '' }
})
const emit = defineEmits(['close'])

const expanded = ref(false)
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

watch(
  () => [props.visible, props.pid],
  ([visible, pid]) => {
    expanded.value = false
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
              <div class="frame">
                <img v-lazy="data.img_url" :alt="data.name" class="hero" />
                <span v-if="data.img_url === undefined" class="no-image">图片暂缺</span>
              </div>

              <div class="info">
                <h2 class="title">{{ data.name || '未命名作品' }}</h2>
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
}

.hero {
  width: 100%;
  height: auto;
  max-height: 70vh;
  object-fit: contain;
}

.no-image {
  display: block;
  padding: 48px 0;
  text-align: center;
  color: var(--color-muted);
}

.title {
  font-family: var(--font-serif);
  font-size: 26px;
  margin: 0 0 4px;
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

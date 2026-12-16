<script setup>
import { computed, ref } from 'vue'

/**
 * 名作放大镜 · 闯关分步学画创新
 * ------------------------------------------------------------------
 * 在名作完成图上移动鼠标出现放大镜，细看笔墨肌理；
 * 点击图进入放大模态，可滑动缩放、拖动查看局部。
 * 纯展示组件，只读引用传入的图片地址。
 */
const props = defineProps({
  src: { type: String, default: '' },
  caption: { type: String, default: '名作' },
  zoom: { type: Boolean, default: true }
})

const lensOn = ref(false)
const lens = ref({ x: 50, y: 50 }) // 百分比位置
const modal = ref(false)
const scale = ref(2)

const lensStyle = computed(() => ({
  left: lens.value.x + '%',
  top: lens.value.y + '%',
  backgroundImage: `url("${props.src}")`,
  backgroundPosition: `${lens.value.x}% ${lens.value.y}%`,
  backgroundSize: '300% 300%'
}))

function move(e) {
  const rect = e.currentTarget.getBoundingClientRect()
  lens.value = {
    x: Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100)),
    y: Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100))
  }
}
</script>

<template>
  <div v-if="src" class="art-zoom">
    <div
      class="az-stage"
      @mousemove="zoom && move($event)"
      @mouseenter="zoom && (lensOn = true)"
      @mouseleave="lensOn = false"
      @click="modal = true"
    >
      <img :src="src" :alt="caption" loading="lazy" />
      <span v-if="zoom" class="az-hint">移鼠标看局部 · 点击放大</span>
      <span v-if="zoom && lensOn" class="az-lens" :style="lensStyle"></span>
    </div>
    <span class="az-cap">{{ caption }}</span>

    <teleport to="body">
      <div v-if="modal" class="az-modal" @click.self="modal = false">
        <div class="az-panel">
          <div class="az-modal-head">
            <b>{{ caption }} · 局部细看</b>
            <div class="az-ctrl">
              <button type="button" @click="scale = Math.max(1, scale - 0.5)">−</button>
              <span>{{ scale.toFixed(1) }}×</span>
              <button type="button" @click="scale = Math.min(5, scale + 0.5)">+</button>
              <button type="button" class="az-close" @click="modal = false">✕</button>
            </div>
          </div>
          <div class="az-viewport">
            <img :src="src" :alt="caption" :style="{ transform: `scale(${scale})` }" />
          </div>
          <p class="az-note">滚轮/按钮缩放，细察墨色浓淡与笔触走向</p>
        </div>
      </div>
    </teleport>
  </div>
</template>

<style scoped>
.art-zoom { display: block; }
.az-stage { position: relative; width: 100%; aspect-ratio: 4/3; border-radius: var(--radius-sm); border: 1px solid var(--color-line); overflow: hidden; cursor: zoom-in; background: #faf6ee; }
.az-stage img { width: 100%; height: 100%; object-fit: cover; display: block; }
.az-hint { position: absolute; left: 50%; bottom: 8px; transform: translateX(-50%); font-size: 10px; color: #fff; background: rgba(20,22,26,.55); padding: 3px 10px; border-radius: 999px; white-space: nowrap; pointer-events: none; }
.az-lens { position: absolute; width: 96px; height: 96px; border-radius: 50%; border: 3px solid #fff; box-shadow: 0 2px 12px rgba(0,0,0,.35); transform: translate(-50%, -50%); background-repeat: no-repeat; pointer-events: none; z-index: 2; }
.az-cap { display: block; font-size: 11px; color: var(--color-muted); margin-top: 4px; text-align: center; }

.az-modal { position: fixed; inset: 0; background: rgba(20,22,26,.72); z-index: 1100; display: flex; align-items: center; justify-content: center; padding: 24px; }
.az-panel { width: min(920px, 100%); background: var(--color-card); border-radius: var(--radius-lg); overflow: hidden; box-shadow: var(--shadow-modal); }
.az-modal-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 18px; border-bottom: 1px solid var(--color-line); }
.az-modal-head b { font-family: var(--font-serif); color: var(--color-ink); }
.az-ctrl { display: flex; align-items: center; gap: 8px; }
.az-ctrl button { border: 1px solid var(--color-line); background: var(--color-card); color: var(--color-ink); border-radius: var(--radius-sm); width: 28px; height: 28px; cursor: pointer; font-size: 14px; }
.az-ctrl span { font-size: 12px; color: var(--color-ink-light); min-width: 36px; text-align: center; }
.az-ctrl .az-close { margin-left: 8px; }
.az-viewport { height: min(66vh, 620px); overflow: auto; background: #2a2c30; display: flex; align-items: flex-start; justify-content: center; }
.az-viewport img { max-width: 100%; transform-origin: top center; transition: transform .2s; }
.az-note { text-align: center; font-size: 11px; color: var(--color-muted); margin: 10px 0 14px; }
</style>

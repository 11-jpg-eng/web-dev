<script setup>
import { computed, onUnmounted, ref } from 'vue'
import { useFavorites } from '@/composables/useFavorites'

const props = defineProps({
  type: { type: String, default: 'painting' }, // 'painter' | 'painting'
  item: { type: Object, default: null },
  compact: { type: Boolean, default: false },
  showLabel: { type: Boolean, default: false }
})

const { isPainterFav, isPaintingFav, togglePainter, togglePainting } = useFavorites()
const active = computed(() => {
  if (!props.item) return false
  return props.type === 'painter' ? isPainterFav(props.item.hid) : isPaintingFav(props.item.pid)
})
const pop = ref(false)
const tip = ref('')
let timer = null

function onClick(e) {
  e.stopPropagation()
  e.preventDefault()
  if (!props.item) return
  const added = props.type === 'painter' ? togglePainter(props.item) : togglePainting(props.item)
  pop.value = false
  requestAnimationFrame(() => { pop.value = true })
  tip.value = added ? '已收藏' : '已取消'
  clearTimeout(timer)
  timer = setTimeout(() => { tip.value = ''; pop.value = false }, 1300)
}

onUnmounted(() => clearTimeout(timer))
</script>

<template>
  <button
    type="button"
    class="fav-btn"
    :class="{ active, compact, pop }"
    :aria-pressed="active"
    :title="active ? '取消收藏' : '收藏'"
    @click="onClick"
    @keydown.enter.stop
    @keydown.space.stop
  >
    <span class="heart">{{ active ? '♥' : '♡' }}</span>
    <span v-if="showLabel" class="fav-label">{{ active ? '已收藏' : '收藏' }}</span>
    <span v-if="tip" class="fav-tip">{{ tip }}</span>
  </button>
</template>

<style scoped>
.fav-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1px solid rgba(140, 75, 62, 0.32);
  border-radius: 999px;
  background: rgba(250, 246, 238, 0.92);
  color: var(--color-accent);
  padding: 4px 10px;
  font-size: 13px;
  line-height: 1.2;
  cursor: pointer;
  transition: background 0.18s ease, color 0.18s ease, transform 0.18s ease;
}

.fav-btn:hover {
  background: var(--color-accent);
  color: #fff;
}

.fav-btn.active {
  background: #b44b3b;
  border-color: #b44b3b;
  color: #fff;
}

.fav-btn.compact {
  padding: 3px 7px;
  font-size: 14px;
  box-shadow: 0 2px 8px rgba(31, 35, 40, 0.16);
}

.fav-btn.pop .heart {
  animation: heart-pop 0.42s cubic-bezier(0.2, 1.4, 0.4, 1);
}

@keyframes heart-pop {
  0% { transform: scale(1); }
  45% { transform: scale(1.45); }
  100% { transform: scale(1); }
}

.fav-label {
  font-family: var(--font-serif);
  font-size: 12px;
}

.fav-tip {
  position: absolute;
  left: 50%;
  bottom: calc(100% + 7px);
  transform: translateX(-50%);
  white-space: nowrap;
  background: rgba(31, 35, 40, 0.82);
  color: #fff;
  font-size: 11px;
  padding: 3px 8px;
  border-radius: 999px;
  pointer-events: none;
  z-index: 30;
}
</style>

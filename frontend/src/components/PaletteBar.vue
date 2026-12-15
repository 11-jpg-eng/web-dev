<script setup>
/**
 * PaletteBar —— 调色板：墨分五色 + 图式笔刷
 * 墨色决定格子底色，图式笔刷决定落在格子上的纹理符号（皴/点/染/留白）。
 */
import { INKS, BRUSHES } from '@/data/pixelWorks'

defineProps({
  ink: { type: String, required: true },
  brush: { type: String, required: true }
})
const emit = defineEmits(['update:ink', 'update:brush'])
</script>

<template>
  <div class="palette-bar">
    <div class="group">
      <h4>墨分五色</h4>
      <div class="inks">
        <button
          v-for="item in INKS"
          :key="item.key"
          type="button"
          class="ink"
          :class="{ active: ink === item.key }"
          :style="{ '--c': item.color }"
          :title="item.name + ' · ' + item.desc"
          :aria-label="item.name"
          @click="emit('update:ink', item.key)"
        >
          <span class="swatch"></span>
          <span class="label">{{ item.name }}</span>
        </button>
      </div>
    </div>

    <div class="group">
      <h4>图式笔刷</h4>
      <div class="brushes">
        <button
          v-for="item in BRUSHES"
          :key="item.key"
          type="button"
          class="brush"
          :class="{ active: brush === item.key }"
          :title="item.desc"
          @click="emit('update:brush', item.key)"
        >
          <span class="glyph" aria-hidden="true">{{ item.glyph }}</span>
          <span class="bname">{{ item.name }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.palette-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 22px;
  padding: 14px 18px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-card);
}
.group h4 {
  margin: 0 0 10px;
  font-family: var(--font-serif);
  font-size: 13px;
  font-weight: 600;
  color: var(--color-ink-light);
}
.inks, .brushes {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.ink {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 9px;
  border: 1px solid var(--color-line);
  border-radius: 999px;
  background: transparent;
  cursor: pointer;
  font-size: 12px;
  color: var(--color-ink-light);
}
.ink:hover { border-color: var(--color-accent); }
.ink.active {
  border-color: var(--color-accent);
  background: #f7eee9;
  color: var(--color-accent);
  font-weight: 600;
}
.swatch {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--c);
  border: 1px solid rgba(31, 35, 40, 0.18);
}
.brush {
  min-width: 52px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 5px 8px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  background: transparent;
  cursor: pointer;
  color: var(--color-ink-light);
}
.brush:hover { border-color: var(--color-accent); }
.brush.active {
  border-color: var(--color-accent);
  background: #f7eee9;
  color: var(--color-accent);
}
.glyph { font-size: 16px; line-height: 1.1; }
.bname { font-size: 12px; }
</style>

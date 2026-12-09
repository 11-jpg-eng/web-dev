<script setup>
defineProps({
  visible: { type: Boolean, default: false },
  text: { type: String, default: '正在加载…' }
})
</script>

<template>
  <transition name="fade-slide">
    <div v-if="visible" class="mask" role="status" aria-live="polite">
      <div class="spinner" aria-hidden="true"></div>
      <span class="text">{{ text }}</span>
    </div>
  </transition>
</template>

<style scoped>
.mask {
  position: absolute;
  inset: 0;
  min-height: 220px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  background: rgba(247, 244, 238, 0.85);
  border-radius: var(--radius-md);
  z-index: 5;
}

.spinner {
  width: 32px;
  height: 32px;
  border: 3px solid var(--color-line);
  border-top-color: var(--color-accent);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.text {
  color: var(--color-muted);
  font-size: 13px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>

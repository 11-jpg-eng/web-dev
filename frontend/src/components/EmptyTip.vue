<script setup>
defineProps({
  type: { type: String, default: 'empty' }, // empty | error
  message: { type: String, default: '' },
  retryable: { type: Boolean, default: false }
})
defineEmits(['retry'])
</script>

<template>
  <div class="empty" role="status">
    <div class="glyph" aria-hidden="true">{{ type === 'error' ? '!' : '○' }}</div>
    <p class="message">{{ message || (type === 'error' ? '加载失败，请稍后重试' : '暂无相关内容') }}</p>
    <button v-if="retryable" type="button" class="retry" @click="$emit('retry')">重新加载</button>
    <slot />
  </div>
</template>

<style scoped>
.empty {
  min-height: 240px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  text-align: center;
  color: var(--color-muted);
}

.glyph {
  width: 48px;
  height: 48px;
  border: 1px solid var(--color-line);
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 20px;
  color: var(--color-accent);
}

.message {
  margin: 0;
  font-size: 14px;
}

.retry {
  padding: 6px 18px;
  border: 1px solid var(--color-accent);
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-accent);
  font-size: 13px;
}

.retry:hover {
  background: var(--color-accent);
  color: #fff;
}
</style>

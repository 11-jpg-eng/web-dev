<script setup>
/**
 * 原「笔墨实验室」占位页已升级为「像素拼豆工坊」。
 * 保留此文件并重定向，避免旧书签 / 旧链接失效。
 */
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
onMounted(() => router.replace({ path: '/pixel-lab' }))
</script>

<template>
  <div class="redirecting">正在前往像素拼豆工坊…</div>
</template>

<style scoped>
.redirecting {
  max-width: var(--page-max);
  margin: 0 auto;
  padding: 60px 20px;
  text-align: center;
  color: var(--color-muted);
}
</style>

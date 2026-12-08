<script setup>
import EmptyTip from '@/components/EmptyTip.vue'
</script>

<template>
  <div class="page">
    <EmptyTip message="页面不存在">
      <router-link to="/painters" class="back">返回画家列表</router-link>
    </EmptyTip>
  </div>
</template>

<style scoped>
.back {
  color: var(--color-accent);
  font-size: 13px;
}
</style>

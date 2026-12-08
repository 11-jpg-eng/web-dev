<template>
  <div class="empty-tip">
    {{ text }}
  </div>
</template>

<script setup>
defineProps({
  text: String
})
</script>

<style scoped>
.empty-tip {
  padding: 40px 20px;
  text-align: center;
  color: #999;
}
</style>

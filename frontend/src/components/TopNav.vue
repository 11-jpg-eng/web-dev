<template>
  <nav class="top-nav">
    <span>{{ title }}</span>
  </nav>
</template>

<script setup>
defineProps({
  title: String
})
</script>

<style scoped>
.top-nav {
  height: 60px;
  line-height: 60px;
  padding: 0 20px;
  background: #fff;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}
</style>

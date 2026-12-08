<template>
  <div v-if="visible" class="mobile-menu">
    <span>{{ text }}</span>
  </div>
</template>

<script setup>
defineProps({
  visible: Boolean,
  text: String
})
</script>

<style scoped>
.mobile-menu {
  padding: 16px;
  background: #f8f8f8;
}
</style>

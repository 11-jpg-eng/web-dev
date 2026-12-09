<template>
  <div class="breadcrumb">
    <span v-for="(item, index) in items" :key="index">
      {{ item }}
      <span v-if="index < items.length - 1"> / </span>
    </span>
  </div>
</template>

<script setup>
defineProps({
  items: Array
})
</script>

<style scoped>
.breadcrumb {
  padding: 12px 16px;
  color: #666;
  font-size: 14px;
}
</style>

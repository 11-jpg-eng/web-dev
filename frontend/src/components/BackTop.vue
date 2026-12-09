<template>
  <div v-if="show" class="back-top">
    <span>回到顶部</span>
  </div>
</template>

<script setup>
defineProps({
  show: Boolean
})
</script>

<style scoped>
.back-top {
  position: fixed;
  right: 30px;
  bottom: 30px;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 2px 10px rgba(0,0,0,0.15);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
}
</style>

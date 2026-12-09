<template>
  <div class="art-frame">
    <img :src="src" :alt="alt" />
  </div>
</template>

<script setup>
defineProps({
  src: String,
  alt: String
})
</script>

<style scoped>
.art-frame {
  border: 8px solid #d6c8b8;
  padding: 10px;
  background: #fff;
}
.art-frame img {
  width: 100%;
  display: block;
}
</style>

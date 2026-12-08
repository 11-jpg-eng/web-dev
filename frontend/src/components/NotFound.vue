<template>
  <div class="not-found">
    <h2>{{ title }}</h2>
    <p>{{ text }}</p>
  </div>
</template>

<script setup>
defineProps({
  title: String,
  text: String
})
</script>

<style scoped>
.not-found {
  text-align: center;
  padding: 60px 20px;
}
.not-found h2 {
  font-size: 28px;
  margin-bottom: 12px;
}
.not-found p {
  color: #888;
}
</style>

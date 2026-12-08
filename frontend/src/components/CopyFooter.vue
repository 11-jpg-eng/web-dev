<script setup>
const year = new Date().getFullYear()
</script>

<template>
  <footer class="copy-footer">
    <p>© {{ year }} 中国文人画数字赏析平台　版权所有</p>
    <p class="disclaimer">本站内容仅供课堂学习参考，作品图片与文字资料版权归原权利人所有。</p>
  </footer>
</template>

<style scoped>
.copy-footer {
  border-top: 1px solid var(--color-line);
  background: var(--color-card);
  padding: 20px;
  text-align: center;
  color: var(--color-muted);
  font-size: 12px;
}

.copy-footer p {
  margin: 2px 0;
}

.disclaimer {
  color: var(--color-ink-light);
}
</style>

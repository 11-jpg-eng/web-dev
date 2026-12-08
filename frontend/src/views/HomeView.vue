<template>
  <div class="home">
    <h1 class="home-title">中国文人画数字赏析平台</h1>

    <div class="home-list">
      <div class="home-item" @click="goPainters">
        <h2>画家</h2>
        <p>浏览文人画家</p>
      </div>

      <div class="home-item" @click="goPaintings">
        <h2>画作</h2>
        <p>欣赏经典画作</p>
      </div>

      <div class="home-item" @click="goBrushLab">
        <h2>笔墨实验室</h2>
        <p>体验笔墨创作</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'

const router = useRouter()

const goPainters = () => {
  router.push('/painters')
}

const goPaintings = () => {
  router.push('/paintings')
}

const goBrushLab = () => {
  router.push('/brush-lab')
}
</script>

<style scoped>
.home {
  min-height: 100vh;
  padding: 40px 20px;
  background-color: #f5efe0;
  background-image:
    repeating-linear-gradient(
      0deg,
      rgba(120, 90, 50, 0.03) 0,
      rgba(120, 90, 50, 0.03) 1px,
      transparent 1px,
      transparent 28px
    );
}

.home-title {
  text-align: center;
  margin-bottom: 40px;
  color: #3a2f22;
}

.home-list {
  display: flex;
  justify-content: center;
  gap: 24px;
  flex-wrap: wrap;
}

.home-item {
  width: 240px;
  padding: 30px 20px;
  text-align: center;
  background: rgba(255, 255, 255, 0.7);
  border: 1px solid #d8cbb2;
  border-radius: 8px;
  cursor: pointer;
}

.home-item h2 {
  margin-bottom: 10px;
  color: #3a2f22;
}

.home-item p {
  color: #6b5d48;
}

/* 平板 */
@media (max-width: 768px) {
  .home-list {
    gap: 16px;
  }

  .home-item {
    width: 45%;
  }
}

/* 手机 */
@media (max-width: 480px) {
  .home-item {
    width: 100%;
  }
}
</style>

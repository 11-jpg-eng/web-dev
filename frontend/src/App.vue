<script setup>
import { useRoute } from 'vue-router'
import CopyFooter from '@/components/CopyFooter.vue'

const route = useRoute()
</script>

<template>
  <div class="app-shell" :class="{ 'is-home': route.path === '/' }">
    <header class="site-header">
      <router-link to="/" class="brand">中国文人画数字赏析平台</router-link>
      <nav class="nav">
        <router-link to="/">首页</router-link>
        <router-link to="/painters">画家</router-link>
        <router-link to="/paintings">作品</router-link>
        <router-link to="/brush">图式</router-link>
        <router-link to="/learn">学作画</router-link>
        <router-link to="/pixel-lab">拼豆工坊</router-link>
        <router-link to="/levels">闯关</router-link>
      </nav>
    </header>

    <main class="site-main">
      <router-view v-slot="{ Component }">
        <transition name="fade-slide" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>

    <CopyFooter />
  </div>
</template>

<style scoped>
.app-shell {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.site-header {
  height: var(--header-height);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  background: var(--color-card);
  border-bottom: 1px solid var(--color-line);
  position: sticky;
  top: 0;
  z-index: 20;
}

.brand {
  font-family: var(--font-serif);
  font-size: 18px;
  font-weight: 600;
}

.nav {
  display: flex;
  gap: 20px;
  font-size: 14px;
}

.nav a.router-link-exact-active {
  color: var(--color-accent);
  font-weight: 600;
}

.site-main {
  flex: 1;
}

/* 首页：导航与页脚适配宣纸色，和全宽卷首连成一体（仅首页生效） */
.is-home .site-header {
  background: #f6f1e8;
}
.is-home .nav a.router-link-exact-active {
  color: #a13a28;
  border-bottom: 2px solid #a13a28;
  padding-bottom: 2px;
}
.is-home :deep(.copy-footer) {
  background: #f6f1e8;
  border-top-color: #e3d9c8;
}
</style>

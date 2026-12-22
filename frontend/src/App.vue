<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import CopyFooter from '@/components/CopyFooter.vue'

// 首页是与队友展示板融合的国风页，导航单独适配成宣纸色；其余页面保持原样
const route = useRoute()
const isHome = computed(() => route.path === '/')
</script>

<template>
  <div class="app-shell" :class="{ 'is-home': isHome }">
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

/* 首页：导航适配队友展示板的宣纸风，与下方内容无缝衔接 */
.is-home .site-header {
  background: #f3e9d2;
  border-bottom: 2px solid #2b2b2b;
  font-family: var(--font-serif);
}
.is-home .brand { color: #2b2b2b; letter-spacing: 2px; }
.is-home .nav a { color: #4a453d; }
.is-home .nav a:hover { color: #b8402c; }
.is-home .nav a.router-link-exact-active {
  color: #b8402c;
  border-bottom: 2px solid #b8402c;
  padding-bottom: 2px;
}
/* 首页底部同样适配宣纸风 */
.is-home :deep(.copy-footer) {
  background: #f3e9d2;
  border-top: 2px solid #2b2b2b;
  color: #4a453d;
}
.is-home :deep(.copy-footer .disclaimer) { color: #4a453d; }
</style>

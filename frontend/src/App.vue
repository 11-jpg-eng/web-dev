<script setup>
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import CopyFooter from '@/components/CopyFooter.vue'
import FavoritesDrawer from '@/components/FavoritesDrawer.vue'
import PaintingInfo from '@/components/PaintingInfo.vue'
import { useFavorites } from '@/composables/useFavorites'

const route = useRoute()
const { total } = useFavorites()
const showFav = ref(false)
const drawerPid = ref('')

function onSelectPainting(pid) {
  showFav.value = false
  drawerPid.value = pid
}
</script>

<template>
  <div class="app-shell" :class="{ 'is-home': route.path === '/', 'is-ink': route.meta?.ink, 'is-noheader': route.meta?.noHeader }">
    <header class="site-header">
      <router-link to="/" class="brand">中国文人画数字赏析平台</router-link>
      <nav class="nav">
        <router-link to="/">首页</router-link>
        <router-link to="/gallery">画家与作品</router-link>
        <router-link to="/brush">图式</router-link>
        <router-link to="/learn">学作画</router-link>
        <router-link to="/pixel-lab">拼豆工坊</router-link>
        <router-link to="/levels">闯关</router-link>
        <button type="button" class="fav-entry" @click="showFav = true">
          ♥ 我的收藏 <em v-if="total">{{ total }}</em>
        </button>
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

    <button type="button" class="fav-float" title="我的收藏" @click="showFav = true">
      <span>♥</span>
      <small>收藏</small>
      <em v-if="total">{{ total }}</em>
    </button>

    <FavoritesDrawer :open="showFav" @close="showFav = false" @select-painting="onSelectPainting" />
    <PaintingInfo :visible="!!drawerPid" :pid="drawerPid" @close="drawerPid = ''" />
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

.fav-entry {
  border: 1px solid rgba(140, 75, 62, 0.35);
  background: #faf5ec;
  color: var(--color-accent);
  border-radius: 999px;
  padding: 5px 12px;
  font-family: var(--font-serif);
  font-size: 13px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  transition: background 0.18s ease, color 0.18s ease;
}

.fav-entry:hover {
  background: var(--color-accent);
  color: #fff;
}

.fav-entry em {
  font-style: normal;
  font-size: 11px;
  background: #b44b3b;
  color: #fff;
  border-radius: 999px;
  min-width: 17px;
  text-align: center;
  padding: 0 4px;
}

.fav-entry:hover em {
  background: rgba(255, 255, 255, 0.25);
}

.fav-float {
  position: fixed;
  right: 22px;
  bottom: 24px;
  z-index: 50;
  width: 54px;
  height: 54px;
  border-radius: 50%;
  border: 1px solid rgba(180, 75, 59, 0.35);
  background: var(--color-card);
  color: #b44b3b;
  box-shadow: 0 6px 20px rgba(31, 35, 40, 0.16);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  cursor: pointer;
  transition: transform 0.18s ease, background 0.18s ease, color 0.18s ease;
}

.fav-float:hover {
  transform: translateY(-3px);
  background: #b44b3b;
  color: #fff;
}

.fav-float span { font-size: 18px; line-height: 1; }
.fav-float small { font-size: 10px; font-family: var(--font-serif); }

.fav-float em {
  position: absolute;
  top: -4px;
  right: -4px;
  font-style: normal;
  min-width: 19px;
  height: 19px;
  padding: 0 4px;
  border-radius: 999px;
  background: #b44b3b;
  color: #fff;
  font-size: 11px;
  display: grid;
  place-items: center;
  border: 2px solid var(--color-card);
}

.site-main {
  flex: 1;
}

/* 首页：游戏式主界面，隐藏顶部栏（选项与首页入口重复）；页脚适配宣纸色 */
.is-home .site-header {
  display: none;
}
.is-home :deep(.copy-footer) {
  background: #f6f1e8;
  border-top-color: #e3d9c8;
}

/* 笔墨图式 / 图式闯关：整体接入首页墨夜，导航与页脚也换成夜色 */
:global(body:has(.app-shell.is-ink)) { background: #071126; }
.is-ink .site-header {
  background: rgba(7, 17, 38, .86);
  backdrop-filter: blur(10px);
  border-bottom-color: rgba(255, 209, 102, .18);
}
.is-ink .brand { color: #f4e6c4; }
.is-ink .nav a { color: #c7d5ea; transition: color .18s ease; }
.is-ink .nav a:hover { color: #ffe6a8; }
.is-ink .nav a.router-link-exact-active { color: #ffd166; }
.is-ink .fav-entry {
  background: rgba(255, 255, 255, .06);
  border-color: rgba(255, 209, 102, .35);
  color: #ffd98a;
}
.is-ink .fav-entry:hover { background: #ffd166; color: #1f1608; }
.is-ink .fav-float {
  background: rgba(12, 24, 48, .9);
  border-color: rgba(255, 209, 102, .5);
  color: #ffd98a;
}
.is-ink .fav-float:hover { background: #b44b3b; border-color: #b44b3b; color: #fff; }
.is-ink .fav-float em { border-color: rgba(12, 24, 48, .9); }
.is-ink :deep(.copy-footer) {
  position: relative;
  z-index: 2;
  background: #071126;
  border-top-color: rgba(255, 255, 255, .08);
  color: rgba(186, 202, 226, .55);
}
.is-ink :deep(.copy-footer .disclaimer) { color: rgba(186, 202, 226, .68); }

/* 人物画室：纯游戏封面风格，隐藏右上角导航与右下收藏浮钮 */
.is-noheader .site-header,
.is-noheader .fav-float,
.is-noheader :deep(.copy-footer) {
  display: none;
}
:global(body:has(.app-shell.is-noheader)) { background: #080d1c; }
</style>

<script setup>
import { ref } from 'vue'
import { useGameJourney } from '@/composables/useGameJourney'

/**
 * 我的收藏 · 笔法图鉴 + 我的画廊
 * ------------------------------------------------------------------
 * 把“学会一个笔法”变成一张能收集的卡牌，把“画过的作品”变成一面画廊墙。
 * 只读取本地 collection，不改变关卡、判分或后端数据。
 */
const props = defineProps({
  open: { type: Boolean, default: false }
})
const emit = defineEmits(['close'])

const { cards, cardCount, collection } = useGameJourney()
const tab = ref('cards')

function fmtDate(ts) {
  const d = new Date(ts)
  return `${d.getMonth() + 1}月${d.getDate()}日`
}
</script>

<template>
  <div v-if="open" class="drawer-mask" role="dialog" aria-modal="true" aria-label="我的收藏" @click.self="emit('close')">
    <div class="drawer-panel">
      <div class="drawer-head">
        <div>
          <h2>我的收藏</h2>
          <p>每通关一关，就收下一张笔法卡；画过的作品也留在这里</p>
        </div>
        <button type="button" class="drawer-close" aria-label="关闭" @click="emit('close')">✕</button>
      </div>

      <div class="drawer-tabs">
        <button type="button" :class="{ on: tab === 'cards' }" @click="tab = 'cards'">
          笔法图鉴 <em>{{ cardCount }}/{{ cards.length }}</em>
        </button>
        <button type="button" :class="{ on: tab === 'gallery' }" @click="tab = 'gallery'">
          我的画廊 <em>{{ collection.arts?.length || 0 }}</em>
        </button>
      </div>

      <template v-if="tab === 'cards'">
      <div class="card-grid">
        <div v-for="c in cards" :key="c.code" class="brush-card" :class="{ got: c.got }">
          <template v-if="c.got">
            <span class="bc-seal">习</span>
            <span class="bc-code">{{ c.code }}</span>
            <b class="bc-name">{{ c.name }}</b>
            <p class="bc-note">{{ c.note }}</p>
            <small class="bc-steps">{{ c.steps.join(' · ') }}</small>
          </template>
          <template v-else>
            <span class="bc-lock">?</span>
            <b class="bc-name">未获得</b>
            <small class="bc-steps">通关本笔法关卡解锁</small>
          </template>
        </div>
      </div>
      <p v-if="cardCount === cards.length" class="all-got">八张笔法卡已集齐 · 你已经是笔墨收藏家了</p>
      </template>

      <div v-else class="gallery">
        <p v-if="!collection.arts?.length" class="gallery-empty">
          画廊还空着。进入任意关卡的「创 · 自己画」，画几笔后点「收藏到画廊」就能留下作品。
        </p>
        <div v-else class="gallery-grid">
          <div v-for="a in collection.arts" :key="a.ts" class="gallery-item">
            <img :src="a.data" :alt="a.title" />
            <div class="gi-info">
              <span>第 {{ a.lid }} 关 · {{ a.title }}</span>
              <small>{{ fmtDate(a.ts) }}</small>
            </div>
            <a class="gi-download" :href="a.data" :download="`我的画作_第${a.lid}关.png`">下载</a>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.drawer-mask { position: fixed; inset: 0; z-index: 1200; background: rgba(20,22,26,.5); backdrop-filter: blur(3px); display: flex; align-items: center; justify-content: center; padding: 20px; }
.drawer-panel { width: min(760px, 100%); max-height: min(86vh, 760px); overflow-y: auto; background: var(--color-card); border-radius: var(--radius-lg); box-shadow: var(--shadow-modal); padding: 24px 26px 28px; }
.drawer-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; }
.drawer-head h2 { font-family: var(--font-serif); font-size: 22px; color: var(--color-ink); margin: 0 0 4px; }
.drawer-head p { font-size: 12px; color: var(--color-muted); margin: 0; }
.drawer-close { border: 0; background: transparent; color: var(--color-muted); font-size: 16px; cursor: pointer; padding: 2px 6px; }

.drawer-tabs { display: flex; gap: 8px; border-bottom: 1px solid var(--color-line); margin: 18px 0; }
.drawer-tabs button { border: 0; border-bottom: 3px solid transparent; background: transparent; padding: 9px 16px; cursor: pointer; font-size: 14px; font-family: var(--font-serif); color: var(--color-muted); }
.drawer-tabs button.on { color: var(--color-accent); border-bottom-color: var(--color-accent); font-weight: 600; }
.drawer-tabs em { font-style: normal; font-size: 11px; opacity: .75; margin-left: 4px; }

.card-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
.brush-card { position: relative; min-height: 152px; border: 1px dashed var(--color-line); border-radius: var(--radius-md); background: var(--color-paper); padding: 14px 12px; text-align: center; opacity: .55; }
.brush-card.got { opacity: 1; border-style: solid; border-color: #c9bda6; background: linear-gradient(150deg, #fffdf7 0%, #f6efe2 100%); box-shadow: 0 3px 12px rgba(31,35,40,.06); }
.bc-seal { position: absolute; top: 8px; right: 8px; width: 20px; height: 20px; border-radius: 3px; background: #a83b2f; color: #fff; font-size: 11px; display: grid; place-items: center; font-family: var(--font-serif); }
.bc-code { display: block; font-family: var(--font-serif); font-size: 34px; color: var(--color-accent); line-height: 1.2; margin: 10px 0 2px; }
.bc-lock { display: block; font-family: var(--font-serif); font-size: 34px; color: var(--color-muted); line-height: 1.2; margin: 10px 0 2px; }
.bc-name { display: block; font-family: var(--font-serif); font-size: 15px; color: var(--color-ink); margin-bottom: 6px; }
.bc-note { font-size: 11px; color: var(--color-ink-light); line-height: 1.6; margin: 0 0 6px; }
.bc-steps { display: block; font-size: 10px; color: var(--color-muted); line-height: 1.6; }
.all-got { text-align: center; font-size: 13px; color: #a8791f; background: #faf3e2; border-radius: var(--radius-sm); padding: 10px; margin: 16px 0 0; }

.gallery-empty { text-align: center; font-size: 13px; color: var(--color-muted); line-height: 1.8; padding: 36px 20px; border: 1px dashed var(--color-line); border-radius: var(--radius-md); margin: 0; }
.gallery-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
.gallery-item { border: 1px solid var(--color-line); border-radius: var(--radius-md); overflow: hidden; background: var(--color-card); }
.gallery-item img { width: 100%; height: 170px; object-fit: cover; display: block; background: #f7f2e8; }
.gi-info { display: flex; justify-content: space-between; align-items: center; gap: 6px; padding: 8px 10px 2px; }
.gi-info span { font-size: 11px; color: var(--color-ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.gi-info small { font-size: 10px; color: var(--color-muted); white-space: nowrap; }
.gi-download { display: inline-block; margin: 2px 10px 10px; font-size: 11px; color: var(--color-accent); text-decoration: none; border-bottom: 1px solid currentColor; }

@media (max-width: 680px) {
  .card-grid { grid-template-columns: repeat(2, 1fr); }
  .gallery-grid { grid-template-columns: repeat(2, 1fr); }
  .drawer-panel { padding: 18px; }
}
</style>

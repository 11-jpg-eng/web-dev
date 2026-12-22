<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useFavorites } from '@/composables/useFavorites'

/**
 * 我的收藏 · 喜欢的画家与作品
 * 收藏记录存在本地，刷新不丢失；点击条目可直接进入详情。
 */
const props = defineProps({ open: { type: Boolean, default: false } })
const emit = defineEmits(['close', 'select-painting'])

const { painterFavList, paintingFavList, togglePainter, togglePainting } = useFavorites()
const tab = ref('painters')
const router = useRouter()

function openPainter(p) {
  emit('close')
  router.push(`/painters/${p.hid}`)
}

function openPainting(w) {
  emit('select-painting', w.pid)
}
</script>

<template>
  <div v-if="open" class="fav-mask" role="dialog" aria-modal="true" aria-label="我的收藏" @click.self="emit('close')">
    <div class="fav-panel">
      <div class="fav-head">
        <div>
          <h2>我的收藏 <span class="fav-heart">♥</span></h2>
          <p>喜欢的画家与画作都收在这里，随时回来慢慢看</p>
        </div>
        <button type="button" class="fav-close" aria-label="关闭" @click="emit('close')">✕</button>
      </div>

      <div class="fav-tabs">
        <button type="button" :class="{ on: tab === 'painters' }" @click="tab = 'painters'">
          收藏的画家 <em>{{ painterFavList.length }}</em>
        </button>
        <button type="button" :class="{ on: tab === 'paintings' }" @click="tab = 'paintings'">
          收藏的画作 <em>{{ paintingFavList.length }}</em>
        </button>
      </div>

      <div v-if="tab === 'painters'" class="fav-list">
        <p v-if="!painterFavList.length" class="fav-empty">
          还没有收藏画家。在「画家与作品」页点一下肖像旁的 ♡，就能把他收进这里。
        </p>
        <div v-for="p in painterFavList" :key="p.hid" class="fav-row" @click="openPainter(p)">
          <img v-if="p.img_url" :src="p.img_url" :alt="p.name" class="row-img" />
          <div v-else class="row-img placeholder">{{ (p.name || '画').charAt(0) }}</div>
          <div class="row-info">
            <b>{{ p.name }}</b>
            <small>{{ p.dynasty || '朝代未详' }}</small>
          </div>
          <button type="button" class="row-remove" title="取消收藏" @click.stop="togglePainter(p)">♥ 取消</button>
        </div>
      </div>

      <div v-else class="fav-list">
        <p v-if="!paintingFavList.length" class="fav-empty">
          还没有收藏画作。点开喜欢的作品，或点缩略图右上角的 ♡，就能收进这里。
        </p>
        <div v-for="w in paintingFavList" :key="w.pid" class="fav-row" @click="openPainting(w)">
          <img v-if="w.img_url" :src="w.img_url" :alt="w.name" class="row-img" />
          <div v-else class="row-img placeholder">画</div>
          <div class="row-info">
            <b>《{{ w.name }}》</b>
            <small>{{ w.author || '作者未详' }}</small>
          </div>
          <button type="button" class="row-remove" title="取消收藏" @click.stop="togglePainting(w)">♥ 取消</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fav-mask {
  position: fixed;
  inset: 0;
  z-index: 1100;
  background: rgba(20, 22, 26, 0.5);
  backdrop-filter: blur(3px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.fav-panel {
  width: min(640px, 100%);
  max-height: min(84vh, 720px);
  overflow-y: auto;
  background: var(--color-card);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-modal);
  padding: 24px 26px 28px;
}

.fav-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; }
.fav-head h2 { font-family: var(--font-serif); font-size: 22px; margin: 0 0 4px; color: var(--color-ink); }
.fav-heart { color: #b44b3b; font-size: 18px; }
.fav-head p { font-size: 12px; color: var(--color-muted); margin: 0; }
.fav-close { border: 0; background: transparent; color: var(--color-muted); font-size: 16px; cursor: pointer; padding: 2px 6px; }

.fav-tabs { display: flex; gap: 8px; border-bottom: 1px solid var(--color-line); margin: 18px 0 14px; }
.fav-tabs button {
  border: 0; border-bottom: 3px solid transparent; background: transparent;
  padding: 9px 16px; cursor: pointer; font-size: 14px; font-family: var(--font-serif); color: var(--color-muted);
}
.fav-tabs button.on { color: var(--color-accent); border-bottom-color: var(--color-accent); font-weight: 600; }
.fav-tabs em { font-style: normal; font-size: 11px; opacity: 0.75; margin-left: 4px; }

.fav-empty {
  text-align: center; font-size: 13px; color: var(--color-muted); line-height: 1.9;
  padding: 42px 24px; border: 1px dashed var(--color-line); border-radius: var(--radius-md); margin: 0;
}

.fav-row {
  display: flex; align-items: center; gap: 14px; padding: 9px 10px;
  border: 1px solid var(--color-line); border-radius: var(--radius-md);
  background: var(--color-paper); margin-bottom: 10px; cursor: pointer;
  transition: border-color 0.18s ease, transform 0.18s ease;
}
.fav-row:hover { border-color: var(--color-accent); transform: translateY(-1px); }
.row-img { width: 54px; height: 62px; object-fit: cover; border-radius: var(--radius-sm); background: #eee9df; flex: none; }
.row-img.placeholder { display: grid; place-items: center; font-family: var(--font-serif); font-size: 24px; color: var(--color-muted); }
.row-info { flex: 1; min-width: 0; }
.row-info b { display: block; font-family: var(--font-serif); font-size: 15px; color: var(--color-ink); }
.row-info small { display: block; font-size: 11px; color: var(--color-muted); margin-top: 3px; }
.row-remove { border: 1px solid rgba(180, 75, 59, 0.35); background: #fff; color: #b44b3b; border-radius: 999px; padding: 4px 10px; font-size: 11px; cursor: pointer; flex: none; }
.row-remove:hover { background: #b44b3b; color: #fff; }
</style>

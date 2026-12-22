import { computed, ref } from 'vue'

/**
 * 画家与作品收藏 · 本地持久化
 * ------------------------------------------------------------------
 * 模块级单例，画家与作品两个收藏夹分开存，保存在 localStorage，
 * 不依赖后端与数据库；刷新页面后仍然保留。
 */
const KEY = 'wenrenhua-favorites-v1'

function read() {
  try {
    const raw = localStorage.getItem(KEY)
    const d = raw ? JSON.parse(raw) : {}
    return {
      painters: d.painters && typeof d.painters === 'object' ? d.painters : {},
      paintings: d.paintings && typeof d.paintings === 'object' ? d.paintings : {}
    }
  } catch (e) {
    return { painters: {}, paintings: {} }
  }
}

const favorites = ref(read())

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(favorites.value))
  } catch (e) {
    // 隐私模式或空间不足时仅保留内存状态
  }
}

export function useFavorites() {
  const isPainterFav = (hid) => !!favorites.value.painters[String(hid)]
  const isPaintingFav = (pid) => !!favorites.value.paintings[String(pid)]

  function togglePainter(p) {
    if (!p || p.hid == null) return false
    const k = String(p.hid)
    const next = { ...favorites.value.painters }
    let added = false
    if (next[k]) {
      delete next[k]
    } else {
      next[k] = {
        hid: p.hid,
        name: p.name || '',
        dynasty: p.dynasty || '',
        img_url: p.img_url || '',
        ts: Date.now()
      }
      added = true
    }
    favorites.value = { ...favorites.value, painters: next }
    persist()
    return added
  }

  function togglePainting(w) {
    if (!w || w.pid == null) return false
    const k = String(w.pid)
    const next = { ...favorites.value.paintings }
    let added = false
    if (next[k]) {
      delete next[k]
    } else {
      next[k] = {
        pid: w.pid,
        name: w.name || '',
        author: w.author || '',
        img_url: w.img_url || '',
        ts: Date.now()
      }
      added = true
    }
    favorites.value = { ...favorites.value, paintings: next }
    persist()
    return added
  }

  const painterFavList = computed(() =>
    Object.values(favorites.value.painters).sort((a, b) => (b.ts || 0) - (a.ts || 0))
  )
  const paintingFavList = computed(() =>
    Object.values(favorites.value.paintings).sort((a, b) => (b.ts || 0) - (a.ts || 0))
  )
  const total = computed(() => painterFavList.value.length + paintingFavList.value.length)

  return {
    favorites,
    isPainterFav,
    isPaintingFav,
    togglePainter,
    togglePainting,
    painterFavList,
    paintingFavList,
    total
  }
}

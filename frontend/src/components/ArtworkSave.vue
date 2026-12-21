<script setup>
import { ref } from 'vue'
import { useGameJourney } from '@/composables/useGameJourney'

/**
 * 作品保存分享 · 闯关分步学画创新（"画完能保存分享"）
 * ------------------------------------------------------------------
 * 取父组件传入的 getSvg()（图式拼画的 SVG），合成一张带关卡名、
 * 画家、闲章的宣纸展示卡，渲染到 canvas 后可下载 PNG，也可预览。
 * 纯前端，不依赖后端与队友文件。
 */
const props = defineProps({
  title: { type: String, default: '我的临摹' },
  painter: { type: String, default: '' },
  lid: { type: [String, Number], default: '' },
  getSvg: { type: Function, default: null } // () => svg 字符串
})

const cardUrl = ref('')
const saving = ref(false)
const saved = ref(false)
const { saveArtwork } = useGameJourney()

function buildCard(svg) {
  const W = 600, H = 760
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const ctx = c.getContext('2d')

  // 宣纸底 + 边框
  ctx.fillStyle = '#f7f2e8'; ctx.fillRect(0, 0, W, H)
  ctx.strokeStyle = '#ddd2b8'; ctx.lineWidth = 2; ctx.strokeRect(20, 20, W - 40, H - 40)

  // 标题 / 画家
  ctx.textAlign = 'center'
  ctx.fillStyle = '#26292c'; ctx.font = 'bold 34px "KaiTi","STKaiti",serif'
  ctx.fillText(props.title || '我的临摹', W / 2, 74)
  ctx.fillStyle = '#8c4b3e'; ctx.font = '17px "KaiTi","STKaiti",serif'
  ctx.fillText(props.painter ? `${props.painter} · 笔墨图式临摹` : '笔墨图式临摹', W / 2, 106)

  // 画心
  const ax = 48, ay = 134, aw = W - 96, ah = 490
  ctx.fillStyle = '#faf6ee'; ctx.fillRect(ax, ay, aw, ah)
  ctx.strokeStyle = '#c9bda6'; ctx.lineWidth = 1; ctx.strokeRect(ax, ay, aw, ah)

  return new Promise((resolve) => {
    const img = new Image()
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }))
    img.onload = () => {
      ctx.drawImage(img, ax + 8, ay + 8, aw - 16, ah - 16)
      URL.revokeObjectURL(url)
      // 闲章
      ctx.fillStyle = '#a83b2f'; ctx.fillRect(W - 116, ay + ah - 76, 54, 54)
      ctx.fillStyle = '#fff'; ctx.font = 'bold 20px "KaiTi","STKaiti",serif'
      ctx.fillText('习', W - 89, ay + ah - 40)
      // 落款
      ctx.textAlign = 'left'; ctx.fillStyle = '#6b6256'; ctx.font = '15px "KaiTi","STKaiti",serif'
      ctx.fillText(`图式进阶 · 第 ${props.lid || '—'} 关`, ax + 4, ay + ah + 30)
      ctx.textAlign = 'center'; ctx.fillStyle = '#b9ae9a'; ctx.font = '12px sans-serif'
      ctx.fillText('中国文人画数字赏析平台', W / 2, H - 28)
      resolve(c.toDataURL('image/png'))
    }
    img.onerror = () => { URL.revokeObjectURL(url); resolve('') }
    img.src = url
  })
}

function makeCard() {
  const svg = props.getSvg?.()
  if (!svg) return
  saving.value = true
  saved.value = false
  buildCard(svg).then((data) => { cardUrl.value = data; saving.value = false })
}

/** 压缩成小图存进“我的画廊”，避免大图占满本地存储 */
function collect() {
  if (!cardUrl.value) return
  const img = new Image()
  img.onload = () => {
    const c = document.createElement('canvas')
    c.width = 200; c.height = 254
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#f7f2e8'; ctx.fillRect(0, 0, 200, 254)
    ctx.drawImage(img, 0, 0, 200, 254)
    saveArtwork({ lid: props.lid, title: props.title, data: c.toDataURL('image/jpeg', 0.7) })
    saved.value = true
  }
  img.src = cardUrl.value
}
</script>

<template>
  <div class="art-save">
    <div class="as-head">
      <span class="as-badge">作品保存</span>
      <b>把你的图式拼画装裱成作品卡</b>
    </div>
    <div class="as-actions">
      <button type="button" class="as-btn primary" :disabled="saving" @click="makeCard">
        {{ saving ? '生成中…' : (cardUrl ? '重新生成展示卡' : '生成展示卡') }}
      </button>
      <a v-if="cardUrl" class="as-btn dl" :href="cardUrl" :download="`图式闯关_第${lid || 0}关.png`">⬇ 下载 PNG</a>
      <button v-if="cardUrl" type="button" class="as-btn keep" :disabled="saved" @click="collect">{{ saved ? '✓ 已收藏到画廊' : '收藏到画廊' }}</button>
    </div>
    <div v-if="cardUrl" class="as-preview">
      <img :src="cardUrl" alt="作品展示卡预览" />
    </div>
    <p v-else class="as-tip">先在上方「图式拼画」落下几笔，再生成展示卡，可下载分享给同学。</p>
  </div>
</template>

<style scoped>
.art-save { background: var(--color-card); border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: 14px 16px; margin-bottom: 16px; }
.as-head { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; flex-wrap: wrap; }
.as-badge { font-size: 11px; color: #fff; background: #8a6b2b; border-radius: 999px; padding: 2px 9px; }
.as-head b { font-family: var(--font-serif); font-size: 14px; color: var(--color-ink); }
.as-actions { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.as-btn { border-radius: var(--radius-sm); padding: 7px 16px; font-size: 12px; cursor: pointer; text-decoration: none; display: inline-block; }
.as-btn.primary { border: 0; background: var(--color-accent); color: #fff; }
.as-btn.dl { border: 1px solid var(--color-accent); color: var(--color-accent); background: var(--color-card); }
.as-btn.keep { border: 1px solid #a8791f; color: #a8791f; background: #fffdf7; }
.as-btn.keep:disabled { opacity: .65; cursor: default; }
.as-preview { margin-top: 12px; text-align: center; }
.as-preview img { max-width: 300px; width: 100%; border-radius: var(--radius-sm); box-shadow: 0 4px 16px rgba(0,0,0,.12); border: 1px solid var(--color-line); }
.as-tip { font-size: 11px; color: var(--color-muted); line-height: 1.6; margin: 10px 0 0; }
</style>

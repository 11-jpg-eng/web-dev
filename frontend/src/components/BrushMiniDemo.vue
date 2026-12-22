<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

/**
 * 笔法小剧场里的迷你动态画：类别卡每一张都在实时画自己的笔法，
 * 所有实例共用一个 requestAnimationFrame（约 30fps），避免开多个动画循环。
 */
const props = defineProps({
  profileId: { type: String, default: 'longline' },
  seed: { type: Number, default: 0 }
})
const canvas = ref(null)
const W = 168, H = 96
const PERIOD = 2400

const subscribers = new Set()
let raf = null
let lastFrame = 0

function globalLoop(now) {
  raf = requestAnimationFrame(globalLoop)
  if (now - lastFrame < 32) return
  lastFrame = now
  subscribers.forEach((fn) => fn(now))
}
function subscribe(fn) {
  subscribers.add(fn)
  if (!raf) raf = requestAnimationFrame(globalLoop)
}
function unsubscribe(fn) {
  subscribers.delete(fn)
  if (!subscribers.size && raf) { cancelAnimationFrame(raf); raf = null }
}

function clamp(v, a = 0, b = 1) { return Math.min(b, Math.max(a, v)) }
function ease(t) { return 1 - Math.pow(1 - clamp(t), 3) }
function rnd(i, salt) {
  const s = `${props.seed}|${i}|${salt}`
  let h = 2166136261
  for (let k = 0; k < s.length; k++) { h ^= s.charCodeAt(k); h = Math.imul(h, 16777619) }
  return ((h >>> 0) % 1000) / 1000
}
function polyline(ctx, pts, prog, width = 1.6, color = 'rgba(48,52,58,.72)') {
  if (prog <= 0 || pts.length < 2) return
  const total = pts.length - 1
  const end = clamp(prog) * total
  const full = Math.floor(end)
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i <= full; i++) ctx.lineTo(pts[i][0], pts[i][1])
  if (full < total) {
    const f = end - full
    ctx.lineTo(pts[full][0] + (pts[full + 1][0] - pts[full][0]) * f,
      pts[full][1] + (pts[full + 1][1] - pts[full][1]) * f)
  }
  ctx.stroke()
  ctx.restore()
  if (prog < 1) {
    const idx = Math.min(full, total - 1)
    const f = end - idx
    const tx = pts[idx][0] + (pts[idx + 1][0] - pts[idx][0]) * f
    const ty = pts[idx][1] + (pts[idx + 1][1] - pts[idx][1]) * f
    ctx.fillStyle = color
    ctx.beginPath(); ctx.arc(tx, ty, Math.max(1.6, width * 0.7), 0, Math.PI * 2); ctx.fill()
  }
}
function curvePts(x0, y0, cx, cy, x1, y1, n = 18) {
  const pts = []
  for (let i = 0; i <= n; i++) {
    const t = i / n, m = 1 - t
    pts.push([m * m * x0 + 2 * m * t * cx + t * t * x1, m * m * y0 + 2 * m * t * cy + t * t * y1])
  }
  return pts
}

/** 背景里的小动静：雨丝、云气、飞鸟、水波，让每张卡都在呼吸 */
function background(ctx, id, t) {
  ctx.save()
  if (id === 'longline' || id === 'dot') {
    ctx.fillStyle = 'rgba(110,118,126,.11)'
    ctx.beginPath(); ctx.moveTo(0, 62); ctx.quadraticCurveTo(42, 26, 84, 56)
    ctx.quadraticCurveTo(124, 28, 168, 60); ctx.lineTo(168, 96); ctx.lineTo(0, 96); ctx.fill()
    ctx.strokeStyle = 'rgba(90,110,126,.22)'; ctx.lineWidth = .7
    for (let i = 0; i < 12; i++) {
      const x = ((i * 23 + t * 0.025) % 180) - 8
      const y = ((i * 31 + t * 0.07) % 96)
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 9); ctx.stroke()
    }
  } else if (id === 'chop') {
    ctx.fillStyle = 'rgba(80,86,92,.1)'
    ctx.beginPath(); ctx.moveTo(96, 96); ctx.lineTo(118, 34); ctx.lineTo(140, 52); ctx.lineTo(162, 20); ctx.lineTo(168, 96); ctx.fill()
    ctx.strokeStyle = 'rgba(90,90,90,.15)'
    for (let i = 0; i < 3; i++) {
      const y = 26 + i * 22
      ctx.beginPath(); ctx.moveTo(8 + (t * 0.02 % 18), y); ctx.lineTo(58 + (t * 0.02 % 18), y - 4); ctx.stroke()
    }
  } else if (id === 'swirl') {
    ctx.strokeStyle = 'rgba(110,122,130,.24)'; ctx.lineWidth = 1
    for (let i = 0; i < 3; i++) {
      const x = 32 + i * 54 + Math.sin(t / 900 + i) * 5
      const y = 28 + (i % 2) * 18
      ctx.beginPath(); ctx.arc(x, y, 13 + i * 2, .2, Math.PI * 1.4); ctx.stroke()
    }
  } else if (id === 'blank') {
    ctx.strokeStyle = 'rgba(70,76,82,.18)'; ctx.lineWidth = .8
    ctx.beginPath(); ctx.moveTo(0, 74); ctx.lineTo(168, 74); ctx.stroke()
    const sway = Math.sin(t / 600) * 2
    ctx.fillStyle = 'rgba(46,50,56,.68)'
    ctx.beginPath(); ctx.moveTo(104, 70 + sway); ctx.quadraticCurveTo(122, 76 + sway, 140, 70 + sway)
    ctx.quadraticCurveTo(122, 74 + sway, 104, 70 + sway); ctx.fill()
    ctx.beginPath(); ctx.arc(121, 65 + sway, 2.2, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = 'rgba(46,50,56,.5)'
    ctx.beginPath(); ctx.moveTo(124, 66 + sway); ctx.lineTo(131, 56 + sway); ctx.stroke()
  } else if (id === 'ink') {
    ctx.strokeStyle = 'rgba(60,66,72,.16)'; ctx.lineWidth = .9
    for (let i = 0; i < 3; i++) {
      const r = 10 + ((t / 26 + i * 22) % 62)
      ctx.globalAlpha = 1 - r / 75
      ctx.beginPath(); ctx.ellipse(84, 62, r * 1.5, r * .55, 0, 0, Math.PI * 2); ctx.stroke()
    }
    ctx.globalAlpha = 1
  } else if (id === 'line') {
    ctx.strokeStyle = 'rgba(140,75,62,.16)'; ctx.lineWidth = 1.4
    ctx.beginPath()
    for (let x = 0; x <= 168; x += 6) ctx.lineTo(x, 26 + Math.sin(x / 22 + t / 520) * 7)
    ctx.stroke()
  } else if (id === 'color') {
    const cols = ['176,108,72', '72,118,128', '108,132,96']
    cols.forEach((c, i) => {
      ctx.fillStyle = `rgba(${c},.26)`
      ctx.beginPath(); ctx.arc(132 + (i % 2) * 16, 66 + Math.floor(i / 2) * 16, 7, 0, Math.PI * 2); ctx.fill()
    })
  } else {
    ctx.fillStyle = 'rgba(160,140,115,.12)'; ctx.fillRect(126, 20, 32, 54)
    ctx.strokeStyle = 'rgba(130,110,88,.25)'; ctx.strokeRect(126, 20, 32, 54)
  }
  // 飞鸟（掠过画面）
  const bx = ((t * 0.035 + props.seed * 41) % 230) - 30
  const by = 18 + Math.sin(t / 420 + props.seed) * 4
  ctx.strokeStyle = 'rgba(60,64,70,.32)'; ctx.lineWidth = .9
  ctx.beginPath(); ctx.moveTo(bx - 5, by); ctx.quadraticCurveTo(bx - 2, by - 3, bx, by)
  ctx.quadraticCurveTo(bx + 2, by - 3, bx + 5, by); ctx.stroke()
  ctx.restore()
}

/** 极淡的「底稿」，让卡片在每一轮重新起笔时也不是空白 */
function underSketch(ctx, id) {
  ctx.save()
  ctx.strokeStyle = 'rgba(90,86,78,.12)'
  ctx.lineWidth = 1
  if (id === 'longline') {
    for (let i = 0; i < 5; i++) polyline(ctx, curvePts(26 + i * 26, 42, 22 + i * 26, 66, 28 + i * 26, 90, 12), 1, 1, 'rgba(90,86,78,.1)')
  } else if (id === 'chop') {
    polyline(ctx, [[32, 40], [44, 86]], 1, 1, 'rgba(90,86,78,.1)')
    polyline(ctx, [[76, 38], [90, 86]], 1, 1, 'rgba(90,86,78,.1)')
    polyline(ctx, [[112, 42], [126, 86]], 1, 1, 'rgba(90,86,78,.1)')
  } else if (id === 'dot') {
    ctx.fillStyle = 'rgba(90,86,78,.1)'
    for (let i = 0; i < 8; i++) {
      ctx.beginPath(); ctx.ellipse(38 + i * 13, 56 + (i % 3) * 10, 3, 2, 0, 0, Math.PI * 2); ctx.fill()
    }
  } else if (id === 'swirl') {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.arc(44 + i * 42, 58, 16, .2, Math.PI * 1.6); ctx.stroke()
    }
  } else if (id === 'blank') {
    polyline(ctx, curvePts(16, 74, 34, 34, 58, 66, 12), 1, 1, 'rgba(90,86,78,.1)')
  } else if (id === 'ink') {
    ctx.fillStyle = 'rgba(90,86,78,.08)'
    ctx.beginPath(); ctx.ellipse(84, 62, 36, 15, 0, 0, Math.PI * 2); ctx.fill()
  } else if (id === 'line') {
    polyline(ctx, curvePts(14, 66, 84, 20, 154, 54, 20), 1, 1, 'rgba(90,86,78,.1)')
  } else if (id === 'color') {
    polyline(ctx, curvePts(24, 44, 84, 30, 144, 46, 18), 1, 1, 'rgba(90,86,78,.1)')
  } else {
    polyline(ctx, curvePts(22, 72, 48, 42, 86, 68, 14), 1, 1, 'rgba(90,86,78,.1)')
  }
  ctx.restore()
}

function draw(ctx, now) {
  const id = props.profileId
  const t = now + props.seed * 230
  const phase = (t % PERIOD) / PERIOD
  const p = clamp(phase / 0.92)
  ctx.clearRect(0, 0, W, H)
  const bg = ctx.createLinearGradient(0, 0, 0, H)
  bg.addColorStop(0, '#faf6ed'); bg.addColorStop(1, '#efe7d8')
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H)
  background(ctx, id, t)
  underSketch(ctx, id)

  if (id === 'longline') {
    for (let i = 0; i < 7; i++) {
      const sp = ease((p - i * 0.075) / 0.45)
      const x = 24 + i * 19 + (rnd(i, 'x') - .5) * 8
      polyline(ctx, curvePts(x, 40 + rnd(i, 'y') * 14, x - 6 + rnd(i, 'b') * 14, 66, x - 2 + rnd(i, 'e') * 10, 90, 14),
        sp, 1.5, `rgba(48,52,58,${.28 + rnd(i, 'a') * .35})`)
    }
  } else if (id === 'chop') {
    for (let i = 0; i < 4; i++) {
      const sp = ease((p - i * 0.14) / 0.42)
      if (sp <= 0) continue
      const x = 30 + i * 30, y = 40 + (i % 2) * 10, len = 40 + rnd(i, 'l') * 16
      const w0 = 9 + rnd(i, 'w') * 4
      ctx.save(); ctx.fillStyle = `rgba(42,46,52,${.3 + rnd(i, 'a') * .35})`
      ctx.beginPath(); ctx.moveTo(x - w0 / 2, y); ctx.lineTo(x + w0 / 2, y)
      ctx.lineTo(x + 8 + w0 * .2, y + len * sp); ctx.lineTo(x + 6, y + len * sp); ctx.closePath(); ctx.fill()
      ctx.restore()
    }
  } else if (id === 'dot') {
    for (let i = 0; i < 16; i++) {
      const sp = ease((p - i * 0.045) / 0.2)
      if (sp <= 0) continue
      const cluster = rnd(i, 'c') > .3
      const x = cluster ? 84 + (rnd(i, 'x') - .5) * 70 : 18 + rnd(i, 'x') * 132
      const y = 44 + rnd(i, 'y') * 44
      const r = (2 + rnd(i, 'r') * 3.2) * sp
      ctx.fillStyle = `rgba(42,46,52,${.3 + rnd(i, 'a') * .5})`
      ctx.beginPath(); ctx.ellipse(x, y, r * 1.35, r * .8, -.25, 0, Math.PI * 2); ctx.fill()
    }
  } else if (id === 'swirl') {
    for (let i = 0; i < 3; i++) {
      const sp = ease((p - i * 0.17) / 0.48)
      const cx = 44 + i * 42, cy = 60 + (i % 2) * -10
      const pts = []
      for (let k = 0; k <= 24; k++) {
        const tt = k / 24, ang = tt * Math.PI * 2.3 + i
        const r = 20 * (1 - tt * .5)
        pts.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r])
      }
      polyline(ctx, pts, sp, 1.8, 'rgba(44,48,54,.62)')
    }
  } else if (id === 'blank') {
    polyline(ctx, curvePts(16, 74, 34, 34, 58, 66, 16), ease(p / .5), 2, 'rgba(44,48,54,.68)')
    polyline(ctx, curvePts(58, 66, 72, 58, 88, 72, 12), ease((p - .3) / .4), 1.2, 'rgba(44,48,54,.38)')
    if (p > .55) {
      ctx.fillStyle = `rgba(246,241,232,${(p - .55) * 1.5})`
      ctx.beginPath(); ctx.arc(116, 52, 34, 0, Math.PI * 2); ctx.fill()
    }
  } else if (id === 'ink') {
    const fall = ease(p / .32)
    if (fall < 1) {
      ctx.fillStyle = 'rgba(38,42,48,.85)'
      ctx.beginPath(); ctx.arc(84, 18 + fall * 42, 3.5, 0, Math.PI * 2); ctx.fill()
    } else {
      for (let i = 0; i < 3; i++) {
        const sp = ease((p - .3 - i * .1) / .45)
        if (sp <= 0) continue
        const g = ctx.createRadialGradient(84 + (i - 1) * 16, 62, 0, 84 + (i - 1) * 16, 62, 24 * sp)
        g.addColorStop(0, `rgba(42,48,54,${.28 - i * .06})`); g.addColorStop(1, 'rgba(42,48,54,0)')
        ctx.fillStyle = g
        ctx.beginPath(); ctx.arc(84 + (i - 1) * 16, 62, 24 * sp, 0, Math.PI * 2); ctx.fill()
      }
    }
  } else if (id === 'line') {
    const pts = []
    for (let k = 0; k <= 30; k++) {
      const tt = k / 30
      pts.push([14 + tt * 140, 74 - Math.sin(tt * 5.4 + t / 900) * 18 - tt * 18])
    }
    polyline(ctx, pts, ease(p / .9), 2.2, 'rgba(44,48,54,.72)')
  } else if (id === 'color') {
    for (let i = 0; i < 3; i++) {
      polyline(ctx, curvePts(24 + i * 40, 44, 20 + i * 40, 66, 26 + i * 40, 88, 12), ease((p - i * .1) / .4), 1.4, 'rgba(44,48,54,.56)')
    }
    const cols = ['176,108,72', '72,118,128', '108,132,96']
    cols.forEach((c, i) => {
      const sp = ease((p - .28 - i * .13) / .42)
      if (sp <= 0) return
      const g = ctx.createRadialGradient(44 + i * 40, 66, 0, 44 + i * 40, 66, 24 * sp)
      g.addColorStop(0, `rgba(${c},.42)`); g.addColorStop(1, `rgba(${c},0)`)
      ctx.fillStyle = g
      ctx.beginPath(); ctx.arc(44 + i * 40, 66, 24 * sp, 0, Math.PI * 2); ctx.fill()
    })
  } else {
    polyline(ctx, curvePts(22, 72, 48, 42, 86, 68, 16), ease(p / .45), 2, 'rgba(44,48,54,.65)')
    if (p > .4) {
      ctx.fillStyle = `rgba(44,48,54,${Math.min(.65, (p - .4) * 1.4)})`
      ctx.font = '10px serif'
      ctx.fillText('诗画一律', 108, 42 + ease((p - .4) / .3) * 10)
    }
    if (p > .68) {
      const sp = ease((p - .68) / .16)
      const sz = 10 * sp
      ctx.fillStyle = '#b8402c'
      ctx.fillRect(126 - sz, 72 - sz, sz * 2, sz * 2)
      ctx.fillStyle = '#fff'; ctx.font = 'bold 10px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillText('印', 126, 72)
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'
    }
  }
}

let tick = null
onMounted(() => {
  const c = canvas.value
  if (!c) return
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  c.width = W * dpr; c.height = H * dpr
  const ctx = c.getContext('2d')
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  tick = (now) => draw(ctx, now)
  subscribe(tick)
})
onBeforeUnmount(() => { if (tick) unsubscribe(tick) })
</script>

<template>
  <canvas ref="canvas" class="mini-canvas" aria-hidden="true" />
</template>

<style scoped>
.mini-canvas { display: block; width: 100%; height: 100%; border-radius: 6px; }
</style>

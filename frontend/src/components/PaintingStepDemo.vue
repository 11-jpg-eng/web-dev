<script setup>
import { computed } from 'vue'

/**
 * 分步作画演示：用纯 SVG 按 10 个动作逐层"画"出一幅水墨小品。
 * 四种画法 kind：bamboo 竹 / plum 梅 / landscape 山水 / figure 人物。
 * step（0-9）对应课程的 10 个步骤，每一步只新增这一笔/这一层，
 * 之前的笔迹保留，真正实现"一步一步看着画出来"。
 */
const props = defineProps({
  kind: { type: String, default: 'bamboo' },
  step: { type: Number, default: 0 },
  seed: { type: [String, Number], default: 15 },
  caption: { type: String, default: '笔墨写意' }
})

let _seq = 0
const uid = `pd${Date.now().toString(36)}${++_seq}`

function pseudo(i, salt) {
  const s = String(props.seed) + '|' + i + '|' + salt
  let h = 2166136261
  for (let k = 0; k < s.length; k++) {
    h ^= s.charCodeAt(k)
    h = Math.imul(h, 16777619)
  }
  return ((h >>> 0) % 10000) / 10000
}

const paperFill = computed(() => `url(#${uid}-paper)`)
const ink = '#26292c'

// 当前步及之前的所有层都显示；新插入的层带淡入动画
const at = (layer) => computed(() => props.step >= layer)

const L0 = at(0), L1 = at(1), L2 = at(2), L3 = at(3), L4 = at(4)
const L5 = at(5), L6 = at(6), L7 = at(7), L8 = at(8), L9 = at(9)

/* ===== 竹 ===== */
const bambooStalks = computed(() => [
  { x: 96, top: 60, bottom: 372, w: 6.5, lean: -6 },
  { x: 150, top: 108, bottom: 372, w: 5, lean: 4 },
  { x: 205, top: 84, bottom: 372, w: 5.5, lean: -3 }
])
const bambooNodes = computed(() => {
  const out = []
  bambooStalks.value.forEach((s) => {
    for (let y = s.top + 40; y < s.bottom - 10; y += 46) {
      out.push({ x: s.x + s.lean * ((y - s.top) / (s.bottom - s.top)), y, w: s.w })
    }
  })
  return out
})
const bambooTwigs = computed(() =>
  Array.from({ length: 10 }, (_, i) => {
    const s = bambooStalks.value[i % 3]
    const y = 110 + pseudo(i, 'ty') * 210
    const x = s.x + s.lean * ((y - s.top) / (s.bottom - s.top))
    const dir = i % 2 ? 1 : -1
    return { x, y, dir, len: 16 + pseudo(i, 'tl') * 14 }
  })
)
const bambooLeaves = computed(() =>
  Array.from({ length: 34 }, (_, i) => {
    const si = i % 3
    const stalk = bambooStalks.value[si]
    const y = 90 + pseudo(i, 'ly') * 210
    const baseX = stalk.x + stalk.lean * ((y - stalk.top) / (stalk.bottom - stalk.top))
    const dir = pseudo(i, 'ld') > 0.42 ? 1 : -1
    const len = 26 + pseudo(i, 'll') * 30
    return { x: baseX, y, dir, len, w: 3 + pseudo(i, 'lw') * 2.4, o: 0.55 + pseudo(i, 'lo') * 0.4 }
  })
)
const bambooMoss = computed(() =>
  Array.from({ length: 9 }, (_, i) => ({
    x: 40 + pseudo(i, 'bmx') * 240,
    y: 356 + pseudo(i, 'bmy') * 26,
    r: 1 + pseudo(i, 'bmr') * 2
  }))
)

/* ===== 梅 ===== */
const plumBranch = 'M40,372 C70,300 58,250 92,208 C120,174 108,140 138,112 C158,94 176,88 196,70'
const plumTwigs = computed(() => [
  'M92,208 C118,214 140,200 158,176',
  'M138,112 C112,104 96,86 84,64',
  'M120,174 C132,150 128,132 118,116',
  'M196,70 C214,84 232,86 248,80'
])
const plumCun = computed(() =>
  Array.from({ length: 16 }, (_, i) => {
    const t = i / 15
    const x = 44 + t * 146 + pseudo(i, 'pcx') * 8
    const y = 360 - t * 280 + pseudo(i, 'pcy') * 10
    return { x, y, len: 7 + pseudo(i, 'pcl') * 9 }
  })
)
const plumCunDots = computed(() =>
  Array.from({ length: 12 }, (_, i) => ({
    x: 46 + pseudo(i, 'pdx') * 150,
    y: 120 + pseudo(i, 'pdy') * 240,
    r: 1 + pseudo(i, 'pdr') * 2.2
  }))
)
const plumFlowers = computed(() =>
  Array.from({ length: 22 }, (_, i) => {
    const x = 60 + pseudo(i, 'fx') * 200
    const y = 70 + pseudo(i, 'fy') * 210
    const r = 5 + pseudo(i, 'fr') * 3
    return { x, y, r, petals: 5 }
  })
)
const plumBuds = computed(() =>
  Array.from({ length: 8 }, (_, i) => ({
    x: 60 + pseudo(i, 'bdx') * 200,
    y: 76 + pseudo(i, 'bdy') * 200,
    r: 1.8 + pseudo(i, 'bdr') * 1.4
  }))
)

/* ===== 山水 ===== */
const farMountain = 'M0,150 C40,120 70,112 104,132 C140,96 176,92 214,126 C250,104 286,112 320,138 L320,230 L0,230 Z'
const midMountain = 'M0,250 C36,214 66,200 100,222 C132,182 170,176 206,214 C244,192 282,204 320,236 L320,330 L0,330 Z'
const foreBank = 'M0,336 C40,322 74,326 104,338 C140,350 176,346 210,336 C250,324 288,328 320,340 L320,400 L0,400 Z'
const cunStrokes = computed(() =>
  Array.from({ length: 46 }, (_, i) => {
    const x = 14 + pseudo(i, 'cx') * 292
    const y = 214 + pseudo(i, 'cy') * 104
    const len = 10 + pseudo(i, 'cl') * 26
    return { x, y, len, o: 0.2 + pseudo(i, 'co') * 0.4 }
  })
)
const extraCun = computed(() =>
  Array.from({ length: 26 }, (_, i) => {
    const x = 18 + pseudo(i, 'ecx') * 284
    const y = 236 + pseudo(i, 'ecy') * 86
    const len = 12 + pseudo(i, 'ecl') * 20
    return { x, y, len, o: 0.24 + pseudo(i, 'eco') * 0.36 }
  })
)
const trees = computed(() =>
  Array.from({ length: 5 }, (_, i) => {
    const x = 40 + pseudo(i, 'tx') * 240
    const y = 336 + pseudo(i, 'ty') * 16
    const h = 22 + pseudo(i, 'th') * 26
    return { x, y, h }
  })
)
const mossDots = computed(() =>
  Array.from({ length: 30 }, (_, i) => ({
    x: 20 + pseudo(i, 'mx') * 280,
    y: 250 + pseudo(i, 'my') * 92,
    r: 0.9 + pseudo(i, 'mr') * 2.2,
    o: 0.3 + pseudo(i, 'mo') * 0.5
  }))
)

/* ===== 人物（泼墨仙人）===== */
const robePath = 'M92,372 C70,300 78,236 118,196 C150,166 196,170 228,206 C258,244 250,318 232,372 Z'
const headPath = 'M150,196 C142,168 150,140 176,132 C204,124 224,142 220,170 C217,190 200,202 178,202 C166,202 156,200 150,196 Z'
const figureHair = computed(() =>
  Array.from({ length: 9 }, (_, i) => {
    const x = 152 + pseudo(i, 'fhx') * 66
    const y = 132 + pseudo(i, 'fhy') * 20
    return { x, y, len: 8 + pseudo(i, 'fhl') * 14 }
  })
)
</script>

<template>
  <div class="step-demo" role="img" :aria-label="`作画分步演示，第 ${step + 1} 步`">
    <svg viewBox="0 0 320 400" preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient :id="uid + '-paper'" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#faf6ee" />
          <stop offset="100%" stop-color="#f0e8d8" />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width="320" height="400" :fill="paperFill" />

      <!-- 第 1 步：起稿（淡炭线） -->
      <g v-if="L0" class="stroke-layer draft">
        <template v-if="kind === 'bamboo'">
          <line v-for="(s, i) in bambooStalks" :key="'bd' + i" :x1="s.x" y1="52" :x2="s.x + s.lean" y2="374" />
          <rect x="228" y="52" width="26" height="120" />
        </template>
        <template v-else-if="kind === 'plum'">
          <path :d="plumBranch" stroke-width="2" />
          <path v-for="(t, i) in plumTwigs" :key="'pt' + i" :d="t" />
          <rect x="228" y="52" width="26" height="120" />
        </template>
        <template v-else-if="kind === 'landscape'">
          <path :d="farMountain" />
          <path :d="midMountain" />
          <line x1="0" y1="250" x2="320" y2="250" />
          <line x1="0" y1="336" x2="320" y2="336" />
        </template>
        <template v-else>
          <ellipse cx="184" cy="166" rx="46" ry="40" />
          <path d="M96,374 C74,290 86,220 184,200 C252,214 252,300 234,374" stroke-width="2" />
        </template>
      </g>

      <!-- 第 2 步：立骨（主竿 / 主干 / 远山 / 定头） -->
      <g v-if="L1" class="stroke-layer">
        <template v-if="kind === 'bamboo'">
          <line :x1="bambooStalks[0].x" :y1="bambooStalks[0].top" :x2="bambooStalks[0].x + bambooStalks[0].lean" :y2="bambooStalks[0].bottom" :stroke="ink" :stroke-width="bambooStalks[0].w" stroke-linecap="round" />
        </template>
        <template v-else-if="kind === 'plum'">
          <path :d="plumBranch" :stroke="ink" stroke-width="9" fill="none" stroke-linecap="round" opacity="0.85" />
        </template>
        <template v-else-if="kind === 'landscape'">
          <path :d="farMountain" fill="#9c968b" opacity="0.22" />
        </template>
        <template v-else>
          <ellipse cx="184" cy="166" rx="44" ry="38" fill="none" :stroke="ink" stroke-width="1.6" opacity="0.5" stroke-dasharray="5 4" />
        </template>
      </g>

      <!-- 第 3 步：副竿 / 大枝 / 坡石 / 泼墨衣袍 -->
      <g v-if="L2" class="stroke-layer">
        <template v-if="kind === 'bamboo'">
          <line v-for="(s, i) in bambooStalks.slice(1)" :key="'bs' + i" :x1="s.x" :y1="s.top" :x2="s.x + s.lean" :y2="s.bottom" :stroke="ink" :stroke-width="s.w" stroke-linecap="round" opacity="0.82" />
        </template>
        <template v-else-if="kind === 'plum'">
          <path v-for="(t, i) in plumTwigs.slice(0, 2)" :key="'ps' + i" :d="t" :stroke="ink" :stroke-width="i % 2 ? 3.5 : 5" fill="none" stroke-linecap="round" opacity="0.8" />
        </template>
        <template v-else-if="kind === 'landscape'">
          <path :d="foreBank" fill="#7c7f80" opacity="0.28" />
          <path :d="midMountain" fill="#6b6f72" opacity="0.24" />
        </template>
        <template v-else>
          <path :d="robePath" :fill="ink" opacity="0.82" />
        </template>
      </g>

      <!-- 第 4 步：点节 / 细枝 / 皴法 / 破墨 -->
      <g v-if="L3" class="stroke-layer">
        <template v-if="kind === 'bamboo'">
          <line v-for="(n, i) in bambooNodes" :key="'bn' + i" :x1="n.x - n.w / 2 - 2" :y1="n.y" :x2="n.x + n.w / 2 + 2" :y2="n.y" :stroke="ink" stroke-width="2.4" stroke-linecap="round" />
        </template>
        <template v-else-if="kind === 'plum'">
          <path v-for="(t, i) in plumTwigs.slice(2)" :key="'pt2' + i" :d="t" :stroke="ink" :stroke-width="2.6" fill="none" stroke-linecap="round" opacity="0.72" />
        </template>
        <template v-else-if="kind === 'landscape'">
          <line v-for="(c, i) in cunStrokes" :key="'cs' + i" :x1="c.x" :y1="c.y" :x2="c.x - 6" :y2="Math.min(c.y + c.len, 330)" :stroke="ink" stroke-width="1.1" :opacity="c.o" stroke-linecap="round" />
        </template>
        <template v-else>
          <path d="M112,300 C134,266 176,260 208,292" stroke="#faf6ee" stroke-width="4" fill="none" opacity="0.28" />
          <path d="M126,330 C150,306 190,304 214,326" stroke="#faf6ee" stroke-width="3" fill="none" opacity="0.2" />
        </template>
      </g>

      <!-- 第 5 步：出枝 / 皴擦 / 画树 / 面部 -->
      <g v-if="L4" class="stroke-layer">
        <template v-if="kind === 'bamboo'">
          <path v-for="(t, i) in bambooTwigs" :key="'bt' + i" :d="`M${t.x},${t.y} q${t.dir * t.len * 0.6},-6 ${t.dir * t.len},-10`" :stroke="ink" stroke-width="1.8" fill="none" stroke-linecap="round" opacity="0.8" />
        </template>
        <template v-else-if="kind === 'plum'">
          <line v-for="(c, i) in plumCun" :key="'pc' + i" :x1="c.x" :y1="c.y" :x2="c.x - 3" :y2="c.y - c.len" :stroke="ink" stroke-width="1.2" fill="none" opacity="0.45" stroke-linecap="round" />
        </template>
        <template v-else-if="kind === 'landscape'">
          <g v-for="(t, i) in trees" :key="'tr' + i">
            <line :x1="t.x" :y1="t.y" :x2="t.x" :y2="t.y - t.h" :stroke="ink" stroke-width="1.8" />
          </g>
        </template>
        <template v-else>
          <path :d="headPath" fill="#e8dcc6" :stroke="ink" stroke-width="1.6" opacity="0.95" />
        </template>
      </g>

      <!-- 第 6 步：个字撇叶 / 点苔 / 点叶 / 眉眼 -->
      <g v-if="L5" class="stroke-layer">
        <template v-if="kind === 'bamboo'">
          <path v-for="(l, i) in bambooLeaves.slice(0, 12)" :key="'bl1' + i" :d="`M${l.x},${l.y} q${l.dir * l.len * 0.5},-8 ${l.dir * l.len},-2 q${-l.dir * l.len * 0.42},5 ${-l.dir * l.len},2 Z`" :fill="ink" :opacity="l.o" />
        </template>
        <template v-else-if="kind === 'plum'">
          <circle v-for="(d, i) in plumCunDots" :key="'pd' + i" :cx="d.x" :cy="d.y" :r="d.r" :fill="ink" opacity="0.55" />
        </template>
        <template v-else-if="kind === 'landscape'">
          <g v-for="(t, i) in trees" :key="'tl' + i">
            <circle :cx="t.x" :cy="t.y - t.h * 0.72" r="6" :fill="ink" opacity="0.62" />
            <circle :cx="t.x - 5" :cy="t.y - t.h * 0.55" r="5" :fill="ink" opacity="0.5" />
          </g>
        </template>
        <template v-else>
          <path d="M160,146 q8,-5 16,-1" :stroke="ink" stroke-width="1.6" fill="none" stroke-linecap="round" />
          <path d="M190,144 q8,-4 14,1" :stroke="ink" stroke-width="1.6" fill="none" stroke-linecap="round" />
          <circle cx="168" cy="162" r="2" :fill="ink" />
          <circle cx="196" cy="160" r="2" :fill="ink" />
        </template>
      </g>

      <!-- 第 7 步：介字撇叶 / 圈花瓣 / 加皴 / 微笑 -->
      <g v-if="L6" class="stroke-layer">
        <template v-if="kind === 'bamboo'">
          <path v-for="(l, i) in bambooLeaves.slice(12, 24)" :key="'bl2' + i" :d="`M${l.x},${l.y} q${l.dir * l.len * 0.5},-8 ${l.dir * l.len},-2 q${-l.dir * l.len * 0.42},5 ${-l.dir * l.len},2 Z`" :fill="ink" :opacity="l.o" />
        </template>
        <template v-else-if="kind === 'plum'">
          <g v-for="(f, i) in plumFlowers.slice(0, 15)" :key="'pf1' + i">
            <circle v-for="p in f.petals" :key="p" :cx="f.x + Math.cos((p / f.petals) * Math.PI * 2) * f.r" :cy="f.y + Math.sin((p / f.petals) * Math.PI * 2) * f.r" r="3.4" fill="none" :stroke="ink" stroke-width="0.9" opacity="0.8" />
          </g>
        </template>
        <template v-else-if="kind === 'landscape'">
          <line v-for="(c, i) in extraCun" :key="'ec' + i" :x1="c.x" :y1="c.y" :x2="c.x - 5" :y2="Math.min(c.y + c.len, 330)" :stroke="ink" stroke-width="1" :opacity="c.o" stroke-linecap="round" />
        </template>
        <template v-else>
          <path d="M176,182 q10,8 20,0" :stroke="ink" stroke-width="1.8" fill="none" stroke-linecap="round" />
        </template>
      </g>

      <!-- 第 8 步：叶组穿插 / 点蕊 / 点苔 / 发须 -->
      <g v-if="L7" class="stroke-layer">
        <template v-if="kind === 'bamboo'">
          <path v-for="(l, i) in bambooLeaves.slice(24)" :key="'bl3' + i" :d="`M${l.x},${l.y} q${l.dir * l.len * 0.5},-8 ${l.dir * l.len},-2 q${-l.dir * l.len * 0.42},5 ${-l.dir * l.len},2 Z`" :fill="ink" :opacity="l.o" />
        </template>
        <template v-else-if="kind === 'plum'">
          <g v-for="(f, i) in plumFlowers.slice(15)" :key="'pf2' + i">
            <circle v-for="p in f.petals" :key="p" :cx="f.x + Math.cos((p / f.petals) * Math.PI * 2) * f.r" :cy="f.y + Math.sin((p / f.petals) * Math.PI * 2) * f.r" r="3.4" fill="none" :stroke="ink" stroke-width="0.9" opacity="0.8" />
          </g>
          <circle v-for="(f, i) in plumFlowers" :key="'pfp' + i" :cx="f.x" :cy="f.y" r="1.7" :fill="ink" />
        </template>
        <template v-else-if="kind === 'landscape'">
          <circle v-for="(m, i) in mossDots" :key="'md' + i" :cx="m.x" :cy="m.y" :r="m.r" :fill="ink" :opacity="m.o" />
        </template>
        <template v-else>
          <path v-for="(h, i) in figureHair" :key="'fh' + i" :d="`M${h.x},${h.y} l${(h.x - 180) * 0.18},${h.len}`" :stroke="ink" stroke-width="1.1" fill="none" opacity="0.5" stroke-linecap="round" />
        </template>
      </g>

      <!-- 第 9 步：点苔 / 花苞 / 染水 / 收拾 -->
      <g v-if="L8" class="stroke-layer">
        <template v-if="kind === 'bamboo'">
          <circle v-for="(m, i) in bambooMoss" :key="'bm' + i" :cx="m.x" :cy="m.y" :r="m.r" :fill="ink" opacity="0.55" />
          <path d="M186,252 q60,-12 118,2" stroke="#faf6ee" stroke-width="14" fill="none" opacity="0.18" stroke-linecap="round" />
        </template>
        <template v-else-if="kind === 'plum'">
          <circle v-for="(b, i) in plumBuds" :key="'pb' + i" :cx="b.x" :cy="b.y" :r="b.r" :fill="ink" opacity="0.62" />
        </template>
        <template v-else-if="kind === 'landscape'">
          <ellipse cx="160" cy="252" :rx="70" ry="10" fill="#faf6ee" opacity="0.62" />
          <path d="M228,276 q10,-4 20,0 l-4,4 h-12 Z" :fill="ink" opacity="0.6" />
          <line x1="238" y1="276" x2="238" y2="266" :stroke="ink" stroke-width="1" opacity="0.6" />
        </template>
        <template v-else>
          <path d="M96,372 C88,330 100,300 118,282" stroke="#faf6ee" stroke-width="2" fill="none" opacity="0.16" />
        </template>
      </g>

      <!-- 第 10 步：题款钤印 -->
      <g v-if="L9" class="stroke-layer">
        <g :fill="ink">
          <text x="248" y="60" font-size="14" font-family="'Songti SC','SimSun',serif" letter-spacing="2" opacity="0.72">{{ caption }}</text>
          <text x="248" y="80" font-size="10" font-family="'Songti SC','SimSun',serif" letter-spacing="1" opacity="0.5">跟着大师学作画</text>
        </g>
        <rect x="250" y="90" width="20" height="20" rx="2" fill="#a83b2f" opacity="0.88" />
        <text x="260" y="105" font-size="12" font-family="'Songti SC','SimSun',serif" fill="#fff" text-anchor="middle">印</text>
      </g>
    </svg>
  </div>
</template>

<style scoped>
.step-demo {
  width: 100%;
  max-width: 340px;
  margin: 0 auto;
  border: 8px solid #efe7d8;
  background: #f7f2e8;
  box-shadow: 0 3px 16px rgba(31, 35, 40, 0.08);
  aspect-ratio: 4 / 5;
}
.step-demo svg {
  display: block;
  width: 100%;
  height: 100%;
}
.draft {
  opacity: 0.3;
  stroke: #b9a68c;
  fill: none;
  stroke-width: 1;
  stroke-dasharray: 4 4;
}
.stroke-layer {
  animation: brushIn 0.55s ease-out both;
  transform-origin: center;
}
@keyframes brushIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
</style>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { getPaintingList } from '@/api/business'
import { withCache } from '@/utils/cache'
import { useRequestState } from '@/composables/useRequestState'

// 首页精选：取真实作品数据的前 4 幅，图片由数据层自动补本地真迹图
const { data, run } = useRequestState(() => withCache('painting:list', () => getPaintingList()))
onMounted(run)
const featured = computed(() => {
  const d = data.value
  const list = Array.isArray(d) ? d : Array.isArray(d?.list) ? d.list : []
  return list.slice(0, 4)
})

const modules = [
  {
    to: '/painters',
    no: '壹',
    title: '文人群体',
    desc: '观其生平，察其思想，识一代文人风骨。',
    mark: '人'
  },
  {
    to: '/paintings',
    no: '贰',
    title: '传世作品',
    desc: '以画框观名迹，细读构图、题跋与评析。',
    mark: '画'
  },
  {
    to: '/brush',
    no: '叁',
    title: '笔墨图式',
    desc: '析线条疏密、点簇聚散与留白之境。',
    mark: '墨'
  },
  {
    to: '/learn',
    no: '肆',
    title: '跟着学画',
    desc: '选一幅名迹，分步看它画成，再亲手试笔。',
    mark: '学'
  },
  {
    to: '/pixel-lab',
    no: '伍',
    title: '拼豆工坊',
    desc: '以墨为珠、以皴点染为笔，拼临一幅名画。',
    mark: '拼'
  },
  {
    to: '/levels',
    no: '陆',
    title: '图式闯关',
    desc: '以笔墨图式为笔，逐格临摹名迹，闯关习得画法。',
    mark: '关'
  }
]
</script>

<template>
  <div class="home">
    <section class="hero">
      <div class="hero-inner">
        <p class="eyebrow">中国文人画数字赏析平台</p>
        <h1 class="title">一纸山水　千年文心</h1>
        <p class="lead">
          以画家为经、作品为纬、笔墨图式为径，
          在留白与皴擦之间，读懂中国文人画的气韵与精神。
        </p>
        <div class="actions">
          <router-link to="/painters" class="btn primary">开始赏析</router-link>
          <router-link to="/paintings" class="btn ghost">浏览名迹</router-link>
        </div>
      </div>
      <div class="seal" aria-hidden="true">文<br />心</div>
    </section>

    <section class="section">
      <header class="section-head">
        <h2>三条赏析路径 · 三条动手之路</h2>
        <span class="section-note">由人及画，由画及墨，由墨及手</span>
      </header>
      <div class="module-grid">
        <router-link v-for="m in modules" :key="m.to" :to="m.to" class="module-card">
          <span class="module-no">{{ m.no }}</span>
          <span class="module-mark" aria-hidden="true">{{ m.mark }}</span>
          <h3>{{ m.title }}</h3>
          <p>{{ m.desc }}</p>
          <span class="module-more">进入 →</span>
        </router-link>
      </div>
    </section>

    <section class="section" v-if="featured.length">
      <header class="section-head">
        <h2>精选名迹</h2>
        <router-link to="/paintings" class="section-more">查看全部 →</router-link>
      </header>
      <div class="feature-grid">
        <router-link
          v-for="p in featured"
          :key="p.pid"
          to="/paintings"
          class="feature-card"
        >
          <div class="feature-img">
            <img v-if="p.img_url" :src="p.img_url" :alt="p.name" />
            <span v-else class="feature-ph">画作留白</span>
          </div>
          <div class="feature-meta">
            <h4>{{ p.name }}</h4>
            <p>{{ p.theme || '山水' }}</p>
          </div>
        </router-link>
      </div>
    </section>
  </div>
</template>

<style scoped>
.home {
  max-width: var(--page-max);
  margin: 0 auto;
  padding: 0 20px 60px;
}

.hero {
  position: relative;
  margin: 28px 0 46px;
  padding: 72px 56px;
  background: linear-gradient(135deg, #fbf9f4 0%, #f2ede3 100%);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  overflow: hidden;
}

.hero::after {
  content: '';
  position: absolute;
  right: -60px;
  bottom: -120px;
  width: 380px;
  height: 380px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(140, 75, 62, 0.08), transparent 70%);
  pointer-events: none;
}

.hero-inner {
  position: relative;
  z-index: 1;
  max-width: 560px;
}

.eyebrow {
  margin: 0 0 14px;
  color: var(--color-accent);
  font-size: 13px;
  letter-spacing: 4px;
}

.title {
  margin: 0 0 20px;
  font-family: var(--font-serif);
  font-size: 46px;
  line-height: 1.3;
  font-weight: 600;
  color: var(--color-ink);
}

.lead {
  margin: 0 0 30px;
  color: var(--color-ink-light);
  font-size: 15px;
  line-height: 2;
}

.actions {
  display: flex;
  gap: 14px;
  flex-wrap: wrap;
}

.btn {
  display: inline-block;
  padding: 11px 26px;
  border-radius: var(--radius-sm);
  font-size: 14px;
  text-decoration: none;
  transition: all 0.2s;
}

.btn.primary {
  background: var(--color-accent);
  color: #fff;
}

.btn.primary:hover {
  background: #753a2f;
}

.btn.ghost {
  border: 1px solid var(--color-line);
  color: var(--color-ink);
  background: transparent;
}

.btn.ghost:hover {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

.seal {
  position: absolute;
  right: 56px;
  top: 60px;
  width: 74px;
  height: 74px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px solid var(--color-accent);
  border-radius: 6px;
  color: var(--color-accent);
  font-family: var(--font-serif);
  font-size: 22px;
  line-height: 1.15;
  text-align: center;
  opacity: 0.75;
  transform: rotate(-4deg);
}

.section {
  margin-bottom: 52px;
}

.section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--color-line);
}

.section-head h2 {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 24px;
  font-weight: 600;
}

.section-note {
  color: var(--color-muted);
  font-size: 13px;
}

.section-more {
  color: var(--color-accent);
  font-size: 13px;
  text-decoration: none;
}

.module-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
}

.module-card {
  position: relative;
  display: block;
  padding: 32px 28px 28px;
  background: var(--color-card);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-card);
  text-decoration: none;
  color: inherit;
  transition: transform 0.2s, box-shadow 0.2s, border-color 0.2s;
  overflow: hidden;
}

.module-card:hover {
  transform: translateY(-4px);
  border-color: var(--color-accent);
  box-shadow: 0 8px 24px rgba(31, 35, 40, 0.1);
}

.module-no {
  display: block;
  color: var(--color-accent);
  font-family: var(--font-serif);
  font-size: 14px;
  margin-bottom: 10px;
}

.module-mark {
  position: absolute;
  right: 20px;
  top: 18px;
  font-family: var(--font-serif);
  font-size: 76px;
  color: rgba(140, 75, 62, 0.07);
  line-height: 1;
  pointer-events: none;
}

.module-card h3 {
  margin: 0 0 12px;
  font-family: var(--font-serif);
  font-size: 22px;
}

.module-card p {
  margin: 0 0 22px;
  color: var(--color-ink-light);
  font-size: 14px;
  line-height: 1.8;
}

.module-more {
  color: var(--color-accent);
  font-size: 13px;
}

.feature-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 18px;
}

.feature-card {
  display: block;
  background: var(--color-card);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  overflow: hidden;
  text-decoration: none;
  color: inherit;
  box-shadow: var(--shadow-card);
  transition: transform 0.2s, box-shadow 0.2s;
}

.feature-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(31, 35, 40, 0.1);
}

.feature-img {
  aspect-ratio: 4 / 3;
  background: var(--color-paper);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.feature-img img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.feature-ph {
  color: var(--color-muted);
  font-family: var(--font-serif);
  font-size: 15px;
  letter-spacing: 2px;
}

.feature-meta {
  padding: 14px 16px 18px;
}

.feature-meta h4 {
  margin: 0 0 6px;
  font-family: var(--font-serif);
  font-size: 16px;
}

.feature-meta p {
  margin: 0;
  color: var(--color-muted);
  font-size: 12px;
}

@media (max-width: 1100px) {
  .module-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 900px) {
  .hero {
    padding: 52px 36px;
  }
  .title {
    font-size: 36px;
  }
  .module-grid {
    grid-template-columns: 1fr;
  }
  .feature-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  .seal {
    right: 30px;
    top: 30px;
    width: 56px;
    height: 56px;
    font-size: 17px;
  }
}

@media (max-width: 600px) {
  .home {
    padding: 0 16px 40px;
  }
  .hero {
    padding: 40px 24px;
    margin: 16px 0 36px;
  }
  .title {
    font-size: 30px;
  }
  .lead {
    font-size: 14px;
  }
  .feature-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }
  .seal {
    display: none;
  }
}
</style>

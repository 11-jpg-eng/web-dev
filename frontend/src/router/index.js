import { createRouter, createWebHashHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    name: 'Home',
    component: () => import('@/views/Home.vue'),
    meta: { title: '首页' }
  },
  {
    path: '/gallery',
    name: 'PainterWorkGallery',
    component: () => import('@/views/PainterWorkGallery.vue'),
    meta: { title: '画家与作品' }
  },
  {
    path: '/painters',
    redirect: '/gallery'
  },
  {
    path: '/paintings',
    redirect: '/gallery'
  },
  {
    path: '/painters-legacy',
    name: 'PainterList',
    component: () => import('@/views/PainterList.vue'),
    meta: { title: '画家列表' }
  },
  {
    path: '/painters/:hid',
    name: 'PainterBio',
    component: () => import('@/views/PainterBio.vue'),
    meta: { title: '画家详情' }
  },
  {
    path: '/paintings',
    name: 'PaintingList',
    component: () => import('@/views/PaintingList.vue'),
    meta: { title: '传世作品' }
  },
  {
    path: '/brush',
    name: 'BrushAppreciation',
    component: () => import('@/views/BrushAppreciation.vue'),
    meta: { title: '笔墨图式赏析' }
  },
  {
    path: '/learn',
    name: 'LearnPainting',
    component: () => import('@/views/LearnPainting.vue'),
    meta: { title: '学作画' }
  },
  {
    path: '/pixel-lab',
    name: 'PixelLab',
    component: () => import('@/views/PixelLab.vue'),
    meta: { title: '像素拼豆工坊' }
  },
  {
    path: '/pixel-gallery',
    name: 'PixelGallery',
    component: () => import('@/views/PixelGallery.vue'),
    meta: { title: '代表画作图鉴' }
  },
  {
    path: '/brush-lab',
    redirect: '/pixel-lab'
  },
  {
    path: '/levels',
    name: 'LevelList',
    component: () => import('@/views/LevelList.vue'),
    meta: { title: '图式闯关' }
  },
  {
    path: '/levels/:lid',
    name: 'LevelPlay',
    component: () => import('@/views/LevelPlay.vue'),
    meta: { title: '拼豆临摹关卡' }
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/NotFound.vue'),
    meta: { title: '页面不存在' }
  }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    return savedPosition || { top: 0 }
  }
})

router.afterEach((to) => {
  document.title = `${to.meta.title || '赏析'} - 中国文人画数字赏析平台`
})

export default router

import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import PainterList from '../views/PainterList.vue'
import PainterDetail from '../views/PainterDetail.vue'
import PaintingList from '../views/PaintingList.vue'
import BrushLab from '../views/BrushLab.vue'
import NotFound from '../views/NotFound.vue'

const routes = [
  { path: '/', name: 'Home', component: HomeView },
  { path: '/painters', name: 'Painters', component: PainterList },
  { path: '/painters/:id', name: 'PainterDetail', component: PainterDetail },
  { path: '/paintings', name: 'Paintings', component: PaintingList },
  { path: '/brush-lab', name: 'BrushLab', component: BrushLab },
  { path: '/:pathMatch(.*)*', name: 'NotFound', component: NotFound }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router

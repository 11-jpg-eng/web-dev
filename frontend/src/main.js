import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import lazyload from './directives/lazyload'
import './styles/variables.css'
import './styles/base.css'
import './styles/ink-theme.css'

createApp(App).use(router).directive('lazy', lazyload).mount('#app')

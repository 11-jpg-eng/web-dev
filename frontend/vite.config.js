import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const target = env.VITE_API_TARGET || 'http://localhost:3001'

  return {
    plugins: [vue()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url))
      }
    },
    server: {
      port: 5173,
      host: true,
      // 允许内网穿透的公网域名访问（cpolar 等），本地 localhost 不受影响
      allowedHosts: true,
      proxy: {
        '/api': {
          target：'http://localhost:3001',
          changeOrigin: true
        }
      }
    }
  }
})

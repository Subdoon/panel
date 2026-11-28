import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const { API_PROXY_TARGET } = loadEnv(mode, process.cwd(), 'API_')
  const proxy = { '/api': { target: API_PROXY_TARGET || 'http://127.0.0.1:8002', changeOrigin: true } }
  return {
    plugins: [vue(), tailwindcss()],
    server: { host: '127.0.0.1', port: 5175, strictPort: true, proxy },
    preview: { host: '127.0.0.1', port: 4175, strictPort: true, proxy },
  }
})

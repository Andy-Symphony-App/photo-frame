import vue from '@vitejs/plugin-vue'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiPort = env.PHOTO_FRAME_PORT || process.env.PHOTO_FRAME_PORT || '3001'
  const apiTarget = `http://127.0.0.1:${apiPort}`

  return {
    plugins: [vue()],
    build: {
      outDir: 'dist/client',
      emptyOutDir: true,
    },
    server: {
      host: true,
      port: 5173,
      proxy: {
        '/api': { target: apiTarget, changeOrigin: true },
        '/data': { target: apiTarget, changeOrigin: true },
      },
    },
  }
})

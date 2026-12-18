import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'API_')
  const apiTarget = env.API_PROXY_TARGET || 'http://127.0.0.1:8000'

  return {
    plugins: [vue()],
    server: {
      proxy: { '/api': apiTarget },
    },
    build: {
      rollupOptions: {
        input: {
          main: 'index.html',
          preview: 'preview.html',
          idea: 'idea.html',
        },
      },
    },
  }
})

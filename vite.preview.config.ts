import { defineConfig, loadEnv, mergeConfig } from 'vite'
import base from './vite.config'

export default defineConfig(config => {
  const env = loadEnv(config.mode, '.', 'API_')

  return mergeConfig(base(config), {
    server: {
      host: '::1',
      port: 5174,
      strictPort: true,
      proxy: {
        '/api': { target: env.API_PROXY_TARGET || 'http://[::1]:18090' },
      },
    },
  })
})

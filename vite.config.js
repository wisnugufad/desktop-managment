import os from 'node:os'
import path from 'node:path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { quasar, transformAssetUrls } from '@quasar/vite-plugin'
import { hybridVaultVitePlugin } from './server/viteVaultPlugin.js'

export default defineConfig(({ command }) => ({
  base: './',
  cacheDir: path.join(os.tmpdir(), 'desktop-management-vite-cache'),
  optimizeDeps: {
    include: ['vue', 'pinia', 'quasar']
  },
  build: {
    chunkSizeWarningLimit: 1600
  },
  server: {
    watch: {
      ignored: ['**/vault-data/**', '**/node_modules/**', '**/.git/**']
    }
  },
  plugins: [
    vue({
      template: { transformAssetUrls }
    }),
    quasar(),
    ...(command === 'serve' ? [hybridVaultVitePlugin()] : [])
  ]
}))

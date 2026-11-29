import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { quasar, transformAssetUrls } from '@quasar/vite-plugin'
import { hybridVaultVitePlugin } from './server/viteVaultPlugin.js'

export default defineConfig({
  cacheDir: '/tmp/desktop-management-vite-cache',
  optimizeDeps: {
    include: ['vue', 'pinia', 'quasar']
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
    hybridVaultVitePlugin()
  ]
})

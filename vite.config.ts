import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
// 使用相对路径, 支持部署在任意子路径下 (如 /ncm/)
export default defineConfig({
  base: './',
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    open: false,
  },
  build: {
    target: 'es2019',
    rollupOptions: {
      output: {
        manualChunks: {
          vue: ['vue'],
          'naive-ui': ['naive-ui'],
          axios: ['axios'],
        },
      },
    },
    chunkSizeWarningLimit: 1600,
  },
})
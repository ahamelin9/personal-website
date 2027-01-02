import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // three is 40% of what Computer loads and never changes, so it is a file of
        // its own: a push that changes a game doesn't send it to everybody again
        manualChunks: (id) => (id.includes('/node_modules/three/') ? 'three' : undefined),
      },
    },
  },
  server: {
    proxy: {
      // Planes: straight to adsb.lol, as functions/api/planes/[[path]].js does
      // once deployed, so the app needs no local backend. It must come before
      // '/api': the first match wins.
      '/api/planes': {
        target: 'https://api.adsb.lol',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/planes/, ''),
      },
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
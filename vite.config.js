import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 개발할 때: 화면은 Vite(5173), API는 wrangler(8788)가 맡아요.
// 화면에서 /api/... 를 부르면 wrangler로 넘겨줘요.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': 'http://127.0.0.1:8788' },
  },
  build: { target: 'es2018' },
})

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // sockjs-client가 Node의 `global`을 참조한다.
  define: { global: 'globalThis' },
  // 백엔드 허용 origin이 5173이므로 다른 포트로 조용히 넘어가지 않게 한다.
  server: { port: 5173, strictPort: true },
})

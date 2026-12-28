import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // O envio de fotos (api/foto.mjs) só roda na Vercel; no projeto local, usa a função publicada.
  server: { proxy: { "/api": { target: "https://torneiodosfrancas.vercel.app", changeOrigin: true } } }
})

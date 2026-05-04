import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // Expose on all network interfaces (0.0.0.0)
    port: 3000,
    allowedHosts: ['yupiterit.uz'],
    proxy: {
      '/api': {
        target: process.env.VITE_API_TARGET || 'http://backend:8000',
        changeOrigin: true,
      },
      '/ws': {
        target: process.env.VITE_WS_TARGET || 'ws://backend:8000',
        ws: true,
      },
    },
  },
})

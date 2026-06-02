import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/auth': 'http://localhost:5000',
      '/emails': 'http://localhost:5000',
      '/payments': 'http://localhost:5000',
      '/admin': 'http://localhost:5000'
    }
  }
})

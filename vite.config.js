import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/',                 // serve at site root on Ubuntu
  build: { outDir: 'dist' },
  server: { host: true, port: 5173 }
})

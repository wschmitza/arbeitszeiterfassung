import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base "./": relative Pfade, damit die App unter GitHub Pages im Unterordner läuft
export default defineConfig({
  base: './',
  plugins: [react()],
})

import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base "./": relative Pfade, damit die App unter GitHub Pages im Unterordner läuft
export default defineConfig({
  base: './',
  plugins: [react()],
  define: { __STAND__: JSON.stringify(new Date().toLocaleString('de-DE', { timeZone: 'Europe/Berlin', dateStyle: 'short', timeStyle: 'short' })) },
})

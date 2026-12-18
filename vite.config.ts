import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { seo } from './scripts/vite-seo.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), seo()],
  // Relative asset paths, so the build works under GitHub Pages' /pd3-skills-navigator/ or any other path.
  base: './',
})

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(({ command, isPreview }) => ({
  // GitHub Pages serves the site from /hungrybuseng/. Use '/' for a custom domain.
  base: command === 'build' || isPreview ? '/hungrybuseng/' : '/',
  plugins: [
    react(),
    tailwindcss(),
  ],
}))

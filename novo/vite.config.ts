import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ command }) => ({
  // Development runs from /novo.html. The production bundle is published
  // beside the legacy pages and therefore uses its own root assets folder.
  base: command === 'serve' ? '/' : '/novo-assets/',
  plugins: [react()],
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    emptyOutDir: true,
    rollupOptions: {
      input: 'novo.html',
    },
  },
}))

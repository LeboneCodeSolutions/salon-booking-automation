import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  // relative asset paths so the build works on GitHub Pages under /<repo-name>/
  base: './',
  plugins: [react()],
})

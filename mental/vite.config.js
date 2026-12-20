import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  publicDir: '../public',
  esbuild: { jsx: 'automatic' },
  build: { outDir: '../dist', emptyOutDir: true, assetsDir: 'recursos', target: 'es2020' },
})

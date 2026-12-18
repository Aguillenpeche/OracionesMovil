import { defineConfig } from 'vite'
import { enlaces, vector } from './scripts/pantallas.js'

export default defineConfig({
  base: './',
  publicDir: '../public',
  esbuild: { jsx: 'automatic' },
  plugins: [
    {
      name: 'arranque-oracion',
      transformIndexHtml: {
        order: 'post',
        handler(html) {
          return html
            .replace('<!-- PANTALLAS_IOS -->', enlaces)
            .replace('<!-- MARCA_INICIAL -->', vector)
        },
      },
    },
  ],
  build: { outDir: '../dist', emptyOutDir: true, assetsDir: 'recursos', target: 'es2020' },
})

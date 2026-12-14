import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  root: 'app',
  base: './',
  server: { fs: { allow: [resolve('..')] } },
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    assetsInlineLimit: 0,
    target: ['es2022', 'safari16'],
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/')) return 'react';
          if (id.includes('/generado/libro.json')) return 'oraciones';
        },
      },
    },
  },
});

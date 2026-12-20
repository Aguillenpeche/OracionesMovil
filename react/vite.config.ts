import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { resolve } from 'node:path';

const inicio = readFileSync('scripts/inicio.html', 'utf8');

export default defineConfig({
  plugins: [
    {
      name: 'apertura',
      transformIndexHtml: {
        order: 'post',
        handler(html) {
          // El navegador puede pintar el logotipo mientras descarga el CSS del lector.
          // La hoja sigue precediendo al contenido que necesita sus estilos.
          const estilos: string[] = [];
          return html
            .replace(/<link rel="stylesheet"[^>]*>/g, (link) => {
              estilos.push(link);
              return link.replace('rel="stylesheet"', 'rel="preload" as="style"');
            })
            .replace('<!-- inicio -->', inicio)
            .replace('<!-- estilos-lector -->', estilos.join('\n'));
        },
      },
    },
  ],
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

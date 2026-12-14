import { defineConfig } from 'vite';
import pantallas from './scripts/pantallas.json';
import { resolve } from 'node:path';


// iOS elige la imagen por tamaño en puntos, escala y orientación.
// El fondo usa el mismo archivo hasta el primer render de React.
const imagenes = pantallas.flatMap(([ancho, alto, escala]) =>
  ['portrait', 'landscape'].map((orientacion) => {
    const [w, h] = orientacion === 'portrait' ? [ancho, alto] : [alto, ancho];
    const media = `screen and (device-width:${ancho}px) and (device-height:${alto}px) and (-webkit-device-pixel-ratio:${escala}) and (orientation:${orientacion})`;
    const imagen = `arranque-blanco-${w * escala}x${h * escala}.png`;
    return { media, imagen };
  }),
);
export default defineConfig({
  plugins: [
    {
      name: 'arranque-ios',
      transformIndexHtml(html) {
        const enlaces = imagenes.map(({ media, imagen }) =>
          `<link rel="apple-touch-startup-image" media="${media}" href="${imagen}">`,
        );
        const fondos = imagenes.map(({ media, imagen }) =>
          `@media ${media}{body:has(> #app:empty){background:#fff url("${imagen}") center/cover no-repeat}}`,
        );
        return html.replace('<!-- arranque-ios -->',
          enlaces.join('\n') + '\n<style>html.blanco{background:#fff}' + fondos.join('\n') + '</style>',
        );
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

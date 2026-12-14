// GitHub Pages sirve gh-pages directamente. Solo se actualiza la salida
// comprobada de Vite en esta subcarpeta, nunca la portada de la raíz.
import { readdirSync, mkdirSync, copyFileSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
const assets = readdirSync('dist/assets');
mkdirSync('assets', { recursive: true });
for (const f of assets) copyFileSync(join('dist/assets', f), join('assets', f));
for (const file of readdirSync('dist', { withFileTypes: true })) {
  if (
    file.isFile() &&
    /^(?:index\.html|iphone\.html|iphone\.webmanifest|sw\.js|manifest\.webmanifest|libro\.svg|(?:arranque-|icono-oraciones2-|iphone-)[\w-]+\.png)$/.test(
      file.name,
    )
  )
    copyFileSync(join('dist', file.name), file.name);
}
for (const f of readdirSync('assets')) {
  if (
    /^(?:index|manrope|signos|react|oraciones)-[\w-]+\.(?:css|js|woff2?)$/.test(f) &&
    !assets.includes(f)
  )
    unlinkSync(join('assets', f));
}
console.log('Libro de oraciones preparado en react/.');

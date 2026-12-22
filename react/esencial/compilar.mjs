// Desde react, ejecutar node esencial/compilar.mjs. Solo publica dentro de la prueba.
import { arranqueEsencial } from './menus/Arranque.mjs';
import { build } from 'vite';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync, copyFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

const ejecutar = (...args) => execFileSync(process.execPath, args, { stdio: 'inherit' });
ejecutar('scripts/libro.mjs');
ejecutar('node_modules/typescript/bin/tsc', '--project', 'esencial/tsconfig.json');
const dir = resolve('pruebas/esencial');
const nombre = 'Oraciones Esencial';
const meta = '#eaf5ff';
// El mismo tema se aplica antes de pintar la página y mientras aparece el libro.
const inicio = readFileSync('scripts/inicio.html', 'utf8');
const desde = inicio.indexOf('  let tema;');
const hasta = inicio.indexOf('  inicio.hidden = false;', desde);
if (desde < 0 || hasta < 0) throw Error('Revisar el inicio del libro');
const temaInicial = inicio.slice(desde, hasta)
  .replace('inicio.dataset.aspecto = fondo;', `html.className = fondo + ' just';
    html.dataset.fondoInicial = fondo;
    document.querySelector('meta[name=color-scheme]').content = fondo === 'noche' ? 'dark' : 'light';`)
  .replace(/if \(meta\) meta.content = [^;]+;/, "if (meta) meta.content = getComputedStyle(html).getPropertyValue('--cielo').trim();")
  .replace("  sistema.addEventListener('change', pintar);", '');
const apertura = (inicio.slice(0, desde) +
  '  inicio.dataset.aspecto = html.dataset.fondoInicial;\n  delete html.dataset.fondoInicial;\n' +
  inicio.slice(hasta)).replace("    sistema.removeEventListener('change', pintar);", '');
await build({
  plugins: [arranqueEsencial({
    blanco: ['#eaf5ff', '#fff'], claro: ['#f7f3eb', '#faf6ef'], noche: ['#111e33', '#0e151f'],
  }), {
    name: 'oraciones-esencial',
    enforce: 'pre',
    resolveId(source, importer) {
      if (source === './transiciones' && importer === resolve('app/navegacion.ts'))
        return resolve('esencial/transiciones.ts');
    },
    load(id) {
      if (id !== resolve('package.json')) return;
      const pkg = JSON.parse(readFileSync(id, 'utf8'));
      pkg.version += '-esencial.11';
      return JSON.stringify(pkg);
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html.replace('./main.tsx', '../esencial/main.tsx')
          .replace('<!-- inicio -->', () => apertura)
          .replace('<head>', '<head>\n<meta name="robots" content="noindex,nofollow">')
          .replace('name="apple-mobile-web-app-title" content="Oraciones"', 'name="apple-mobile-web-app-title" content="' + nombre + '"')
          .replace('name="theme-color" content="#ffffff"', 'name="theme-color" content="' + meta + '"')
          .replace('background-color: var(--paper, #fff);', 'background-color: var(--cielo, #fff);')
          .replace('<title>Libro de oraciones</title>', '<title>' + nombre + '</title>');
      },
    },
  }, {
    name: 'tema-inicial-oraciones', enforce: 'post',
    transformIndexHtml: { order: 'post', handler(html) {
      return html.replace('</head>', '<script>(()=>{const html=document.documentElement;\n' + temaInicial + '})();</script>\n</head>');
    } },
  }],
  build: { outDir: dir, emptyOutDir: true, copyPublicDir: false },
});
for (const size of ['180','192','512','maskable-512']) {
  const icono = 'azul-' + size + '.png';
  copyFileSync(icono, dir + '/' + icono);
}
const manifest = JSON.parse(readFileSync('app/public/manifest.webmanifest','utf8'));
Object.assign(manifest, { name: nombre, short_name: nombre, theme_color: meta });
writeFileSync(dir+'/manifest.webmanifest', JSON.stringify(manifest,null,2)+'\n');
const files = readdirSync(dir,{recursive:true,withFileTypes:true})
  .filter(f=>f.isFile())
  .map(f=>(f.parentPath+'/'+f.name).slice(dir.length+1).replaceAll('\\','/')).sort();
const sw = readFileSync('scripts/sw.js','utf8');
const sha = createHash('sha256').update(sw);
for (const path of files) sha.update(path).update(readFileSync(dir+'/'+path));
writeFileSync(dir+'/sw.js',sw
  .replace('__HASH__',sha.digest('hex').slice(0,16))
  .replace('__FILES__',JSON.stringify(files.map(f=>f==='index.html'?'./':f))));

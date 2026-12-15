// Un único original para los textos del libro, el índice, los iconos y las tipografías.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, readdirSync } from 'node:fs';
import { parseHTML } from 'linkedom';
import { makeCatalogue } from '../../oraciones.js';

const source = readFileSync('../index.html', 'utf8');
const { document } = parseHTML(source);
const all = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const one = (sel, root = document) => root.querySelector(sel);
const path = (selector) => one(selector + ' path').getAttribute('d');
const href = (link) => link.getAttribute('href').replace(/^#/, '');
const row = (link) => ({
  title: one('.t', link).firstChild.textContent.trim(),
  hint: one('small', link)?.textContent.trim() || '',
  href: href(link),
});

mkdirSync('app/generado', { recursive: true });
mkdirSync('app/public', { recursive: true });
for (const f of readdirSync('..').filter(
  (f) => /^icono-oraciones2-.+\.png$/.test(f) || f === 'libro.svg',
))
  copyFileSync('../' + f, 'app/public/' + f);
for (const f of readdirSync('.').filter((f) => /^(?:arranque-blanco-\d+x\d+|iphone-(?:180|192|512|maskable-512))\.png$/.test(f)))
  copyFileSync(f, 'app/public/' + f);
const manifest = JSON.parse(readFileSync('../manifest.webmanifest', 'utf8'));
Object.assign(manifest, {
  name: 'Libro de oraciones',
  theme_color: '#ffffff',
  background_color: '#ffffff',
  short_name: 'Oraciones',
  id: './',
  start_url: './',
  scope: './',
  // Icono blanco, a juego con la pantalla de arranque.
  icons: [
    { src: 'iphone-192.png', sizes: '192x192', type: 'image/png' },
    { src: 'iphone-512.png', sizes: '512x512', type: 'image/png' },
    { src: 'iphone-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
});
writeFileSync('app/public/manifest.webmanifest', JSON.stringify(manifest, null, 2) + '\n');
writeFileSync(
  'app/index.html',
  `<!doctype html>
<html lang="es" class="blanco just">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,minimum-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<title>Libro de oraciones</title>
<meta name="color-scheme" content="light">
<meta name="theme-color" content="#ffffff">
<link rel="manifest" href="./manifest.webmanifest">
<link rel="apple-touch-icon" sizes="180x180" href="./iphone-180.png">
<link rel="icon" href="./iphone-192.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Oraciones">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<!-- arranque-ios -->
    <style>
      /* Color estable en la app instalada, sin ocupar espacio en la cabecera. */
      .color-estado-dialogo { display: none; }
      @supports (-webkit-touch-callout: none) and (-webkit-background-clip: text) {
        @media (display-mode: standalone) {
          .color-estado-dialogo,
          #color-estado {
            display: block;
            position: fixed;
            inset: 0 0 auto;
            height: 12px;
            z-index: 22;
            pointer-events: none;
            background-color: var(--paper, #fff);
            -webkit-background-clip: text;
            background-clip: text;
          }
        }
      }
    </style>
</head>
<body class="home">
<div id="color-estado" aria-hidden="true"></div>
<div id="app"><!-- inicio --></div>
<!-- estilos-lector -->
${one('#icons').outerHTML}
<script type="module" src="./main.tsx"></script>
</body></html>`,
);

// El catálogo que usa la edición móvil identifica cada oración y agrupa sus versículos.
// Se ejecuta al compilar. El navegador recibe datos y componentes, sin el HTML del libro.
globalThis.document = document;
const groups = makeCatalogue();
delete globalThis.document;
const catalogue = groups.map(({ key, chapter, title, href, heading, blocks, words, name }, id) => {
  heading.setAttribute('data-entry', id);
  const baseId = heading.id || key;
  blocks.forEach((b, i) => {
    b.setAttribute('data-block', id);
    if (!b.id) b.id = baseId + '-p' + i;
  });
  return { key, chapter, title, href, words, name };
});
const tags = new Set(
  'div header p h1 nav ol ul li a section h2 h3 span small details summary br i b'.split(' '),
);
const allowed = new Set('aria-label role id href lang data-entry data-block'.split(' '));
function element(n) {
  if (n.nodeType === 3) return n.nodeValue;
  if (n.nodeType !== 1) return null;
  if (n.matches('button.fav')) return ['star', { 'data-k': n.dataset.k, 'data-t': n.dataset.t }, []];
  const tag = n.localName;
  if (!tags.has(tag)) throw Error('Elemento no reconocido en el libro ' + tag);
  const attrs = {};
  for (const a of n.attributes) {
    if (a.name === 'class') attrs.className = a.value;
    else if (a.name === 'style' && /^color:#[a-f0-9]{6}$/i.test(a.value))
      attrs.style = { color: a.value.slice(6) };
    else if (allowed.has(a.name)) {
      if (a.name === 'href' && !/^#[a-z0-9/-]+$/i.test(a.value))
        throw Error('Destino desconocido ' + a.value);
      attrs[a.name] = a.value;
    } else throw Error('Atributo desconocido ' + a.name);
  }
  return [
    tag,
    attrs,
    Array.from(n.childNodes)
      .map(element)
      .filter((x) => x != null),
  ];
}
const chapters = {};
for (const el of all('.k-or'))
  chapters[el.closest('.pg').dataset.key] = { title: one('h1', el).textContent, body: element(el) };
const index = all('#azi h3').map((e) => ({
  letter: e.textContent,
  id: e.id,
  items: all('a', e.nextElementSibling).map((a) => ({
    href: href(a),
    title: one('.t', a).textContent,
    italic: a.classList.contains('q'),
  })),
}));
const home = all('#p-index .list a.row').map((link) => ({
  ...row(link),
  number: one('.n', link)?.textContent || '',
}));
const rosary = all('#p-rosario .list a.row').map(row);
const mysteries = all('#p-c10 ol.myst').map((list) =>
  all('li', list).map((li) => ({
    title: one('.t', li).textContent,
    reference: one('.ml', li).textContent,
    fruit: one('.fr', li).textContent.replace(/^Fruto\s*/, ''),
  })),
);
const ending =
  'c10/' + all('#p-c10 p').find((p) => p.textContent.startsWith('Al terminar todos los misterios')).id;
const tabs = all('.tabs a').map((a) => ({
  href: href(a),
  title: one('span', a).textContent,
  d: one('path', a).getAttribute('d'),
}));
const icons = { focus: path('#focus'), rosary: path('#t-ros'), angelus: path('#t-ang') };
writeFileSync(
  'app/generado/libro.json',
  JSON.stringify({ chapters, catalogue, index, home, rosary, tabs, icons, mysteries, ending }),
);
console.log(
  'Libro preparado · %d capítulos · %d entradas · %d accesos alfabéticos',
  Object.keys(chapters).length,
  catalogue.length,
  index.reduce((n, x) => n + x.items.length, 0),
);

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { relative, join, sep } from 'node:path';
import { parseHTML } from 'linkedom';

const dir = 'pruebas/esencial/';
const leer = archivo => readFileSync(dir + archivo, 'utf8');
const { document } = parseHTML(leer('index.html'));
const manifest = JSON.parse(leer('manifest.webmanifest'));
const sw = leer('sw.js');

test('La aplicación instalada abre la prueba y todos sus accesos quedan dentro de ella', () => {
  const base = new URL('https://example.org/OracionesMovil/react/pruebas/esencial/');
  assert.equal(document.title, manifest.name);
  assert.equal(document.querySelector('link[rel="manifest"]').getAttribute('href'), './manifest.webmanifest');
  for (const ruta of [manifest.id, manifest.scope, manifest.start_url, ...manifest.shortcuts.map(s => s.url)]) {
    const url = new URL(ruta, base);
    url.hash = '';
    assert.equal(url.href, base.href);
  }
  assert.ok(sw.includes('self.registration.scope'));
});

test('La caché de la prueba incluye la portada, sus recursos, fuentes e iconos', () => {
  const ficheros = JSON.parse(sw.match(/^const files = (.*);$/m)[1]);
  const reales = readdirSync(dir, {recursive:true,withFileTypes:true})
    .filter(f => f.isFile() && f.name !== 'sw.js')
    .map(f => relative(dir, join(f.parentPath, f.name)).split(sep).join('/'))
    .map(p => p === 'index.html' ? './' : p);
  assert.deepEqual(ficheros.slice().sort(), reales.sort());
  const enlaces = [...document.querySelectorAll('script[src],link[href]')]
    .map(n => n.getAttribute('src') || n.getAttribute('href')).filter(Boolean);
  for (const ruta of [...enlaces, ...manifest.icons.map(i => i.src)]) {
    assert.ok(ficheros.includes(ruta.replace(/^\.\//,'')), ruta);
  }
});

test('Los textos usados por la prueba son los del libro publicado', () => {
  const archivo = readdirSync(dir+'assets').find(f => /^oraciones-.*\.js$/.test(f));
  assert.ok(archivo);
  assert.ok(readFileSync(dir+'assets/'+archivo).equals(readFileSync('assets/'+archivo)));
  assert.match(leer('index.html'),new RegExp('assets/'+archivo));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { parseHTML } from 'linkedom';
import { daily, matches } from '../../oraciones.js';
import { configurarGestos } from '../../gestos.js';
import { createPlayer, speechSession } from '../app/voz.js';
import { normalize, previous, keep, combine, startDay } from '../app/datos.ts';

const { document } = parseHTML(readFileSync('../index.html', 'utf8'));
const book = JSON.parse(readFileSync('app/generado/libro.json', 'utf8'));
const value = (x) => (typeof x === 'string' ? x : x[2].map(value).join(''));
const keys = new Set(book.catalogue.map((e) => e.href));
test('Los 16 capítulos y los textos en latín conservan las palabras del libro', () => {
  assert.equal(Object.keys(book.chapters).length, 16);
  for (const [key, chapter] of Object.entries(book.chapters)) {
    assert.equal(value(chapter.body), document.querySelector('#p-' + key + ' .k-or').textContent, key);
  }
  assert.equal(keys.size, 108);
  assert.equal(book.catalogue.length, 108);
});
test('Las estrellas, índices, accesos al Rosario y enlaces internos tienen destino', () => {
  const ids = new Map(),
    links = [
      ...book.home,
      ...book.rosary,
      ...book.index.flatMap((x) => x.items),
      ...book.catalogue,
      ...book.tabs,
    ].map((link) => link.href);
  const stars = [];
  for (const [key, chapter] of Object.entries(book.chapters)) {
    function walk(n) {
      if (typeof n === 'string') return;
      const [tag, a, items] = n;
      if (tag === 'star') stars.push(a['data-k']);
      if (a.href) links.push(a.href.slice(1));
      if (a.id) {
        assert(!ids.has(a.id), a.id);
        ids.set(a.id, key);
      }
      items.forEach(walk);
    }
    walk(chapter.body);
  }
  assert.deepEqual(
    stars,
    Array.from(document.querySelectorAll('.fav'), (n) => n.dataset.k),
  );
  assert.equal(stars.length, 93);
  assert.equal(book.index.flatMap((x) => x.items).length, 133);
  for (const h of stars) assert(keys.has(h), h);
  const pages = new Set([...book.tabs.map((t) => t.href), ...Object.keys(book.chapters)]);
  for (const path of [...links, book.ending]) {
    const [key, anchor] = path.split('/');
    assert(pages.has(key), path);
    if (anchor) assert.equal(ids.get(anchor), key, path);
  }
  assert.equal(book.mysteries.length, 4);
  for (const mysteries of book.mysteries) assert.equal(mysteries.length, 5);
});
test('El buscador ordena por título, encuentra frases y admite omitir las tildes', () => {
  const first = (q) => matches(book.catalogue, q)[0].entry;
  assert.equal(first('ave maria').href, 'c01/c01-h3');
  assert.equal(first('invocación al espíritu santo').href, first('invocacion al espiritu santo').href);
  assert(matches(book.catalogue, 'llena eres de gracia').some((x) => x.entry.href === 'c01/c01-h3'));
  assert.equal(matches(book.catalogue, 'xyzabccc').length, 0);
});
test('El Rosario sigue el día de la semana y el Regina Caeli se ofrece de Pascua a Pentecostés', () => {
  const expected = [1, 3, 4, 2, 3, 1, 4];
  expected.forEach((g, i) => assert.equal(daily('2026-12-' + (14 + i)).anchor, 'c10/c10-h' + g));
  for (const [day, paschal] of [
    ['2026-04-04', false],
    ['2026-04-05', true],
    ['2026-05-24', true],
    ['2026-05-25', false],
  ])
    assert.equal(daily(day).paschal, paschal);
});
test('La copia local no duplica ni modifica las intenciones o las favoritas anteriores', (t) => {
  const old = 'oraciones-movil-1:/OracionesMovil/:',
    day = '2026-12-14';
  const initial = new Map([
    [old + 'intenciones', JSON.stringify([{ id: 'uno', n: 'Persona de prueba', i: 'Una intención' }])],
    [old + 'favoritas', JSON.stringify(['c01/c01-h2', 'inexistente'])],
    [old + 'hoy', JSON.stringify({ day, ids: ['uno', 'uno', 'otra'] })],
    ['or-favs', JSON.stringify([{ k: 'c01/c01-h2' }, { k: 'c01/c01-h3' }])],
    ['or-intenc', JSON.stringify([{ n: 'Persona de prueba', i: 'Una intención', id: 10 }])],
  ]);
  const storage = new Map(initial);
  globalThis.location = new URL('https://ejemplo.test/OracionesMovil/react/#intenciones');
  globalThis.localStorage = {
    getItem: (k) => storage.get(k) ?? null,
    setItem: (k, v) => storage.set(k, v),
  };
  t.after(() => {
    delete globalThis.location;
    delete globalThis.localStorage;
  });
  const source = previous(day, keys);
  const data = combine(normalize({}, day, keys), source);
  assert.equal(data.intentions.length, 1);
  assert.deepEqual(data.done, [data.intentions[0].id]);
  assert.equal(data.favorites.length, 2);
  assert.deepEqual(combine(data, source), data);
  const tomorrow = startDay(data, '2026-12-15');
  assert.deepEqual(tomorrow.done, []);
  assert.deepEqual(tomorrow.intentions, data.intentions);
  assert.equal(keep('datos', data), true);
  assert.equal(storage.size, initial.size + 1);
  for (const [k, v] of initial) assert.equal(storage.get(k), v);
});
test('El móvil puede desplazar la página sin ampliar ni seleccionar los menús', () => {
  const win = new EventTarget();
  configurarGestos(win);
  for (const [type, count, allow] of [
    ['touchstart', 1, true],
    ['touchmove', 2, false],
    ['gesturestart', 2, false],
    ['selectstart', 1, false],
    ['click', 1, true],
  ]) {
    const e = new Event(type, { cancelable: true });
    e.touches = Array(count);
    assert.equal(win.dispatchEvent(e), allow);
  }
  win.tagName = 'INPUT';
  assert.equal(win.dispatchEvent(new Event('selectstart', { cancelable: true })), true);
});
test('En iPhone las dos frases se envían juntas y con la misma voz', (t) => {
  const selected = { name: 'Voz A', voiceURI: 'voz-a', lang: 'es-ES' },
    sent = [];
  class Phrase {
    constructor(text) {
      this.text = text;
    }
  }
  const synth = { getVoices: () => [selected], speak: (x) => sent.push(x), resume() {}, cancel() {} };
  globalThis.window = { speechSynthesis: synth, SpeechSynthesisUtterance: Phrase };
  t.after(() => delete globalThis.window);
  const player = createPlayer({
    preferences: () => ({ voice: 'voz-a', rate: 1 }),
    continuous: true,
    previewStatus: () => {},
  });
  player.testVoice();
  assert.equal(sent.length, 1);
  assert.equal(sent[0].voice, selected);
  assert.equal(sent[0].text, 'El Señor esté con vosotros. Y con tu espíritu.');
  assert.equal(speechSession(synth, 'no-descargada', Phrase), null);
});

test('El manifiesto y la caché se limitan a esta edición, también sin conexión', async () => {
  const manifest = JSON.parse(readFileSync('dist/manifest.webmanifest', 'utf8'));
  assert.equal(manifest.name, 'Libro de oraciones');
  assert.equal(manifest.short_name, 'Oraciones');
  assert.equal(manifest.id, './');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.start_url, './');
  const scope = 'https://ejemplo.test/OracionesMovil/react/';
  const events = {},
    cached = new Set(),
    deleted = [];
  const cache = {
    addAll: (requests) =>
      requests.forEach((req) => {
        assert(req.url.startsWith(scope));
        const file = req.url.slice(scope.length) || 'index.html';
        assert(existsSync('dist/' + file), file);
        cached.add(req.url);
      }),
    keys: () => Array.from(cached, (url) => new Request(url)),
    match: (url) => (cached.has(url) ? 'local' : null),
    put: (url) => assert.equal(url, scope + '__version-local__'),
  };
  const self = {
    registration: { scope },
    clients: { claim() {} },
    skipWaiting() {},
    addEventListener: (k, fn) => (events[k] = fn),
  };
  const old = 'oraciones-react:' + scope + ':old';
  const caches = {
    open: () => cache,
    keys: () => [old, 'oraciones-movil:original', 'misal-movil:prueba', 'cesta-clara'],
    delete: (key) => deleted.push(key),
  };
  runInNewContext(readFileSync('dist/sw.js', 'utf8'), { URL, Request, Response, self, caches });
  let pending;
  const waitUntil = (p) => (pending = p);
  events.install({ waitUntil });
  await pending;
  events.activate({ waitUntil });
  await pending;
  assert.deepEqual(deleted, [old]);
  assert(cached.has(scope));
  const html = readFileSync('dist/index.html', 'utf8');
  assert.match(html, /name="apple-mobile-web-app-title" content="Oraciones"/);
  for (const m of html.matchAll(/(?:src|href)="\.\/(assets\/[^"]+)"/g))
    assert(cached.has(scope + m[1]), m[1]);
  for (const f of ['', 'index.html', 'manifest.webmanifest', 'icono-oraciones2-192.png']) {
    let reply;
    events.fetch({ request: new Request(scope + f), respondWith: (v) => (reply = v) });
    assert.equal(await reply, 'local');
  }
  events.fetch({
    request: new Request(scope + '../index.html'),
    respondWith: () => assert.fail('La portada pertenece a otra aplicación'),
  });
});

test('La aplicación original respeta la caché y la navegación de esta edición', async () => {
  const events = {},
    deleted = [];
  const scope = 'https://ejemplo.test/OracionesMovil/';
  const self = {
    registration: { scope },
    clients: { claim() {} },
    addEventListener: (k, fn) => (events[k] = fn),
  };
  const caches = {
    keys: async () => [
      'oraciones-movil:https://ejemplo.test/OracionesMovil/:anterior',
      'oraciones-react:ejemplo',
      'cesta-clara',
    ],
    delete: (k) => deleted.push(k),
  };
  runInNewContext(readFileSync('../sw.js', 'utf8'), { self, caches, URL, location: new URL(scope) });
  let pending;
  events.activate({ waitUntil: (p) => (pending = p) });
  await pending;
  assert.deepEqual(deleted, ['oraciones-movil:https://ejemplo.test/OracionesMovil/:anterior']);
  for (const path of ['react/', 'react/assets/app.js', 'react/manifest.webmanifest']) {
    events.fetch({
      request: new Request(scope + path),
      respondWith: () => assert.fail('La app original capturó ' + path),
    });
  }
});

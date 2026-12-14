// Ejecutar con node --test pruebas.mjs desde la raíz del proyecto.
import { configurarGestos } from './gestos.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createMotion } from './movimiento.js';
import { createPlayer, SCREEN_READER } from './voz.js';
import { runInNewContext } from 'node:vm';
import { daily, matches } from './oraciones.js';
import { fold } from './utilidades.js';

const file = (path) => readFileSync(new URL(path, import.meta.url));
const html = file('index.html').toString();
const sha = (data) => createHash('sha256').update(data).digest('hex');
test('El iPhone usa la barra de estado normal y la cabecera se pinta desde el inicio', () => {
  const head = html.slice(0, html.indexOf('</head>'));
  const tags =
    head.match(
      /<meta\b[^>]*name="apple-mobile-web-app-status-bar-style"[^>]*>/gi,
    ) || [];
  assert.equal(tags.length, 1);
  assert.match(tags[0], /content="default"/);
  assert.match(head, /name="viewport"[^>]+viewport-fit=cover/);
  assert.match(html, /<header id="barra" class="bar">/);
  const css = file('lector.css').toString() + file('movil.css').toString();
  const barRules = [...css.matchAll(/(?:^|\n)\s*\.bar\s*\{([^}]*)\}/g)]
    .map((m) => m[1])
    .join(' ');
  assert.match(barRules, /position:\s*fixed/);
  assert.match(barRules, /background-color:\s*var\(--paper\)/);
  assert.doesNotMatch(barRules, /(?:filter|mask-image)\s*:/);
});

test('El texto y los marcadores de los 16 capítulos coinciden con la edición original', () => {
  const text = html.slice(
    html.indexOf('<section class="pg " id="p-c01"'),
    html.indexOf('<section class="pg " id="p-rosario"'),
  );
  assert.equal(
    sha(text),
    'e61cf56ca524fed91cf038e33bb1029ef6e2b39057192a95e24654dbabd5b930',
  );
  for (const [selector, count] of [
    ['k-or', 16],
    ['station', 14],
    ['fav', 93],
    ['latin', 21],
  ])
    assert.equal(
      text.split('class="' + selector + '"').length - 1,
      count,
      selector,
    );
});
test('Las rutas de los capítulos y del índice llevan a elementos existentes', () => {
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  const routes = new Set(
    [...html.matchAll(/data-key="([^"]+)"/g)].map((m) => m[1]),
  );
  assert.equal(routes.size, 21);
  for (const [, p, a] of html.matchAll(
    /<a [^>]*href="#([^"/]+)(?:\/([^"]+))?"/g,
  )) {
    if (p === 'contenido') continue;
    assert(routes.has(p), p);
    if (a) assert(ids.includes(a), p + '/' + a);
  }
  for (const [, id] of html.matchAll(/<use href="#([^"]+)"/g))
    assert(ids.includes(id), id);
});
test('La PWA conserva los accesos del teléfono y usa recursos incluidos en el repositorio', () => {
  for (const [, asset] of html
    .slice(0, html.indexOf('</head>'))
    .matchAll(/(?:href|src)="([^"]+)"/g))
    assert(file(asset).length, asset);
  const manifest = JSON.parse(file('manifest.webmanifest'));
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.shortcuts.length, 4);
  for (const icon of manifest.icons) assert(file(icon.src).length);
  assert.match(file('movil.css').toString(), /touch-action:\s*pan-x pan-y/);
});
test('El Rosario sigue el día local y Regina Caeli se muestra de Pascua a Pentecostés', () => {
  for (const [i, n] of [1, 3, 4, 2, 3, 1, 4].entries())
    assert.equal(daily('2026-12-' + (14 + i)).anchor, 'c10/c10-h' + n);
  for (const k of ['2026-04-04', '2026-05-25', '2027-03-27', '2027-05-17'])
    assert.equal(daily(k).paschal, false, k);
  for (const k of ['2026-04-05', '2026-05-24', '2027-03-28', '2027-05-16'])
    assert.equal(daily(k).paschal, true, k);
});
test('La búsqueda acepta tildes, saltos y palabras en distinto orden y prioriza los títulos', () => {
  const a = { name: 'oracion', words: fold('Oración, Ave María') };
  const b = {
    name: fold('Ave María'),
    words: fold('Ave María. Llena eres de gra\u00adcia.'),
  };
  assert.equal(matches([a, b], 'Ave maria')[0].entry, b);
  assert.equal(matches([a, b], '  GRACIA   llena ')[0].entry, b);
  assert.equal(matches([a, b], 'inexistente').length, 0);
});
test('Arranque sin red, módulos disponibles y aislamiento de las demás aplicaciones', async () => {
  const base = 'https://aguillenpeche.github.io/OracionesMovil/';
  const data = new Map(),
    stores = new Map(),
    handlers = {};
  const storage = {
    addAll: async (requests) => {
      for (const r of requests) {
        const path = new URL(r.url).pathname.split('/').pop() || 'index.html';
        data.set(r.url, file(path));
      }
    },
    match: async (href) => data.get(href),
    keys: async () => [...data.keys()].map((url) => ({ url })),
  };
  const caches = {
    open: async (n) => {
      stores.set(n, storage);
      return storage;
    },
    keys: async () => Array.from(stores.keys()),
    delete: async (n) => stores.delete(n),
  };
  stores.set('otra-app', {});
  stores.set('oraciones-movil:' + base + ':anterior', {});
  const self = {
    registration: { scope: base },
    skipWaiting: async () => {},
    addEventListener: (name, fn) => (handlers[name] = fn),
    clients: { claim: async () => {} },
  };
  runInNewContext(file('sw.js').toString(), {
    Request,
    URL,
    caches,
    self,
    fetch: () => {
      throw Error('Sin conexión');
    },
  });
  let task;
  for (const name of ['install', 'activate']) {
    handlers[name]({ waitUntil: (p) => (task = p) });
    await task;
  }
  assert(stores.has('otra-app'));
  assert.equal(stores.size, 2);
  for (const path of [
    base,
    base + 'index.html',
    base + '?inicio',
    ...data.keys(),
  ]) {
    let got;
    handlers.fetch({
      request: new Request(path),
      respondWith: (p) => (got = p),
    });
    const bytes = await got;
    assert(bytes?.length > 0, path);
    if (path.endsWith('.js'))
      for (const [, dep] of bytes
        .toString()
        .matchAll(/from ['"](\.\/.+?\.js)['"]/g))
        assert(data.has(new URL(dep, base).href), dep);
  }
  for (const asset of ['libro.js', 'manrope.woff2', 'signos.woff'])
    assert(data.has(base + asset), asset);
  for (const path of [
    'https://aguillenpeche.github.io/Cesta-compra/',
    'https://aguillenpeche.github.io/Oraciones/index.html',
  ])
    handlers.fetch({
      request: new Request(path),
      respondWith: () => assert.fail('Fuera de alcance'),
    });
});

function reader() {
  let reduced = false,
    callback,
    id = 0,
    fadeCount = 0,
    arrivals = 0;
  const events = {};
  const selection = {
    isCollapsed: false,
    removeAllRanges() {
      this.isCollapsed = true;
    },
  };
  const page = {
    animate() {
      fadeCount++;
      return { cancel() {} };
    },
  };
  const view = {
    document: { documentElement: { scrollHeight: 5000 } },
    innerHeight: 800,
    scrollY: 100,
    getSelection: () => selection,
    matchMedia: () => ({ matches: reduced }),
    performance: { now: () => 0 },
    scrollTo(x, y) {
      this.scrollY = y;
    },
    requestAnimationFrame(fn) {
      callback = fn;
      return id++;
    },
    cancelAnimationFrame() {
      callback = null;
    },
    addEventListener(type, fn) {
      events[type] = fn;
    },
  };
  return {
    motion: createMotion(
      view,
      () => page,
      () => arrivals++,
    ),
    view,
    events,
    selection,
    tick: (time) => callback?.(time),
    reduce: () => {
      reduced = true;
    },
    fades: () => fadeCount,
    arrivals: () => arrivals,
  };
}
test('El salto corto es gradual, llega al destino y admite interrupciones táctiles', () => {
  const r = reader();
  r.motion.move(600, true);
  assert(r.motion.moving());
  r.tick(145);
  assert.equal(r.view.scrollY, 350);
  r.tick(290);
  assert.equal(r.view.scrollY, 600);
  assert.equal(r.arrivals(), 1);
  assert(!r.motion.moving());
  r.motion.move(120, true);
  r.tick(90);
  const position = r.view.scrollY;
  r.events.touchstart();
  r.tick(310);
  assert.equal(r.view.scrollY, position);
  assert(!r.motion.moving());
  assert.equal(r.arrivals(), 1);
});
test('Un salto largo no recorre capítulos y respeta la reducción de movimiento', () => {
  const r = reader();
  r.motion.move(9000, true);
  assert.equal(r.view.scrollY, 4200);
  assert.equal(r.fades(), 1);
  assert(!r.motion.moving());
  r.reduce();
  r.motion.move(-100, true);
  r.motion.move(330, true);
  assert.equal(r.view.scrollY, 330);
  assert.equal(r.fades(), 1);
  assert(!r.motion.moving());
});
test('Al navegar se limpia la selección y se conservan los textos del índice', () => {
  const r = reader();
  r.motion.clearSelection();
  assert(r.selection.isCollapsed);
  assert(html.includes('Por capítulos'));
  assert.doesNotMatch(
    file('libro.js').toString(),
    /classList\.add\(['"]highlight['"]/,
  );
});

// El teléfono puede entregar la lista de voces después de la primera frase.
function fakePlayer(t, id = '', continuous = false) {
  const output = [],
    messages = [],
    screens = [],
    statuses = [];
  const prefs = { voice: id, rate: 1 };
  const synth = {
    voices: [],
    getVoices() {
      return this.voices;
    },
    speak(s) {
      output.push(s);
    },
    cancel() {
      output.at(-1)?.onerror?.({ error: 'canceled' });
    },
    pause() {
      this.paused = true;
    },
    resume() {
      this.paused = false;
    },
  };
  class Utterance {
    constructor(text) {
      this.text = text;
    }
  }
  const slots = {
    player: { replaceChildren() {} },
    barra: { offsetHeight: 55 },
    listen: {},
  };
  const texts = [
    'El Señor esté con vosotros.',
    'Y con tu espíritu.',
    'Levantemos el corazón.',
  ];
  const nodes = texts.map((textContent) => {
    const classes = new Set();
    return {
      textContent,
      getClientRects: () => [{}],
      getBoundingClientRect: () => ({ top: 200, bottom: 260 }),
      classList: {
        contains: (k) => classes.has(k),
        add: (k) => classes.add(k),
        remove: (k) => classes.delete(k),
      },
    };
  });
  const doc = {
    querySelectorAll: () => nodes,
    querySelector: () => nodes.find((n) => n.classList.contains('speaking')),
    getElementById: (k) => slots[k],
  };
  const globals = {
    window: { speechSynthesis: synth, SpeechSynthesisUtterance: Utterance },
    SpeechSynthesisUtterance: Utterance,
    document: doc,
    innerHeight: 850,
  };
  for (const [key, value] of Object.entries(globals)) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => {
      if (old) Object.defineProperty(globalThis, key, old);
      else delete globalThis[key];
    });
  }
  const player = createPlayer({
    continuous,
    notice: (s) => messages.push(s),
    preferences: () => prefs,
    currentPage: () => doc,
    prayerBlocks: () => nodes,
    scrollInto: () => {},
    showScreen: (text, sample) => screens.push({ text, sample }),
    previewStatus: (playing, error) => statuses.push({ playing, error }),
  });
  return { player, synth, output, messages, screens, statuses, texts, nodes };
}
const firstLocal = {
  name: 'Local',
  lang: 'es-ES',
  voiceURI: 'local',
  localService: true,
};
const chosenVoice = {
  name: 'Voz elegida',
  lang: 'es-ES',
  voiceURI: 'elegida',
  localService: true,
};

test('Voz del teléfono no impone la primera voz española al cargar la lista entre frases', (t) => {
  const { player, synth, output } = fakePlayer(t);
  player.play();
  assert.equal(output.length, 1);
  synth.voices = [firstLocal, chosenVoice];
  output[0].onend();
  assert.equal(output.length, 2);
  player.pause();
  player.pause();
  player.move(1);
  assert.equal(output.length, 4);
  for (const sentence of output) {
    assert.equal(sentence.lang, 'es-ES');
    assert.equal(sentence.voice, undefined);
  }
  player.stop();
  output.at(-1).onend();
  assert.equal(output.length, 4);
});
test('Una voz elegida se conserva ante cambios del catálogo, pausas y saltos', (t) => {
  const { player, synth, output } = fakePlayer(t, 'elegida');
  synth.voices = [firstLocal, chosenVoice];
  player.play();
  synth.voices = [firstLocal];
  output[0].onend();
  player.pause();
  player.pause();
  player.move(-1);
  assert.equal(output.length, 4);
  for (const part of output) assert.equal(part.voice, chosenVoice);
  player.stop();
});
test('Una voz explícita que falta no se sustituye y se puede reintentar', (t) => {
  const { player, synth, output, messages, statuses } = fakePlayer(
    t,
    'elegida',
  );
  synth.voices = [firstLocal];
  player.play();
  assert.match(messages[0], /no está disponible/);
  assert.equal(player.active(), false);
  player.testVoice();
  assert.match(statuses.at(-1).error, /no está disponible/);
  assert.equal(output.length, 0);
  synth.voices.push(chosenVoice);
  player.play();
  assert.equal(output[0].voice, chosenVoice);
  player.stop();
});
test('Probar voz reproduce dos frases y descarta los eventos tras cerrar la prueba', (t) => {
  const { player, synth, output, statuses } = fakePlayer(t);
  player.testVoice();
  synth.voices = [firstLocal];
  output[0].onend();
  assert.equal(output.length, 2);
  assert.ok(output.every((s) => s.voice === undefined));
  output[1].onend();
  assert.equal(statuses.at(-1).playing, false);
  player.testVoice();
  player.stopPreview();
  output[2].onend();
  assert.equal(output.length, 3);
  assert.equal(player.active(), false);
});
test('Leer pantalla deja el audio al iPhone y conserva el texto de los párrafos', (t) => {
  const { player, output, screens, texts } = fakePlayer(t, SCREEN_READER);
  player.testVoice();
  player.play();
  assert.equal(screens[0].sample, true);
  assert.deepEqual(screens[1].text, texts);
  assert.equal(output.length, 0);
  assert.equal(player.active(), false);
});
test('En iPhone las dos frases de prueba forman una única locución', (t) => {
  const { player, synth, output, texts } = fakePlayer(t, '', true);
  player.testVoice();
  assert.equal(output[0].text, texts.slice(0, 2).join(' '));
  synth.voices = [firstLocal];
  output[0].onend();
  assert.equal(output.length, 1);
  assert.equal(output[0].voice, undefined);
});
test('En iPhone toda la lectura suena de una vez sin reiniciar al pausar ni al pasar de párrafo', (t) => {
  const { player, synth, output, texts, nodes } = fakePlayer(t, '', true);
  player.play();
  const part = output[0];
  assert.equal(part.text, texts.join('\n\n'));
  assert.ok(nodes[0].classList.contains('speaking'));
  synth.voices = [firstLocal];
  part.onboundary({ charIndex: part.text.indexOf(texts[1]) });
  assert.ok(nodes[1].classList.contains('speaking'));
  player.pause();
  assert.ok(synth.paused);
  player.pause();
  assert.equal(synth.paused, false);
  part.onboundary({ charIndex: part.text.indexOf(texts[2]) });
  assert.ok(nodes[2].classList.contains('speaking'));
  part.onend();
  assert.equal(output.length, 1);
  assert.equal(part.voice, undefined);
  assert.equal(player.active(), false);
});
test('Saltar manualmente en una lectura continua respeta la voz y descarta los eventos anteriores', (t) => {
  const { player, synth, output, texts } = fakePlayer(t, 'elegida', true);
  synth.voices = [chosenVoice];
  player.play();
  synth.voices = [firstLocal];
  player.move(1);
  assert.equal(output[1].text, texts.slice(1).join('\n\n'));
  output[0].onboundary({ charIndex: 10000 });
  output[0].onend();
  assert.equal(output[1].voice, chosenVoice);
  player.move(1);
  assert.equal(output[2].text, texts[2]);
  player.stop();
});

test('El gesto de pinza no amplía la página y el desplazamiento con un dedo sigue libre', () => {
  const eventos = new EventTarget();
  configurarGestos(eventos);
  function permitido(tipo, dedos, cancelable = true) {
    const evento = new Event(tipo, { cancelable });
    if (dedos !== undefined) evento.touches = Array(dedos).fill({});
    return eventos.dispatchEvent(evento);
  }
  for (const tipo of ['touchstart', 'touchmove']) {
    assert.equal(permitido(tipo, 1), true);
    assert.equal(permitido(tipo, 2), false);
    assert.equal(permitido(tipo, 3), false);
    assert.equal(permitido(tipo, 1), true);
    assert.equal(permitido(tipo, 2, false), true);
  }
  for (const tipo of ['gesturestart', 'gesturechange'])
    assert.equal(permitido(tipo), false);
  for (const tipo of [
    'touchend', 'touchcancel', 'click', 'pointermove', 'wheel', 'keydown',
  ]) assert.equal(permitido(tipo), true);
});

test('El texto de lectura no se selecciona y los campos de escritura se pueden editar', () => {
  function sePuedeSeleccionar(tagName, nodoTexto = false) {
    const elemento = new EventTarget();
    elemento.tagName = tagName;
    if (nodoTexto) {
      elemento.nodeType = 3;
      elemento.parentElement = { tagName };
    }
    configurarGestos(elemento);
    return elemento.dispatchEvent(new Event('selectstart', { cancelable: true }));
  }
  for (const etiqueta of ['P', 'SPAN', 'A', 'BUTTON', 'H1', 'LABEL']) {
    assert.equal(sePuedeSeleccionar(etiqueta), false);
    assert.equal(sePuedeSeleccionar(etiqueta, true), false);
  }
  assert.equal(sePuedeSeleccionar('INPUT'), true);
  assert.equal(sePuedeSeleccionar('TEXTAREA', true), true);
});

import { createMotion } from './movimiento.js';
import { prepareText } from './texto.js';
import {
  $,
  $$,
  el,
  escape,
  svg,
  btn,
  tool,
  link,
  clamp,
  now,
} from './utilidades.js';
import { createPlayer, SCREEN_READER, voiceId, spanishVoices } from './voz.js';
import { createInstaller } from './instalacion.js';

import { read, keep, personal } from './datos.js';
import { makeCatalogue, showDay, enableSearch } from './oraciones.js';
const root = document.documentElement,
  body = document.body,
  modal = el('dialogo');

const prefs = {
  theme: 'blanco',
  scale: 1,
  line: 1.62,
  align: 'justify',
  rate: 1,
  voice: '',
  ...read('ajustes', {}),
};
if (prefs.theme === 'azul') prefs.theme = 'blanco';
let key = '',
  page,
  reading = false,
  focusMode = false,
  lock = null,
  gettingLock = false,
  timer,
  saveTimer,
  frame = 0,
  readyPos = false,
  seq = 0;
const routes = new Map($$('.pg').map((s) => [s.dataset.key, s]));

const catalogue = makeCatalogue(),
  data = personal(catalogue, notice),
  search = enableSearch(catalogue);
let last = read('ultima', null);
const names = {
  index: 'Libro de oraciones',
  buscar: 'Buscar',
  rosario: 'Santo Rosario',
  favoritas: 'Favoritas',
  intenciones: 'Intenciones',
};
function dismissNotice() {
  clearTimeout(timer);
  el('aviso').textContent = '';
}
function notice(t) {
  clearTimeout(timer);
  el('aviso').textContent = t;
  timer = setTimeout(dismissNotice, 3200);
}
function hide() {
  player.stopPreview();
  if (modal.open) modal.close();
  body.classList.remove('modal-open');
  modal.replaceChildren();
}
function sheet(name, html) {
  player.stopPreview();
  dismissNotice();
  clearSelection();
  closePrefs();
  modal.innerHTML = `<div class="modal-header"><h2 id="modal-heading">${escape(name)}</h2>${tool('close', 'Cerrar', 'x')}</div><div class="modal-content">${html}</div>`;
  body.classList.add('modal-open');
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  $('.modal-header button', modal).focus({ preventScroll: true });
}
modal.addEventListener('cancel', (e) => {
  e.preventDefault();
  hide();
});
modal.addEventListener('click', (e) => {
  if (e.target === modal) {
    const r = modal.getBoundingClientRect();
    if (
      e.clientY < r.top ||
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY > r.bottom
    )
      hide();
  }
});
const label = (s) => `<p class="smalltitle">${s}</p>`;

const panel = el('ajustes'),
  aa = $('.aa'),
  backLink = $('.bar .back');
const appleMobile =
  /iPad/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    ? 'iPad'
    : /iPhone|iPod/.test(navigator.userAgent)
      ? 'iPhone'
      : '';
const webSpeech = Boolean(
  window.speechSynthesis && window.SpeechSynthesisUtterance,
);
const canListen = webSpeech || Boolean(appleMobile);
if (!webSpeech && appleMobile) prefs.voice = SCREEN_READER;
const player = createPlayer({
  continuous: Boolean(appleMobile),
  showScreen,
  previewStatus,
  notice,
  scrollInto,
  prayerBlocks,
  currentPage: () => page,
  preferences: () => prefs,
});
const installer = createInstaller({
  idleHome: () =>
    key === 'index' &&
    !document.hidden &&
    !modal.open &&
    panel.hidden &&
    !player.active() &&
    scrollY === 0,
  sheet,
  label,
  hide,
});
const motion = createMotion(
  window,
  () => page,
  () => {
    updateBar();
    registerPosition();
  },
);
const { quiet, clearSelection } = motion;
function apply() {
  root.classList.toggle('blanco', prefs.theme === 'blanco');
  root.classList.toggle('noche', prefs.theme === 'noche');
  root.classList.toggle('just', prefs.align === 'justify');
  root.style.setProperty('--fs', prefs.scale);
  root.style.setProperty('--tlh', prefs.line);
  $('meta[name=theme-color]').content =
    prefs.theme === 'noche'
      ? '#0E151F'
      : prefs.theme === 'claro'
        ? '#FAF6EF'
        : '#ffffff';
  for (const b of $$('[data-f],[data-n],[data-j]', panel)) {
    const { f, n, j } = b.dataset;
    const on =
      f !== undefined
        ? Number(f) === Math.sign(prefs.scale - 1)
        : n !== undefined
          ? { z: 'blanco', 0: 'claro', 1: 'noche' }[n] === prefs.theme
          : Number(j) === Number(prefs.align === 'justify');
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  }
}
function closePrefs() {
  panel.hidden = true;
  aa.setAttribute('aria-expanded', 'false');
}
function prefsPanel() {
  if (!panel.hidden) {
    closePrefs();
    return;
  }
  hide();
  panel.hidden = false;
  aa.setAttribute('aria-expanded', 'true');
}
function change(b) {
  const n = reading ? atTop() : null,
    before = n?.getBoundingClientRect().top;
  const { f, n: theme, j } = b.dataset;
  if (f !== undefined)
    prefs.scale =
      +f === 0
        ? 1
        : clamp(
            Math.round(100 * prefs.scale + 8 * Number(f)) / 100,
            0.88,
            1.56,
          );
  if (theme !== undefined)
    prefs.theme = { z: 'blanco', 0: 'claro', 1: 'noche' }[theme];
  if (j !== undefined) prefs.align = +j ? 'justify' : 'left';
  if (b.id === 'interlinea') prefs.line = Number(b.value);
  if (b.id === 'ritmo') {
    player.stopPreview();
    prefs.rate = Number(b.value);
  }
  if (b.id === 'voz' && b.value !== prefs.voice) {
    player.stop();
    prefs.voice = b.value;
    previewStatus(false);
    renderVoices();
  }
  apply();
  keep('ajustes', prefs);
  if (n && n.isConnected)
    window.scrollBy(0, n.getBoundingClientRect().top - before);
}
// «Leer pantalla» usa el lector de accesibilidad del sistema, que el usuario
// inicia con su gesto. Presenta el texto sin controles entre los párrafos.
function showScreen(paragraphs, preview = false) {
  sheet(
    'Leer pantalla',
    '<p class="lead">Desliza dos dedos hacia abajo desde el borde superior de la pantalla.</p>' +
      '<article class="texto-voz" lang="es-ES">' +
      paragraphs.map((t) => '<p>' + escape(t) + '</p>').join('') +
      '</article>' +
      (preview
        ? btn('advanced', 'Volver a los ajustes', 'chevron-left', 'btn full')
        : btn('close', 'Cerrar', 'check', 'btn full')),
  );
}
function previewLabel() {
  if (prefs.voice === SCREEN_READER) return 'Probar Leer pantalla';
  return appleMobile ? 'Probar lectura continua' : 'Probar voz';
}
function previewStatus(playing, error = '') {
  const button = el('probar-voz');
  if (!button) return;
  button.innerHTML =
    svg(playing ? 'square' : 'volume-2') +
    (playing ? 'Detener prueba' : previewLabel());
  el('aviso-voz').textContent = error;
}
function voiceOptions() {
  const options = [];
  if (webSpeech) options.push(['', 'Voz del teléfono']);
  if (appleMobile)
    options.push([SCREEN_READER, 'Leer pantalla (' + appleMobile + ')']);
  if (webSpeech)
    for (const v of spanishVoices(window.speechSynthesis)) {
      const id = voiceId(v);
      if (!options.some(([k]) => k === id))
        options.push([id, v.name + ' · ' + v.lang]);
    }
  const missing =
    Boolean(prefs.voice) && !options.some(([k]) => k === prefs.voice);
  if (missing) options.push([prefs.voice, 'Voz guardada · no disponible']);
  return { options, missing };
}
function renderVoices() {
  const select = el('voz');
  if (!select) return;
  const { options, missing } = voiceOptions();
  select.innerHTML = options
    .map(
      ([id, text]) => `<option value="${escape(id)}">${escape(text)}</option>`,
    )
    .join('');
  select.value = prefs.voice;
  if (!missing && el('aviso-voz').textContent && prefs.voice)
    el('aviso-voz').textContent = '';
  const native = prefs.voice === SCREEN_READER;
  if (el('ritmo')) el('ritmo').disabled = native;
  const hint = el('ayuda-voz');
  if (native) {
    hint.textContent =
      'En Ajustes → Accesibilidad → Lectura y voz, activa «Leer pantalla» y elige la voz en «Voces». Al abrir el texto, desliza dos dedos desde arriba. El dispositivo controla la velocidad.';
  } else if (missing) {
    hint.textContent =
      'La voz guardada aún no está disponible. Espera a que se cargue o elige otra voz.';
  } else if (appleMobile && !prefs.voice) {
    hint.textContent =
      'Si no escuchas la voz de Siri que has elegido, prueba «Leer pantalla» en este menú.';
  } else hint.textContent = '';
}
window.speechSynthesis?.addEventListener?.('voiceschanged', renderVoices);

function advanced() {
  const select = (id, t, options, value) =>
    `<label>${t}<select id="${id}">${options.map(([v, name]) => `<option value="${escape(v)}" ${v === value ? 'selected' : ''}>${escape(name)}</option>`).join('')}</select></label>`;
  sheet(
    'Interlineado y voz',
    select(
      'interlinea',
      'Interlineado',
      [
        [1.45, 'Ajustado'],
        [1.62, 'Original'],
        [1.85, 'Amplio'],
      ],
      prefs.line,
    ) +
      (webSpeech
        ? select(
            'ritmo',
            'Velocidad de lectura',
            [
              [0.8, 'Pausada'],
              [1, 'Normal'],
              [1.2, 'Rápida'],
            ],
            prefs.rate,
          )
        : '') +
      (canListen
        ? '<label>Voz en español<select id="voz" aria-describedby="ayuda-voz"></select></label>' +
          '<p class="lead" id="ayuda-voz"></p><p class="lead" id="aviso-voz" role="status"></p>' +
          '<button type="button" class="indice-link" data-action="probar" id="probar-voz">' +
          svg('volume-2') +
          previewLabel() +
          '</button>'
        : '<p class="lead">El navegador no ofrece lectura en voz alta.</p>') +
      btn('close', 'Listo', 'check', 'btn full'),
  );
  renderVoices();
  for (const b of $$('select', modal)) b.onchange = () => change(b);
}

function current() {
  if (!reading) return null;
  const limit = el('barra').offsetHeight + (mini?.offsetHeight || 0) + 40;
  // Una oración breve al final del capítulo no siempre puede subir hasta la barra.
  const end =
    scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
  if (end && scrollY > 0) {
    const anchor = parse(location.hash)[1];
    const selected = points.find((p) => p.heading.id === anchor);
    if (selected && selected.heading.getBoundingClientRect().top >= limit - 40)
      return selected;
    return points.at(-1);
  }
  let item = points[0];
  for (const point of points) {
    if (point.heading.getBoundingClientRect().top > limit) break;
    item = point;
  }
  return item;
}
function atTop() {
  const item = current();
  if (!item || scrollY < 12) return null;
  const edge = el('barra').offsetHeight + (mini?.offsetHeight || 0);
  return (
    item.blocks.find((n) => n.getBoundingClientRect().bottom >= edge) ||
    item.heading
  );
}
function prayerBlocks() {
  return current()?.blocks.filter((b) => b.getClientRects().length) || [];
}
function registerPosition() {
  if (!readyPos || !reading || motion.moving()) return;
  const item = current();
  if (!item || item.href === last) return;
  last = item.href;
  keep('ultima', last);
}
function jump() {
  sheet(
    'Índice del capítulo',
    points.map((item) => link(item.href, item.title)).join(''),
  );
}
function more() {
  const item = catalogue.find((x) => x.href === last);
  const option = (action, text, icon) => btn(action, text, icon, 'indice-link');
  let content = '';
  if (reading) {
    if (canListen)
      content += player.active()
        ? option('stop', 'Detener lectura', 'square')
        : option('voice', 'Escuchar esta oración', 'volume-2');
    content += option('jump', 'Índice del capítulo', 'list');
  } else if (item)
    content += link(item.href, 'Continuar en «' + item.title + '»');
  for (const [to, name] of [
    ['buscar', 'Buscar una oración'],
    ['favoritas', 'Favoritas'],
    ['intenciones', 'Mis intenciones'],
    ['rosario', 'Santo Rosario'],
  ]) {
    if (key !== to) content += link(to, name);
  }
  content += option('advanced', 'Interlineado y voz', 'settings-2');
  if (data.canImport())
    content += option('copy', 'Copiar favoritas e intenciones', 'book-marked');
  content += option('install', 'Instalación y uso sin conexión', 'download');
  sheet('Libro de oraciones', content);
}
function copy() {
  sheet(
    'Copiar del libro original',
    '<p class="lead">Puedes añadir a este libro las favoritas e intenciones que guardaste en el anterior. Se conservarán ambos libros y sus datos en este dispositivo.</p>' +
      btn(
        'confirm-copy',
        'Copiar a este libro',
        'check',
        'btn principal full',
      ) +
      btn('close', 'Cancelar', '', 'btn full'),
  );
}
function setFocus(on, announce = false) {
  focusMode = on;
  root.classList.toggle('orando', on);
  const b = el('focus');
  b.setAttribute('aria-pressed', String(on));
  $('small', b).hidden = !on;
  b.setAttribute('aria-label', on ? 'Salir del modo En oración' : 'En oración');
  b.hidden = !reading;
  if (announce)
    notice(
      on
        ? navigator.wakeLock
          ? 'Modo «En oración» activado.'
          : 'Modo «En oración» activado. La pantalla puede bloquearse.'
        : 'Modo «En oración» desactivado.',
    );
  refreshLock();
}

async function refreshLock() {
  if (!focusMode || document.hidden) {
    if (lock) {
      const pending = lock;
      lock = null;
      try {
        await pending.release();
      } catch {}
    }
    return;
  }
  if (!navigator.wakeLock || lock || gettingLock) return;
  gettingLock = true;
  try {
    const fresh = await navigator.wakeLock.request('screen');
    if (!focusMode || document.hidden) {
      await fresh.release();
      return;
    }
    lock = fresh;
    fresh.addEventListener('release', () => {
      if (lock === fresh) lock = null;
    });
  } catch {
    notice('No se ha podido mantener encendida la pantalla.');
  } finally {
    gettingLock = false;
  }
}
function validRoute(h) {
  return (
    typeof h === 'string' &&
    routes.has(h.split('/')[0]) &&
    /^[a-z0-9ñ/-]+$/i.test(h)
  );
}
function parse(h) {
  try {
    h = decodeURIComponent(h);
  } catch {
    return ['index', ''];
  }
  const [p, a = ''] = h.replace(/^#/, '').split('/');
  if (!routes.has(p)) {
    const dest = el(p)?.closest('.pg');
    if (dest) return [dest.dataset.key, p];
  }
  if (!routes.has(p)) return ['index', ''];
  return [p, a];
}
function scrollInto(n, animate = false) {
  if (!n) return;
  const details = n.closest('details');
  if (details) details.open = true;
  // Dejamos aire bajo la barra sin mostrar un fragmento del párrafo anterior.
  const box = n.getBoundingClientRect();
  const previous = n.previousElementSibling?.getBoundingClientRect();
  const gap = previous?.height ? clamp(box.top - previous.bottom, 0, 18) : 18;
  const top =
    el('barra').getBoundingClientRect().height +
    (mini && n !== mini ? mini.offsetHeight : 0) +
    (key === 'buscar' ? $('.sbox', page)?.offsetHeight || 0 : 0) +
    gap;
  motion.move(Math.ceil(window.scrollY + box.top - top), animate);
}
let points = [],
  mini = null,
  entries = [],
  active = null,
  lastY = 0;
const tabs = $$('.tabs a');
const positionByTab = new Map();
function measure() {
  if (reading) prepareText(page);
  mini = $('nav.mini', page);
  entries = mini
    ? $$('a', mini)
        .map((a) => [a, el(a.hash.split('/').pop())])
        .filter(([, n]) => n)
    : [];
  active = null;
  points = reading ? catalogue.filter((x) => x.key === key) : [];
}
function updateBar() {
  frame = 0;
  if (!page) return;
  const delta = scrollY - lastY;
  if (Math.abs(delta) > 6 || scrollY < 30) {
    const canHide =
      reading &&
      scrollY > 95 &&
      scrollY + innerHeight < document.documentElement.scrollHeight - 60;
    el('focus').classList.toggle('retraido', canHide && delta > 0);
    lastY = scrollY;
  }
  if (motion.moving() || !mini || !entries.length) return;
  const limit = mini.getBoundingClientRect().bottom + 40;
  let target = entries[0][0];
  for (const [a, n] of entries) {
    if (n.getBoundingClientRect().top <= limit) target = a;
    else break;
  }
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4)
    target = entries.at(-1)[0];
  if (target === active) return;
  for (const [a] of entries) {
    a.classList.toggle('on', a === target);
    if (a === target) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  }
  active = target;
  const rail = $('ol', mini),
    box = target.getBoundingClientRect(),
    r = rail.getBoundingClientRect();
  if (box.left < r.left + 8 || box.right > r.right - 8) {
    rail.scrollTo({
      left:
        rail.scrollLeft +
        box.left -
        r.left -
        (rail.clientWidth - box.width) / 2,
      behavior: quiet() ? 'auto' : 'smooth',
    });
  }
}

function persistPage() {
  if (!page || !readyPos) return;
  registerPosition();
  positionByTab.set(key, scrollY);
  history.replaceState(
    { ...history.state, libro: true, top: scrollY },
    '',
    location.href,
  );
}
function go(kind = 'back', restore = null) {
  motion.cancel();
  dismissNotice();
  clearSelection();
  const [p, a] = parse(location.hash),
    oldKey = key;
  clearTimeout(saveTimer);
  readyPos = false;
  const ticket = ++seq;
  closePrefs();
  hide();
  player.stop();
  if (page) page.classList.remove('af-entra', 'af-vuelve', 'af-fundido', 'on');
  else routes.get('index').classList.remove('on');
  key = p;
  page = routes.get(p);
  page.classList.add('on');

  reading = /^c\d\d$/.test(p);
  if (p === 'buscar' && a) {
    el('q').value = '';
    search();
  }
  measure();
  body.classList.toggle('home', p === 'index');
  const source = history.state?.from?.split('/')[0];
  const returnTo =
    reading && ['favoritas', 'buscar', 'rosario'].includes(source)
      ? source
      : 'index';
  backLink.style.visibility = p === 'index' ? 'hidden' : 'visible';
  backLink.href = '#' + returnTo;
  $('.bt').textContent = document.title =
    names[p] || $('.ph h1', page).textContent;
  const cur = reading ? (p === 'c10' ? 'rosario' : 'index') : p;
  for (const tab of tabs) {
    const on = tab.hash === '#' + cur;
    tab.classList.toggle('on', on);
    if (on) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  el('focus').classList.remove('retraido');
  setFocus(reading && focusMode);
  const target = a && page.contains(el(a)) ? el(a) : null;
  const place = () => {
    if (restore != null) window.scrollTo(0, restore);
    else if (target) scrollInto(target, false);
    else window.scrollTo(0, 0);
  };
  place();
  const start = scrollY;
  if (oldKey && p !== oldKey && !quiet()) {
    const style =
      kind === 'tab'
        ? 'af-fundido'
        : kind === 'back'
          ? 'af-vuelve'
          : 'af-entra';
    page.classList.add(style);
    page.addEventListener(
      'animationend',
      () => routes.get(p).classList.remove(style),
      { once: true },
    );
  }
  function finish() {
    if (ticket !== seq) return;
    if (Math.abs(scrollY - start) < 4 && target && restore == null)
      scrollInto(target, false);
    lastY = scrollY;
    readyPos = true;
    updateBar();
    registerPosition();
  }
  if (target && document.fonts.status !== 'loaded')
    Promise.race([
      document.fonts.ready,
      new Promise((resolve) => setTimeout(resolve, 300)),
    ]).then(() => requestAnimationFrame(finish));
  else requestAnimationFrame(finish);
}
function follow(h, kind = 'forward') {
  if (!validRoute(h)) return;
  motion.cancel();
  dismissNotice();
  clearSelection();
  hide();
  closePrefs();
  const previous = location.hash.slice(1) || 'index';
  const [to, anchor] = parse(h);
  persistPage();
  const same = to === key;
  if (location.hash !== '#' + h) {
    if (same)
      history.replaceState({ ...history.state, top: null }, '', '#' + h);
    else history.pushState({ from: previous, libro: true }, '', '#' + h);
  }
  const repeatTab = same && !anchor && kind === 'tab';
  if (repeatTab || (same && anchor && page.contains(el(anchor)))) {
    player.stop();
    if (repeatTab) motion.move(0, true);
    else scrollInto(el(anchor), true);
    if (!motion.moving()) {
      updateBar();
      registerPosition();
    }
    return;
  }
  const pos =
    !same && !anchor && (kind === 'tab' || kind === 'back')
      ? positionByTab.get(to)
      : null;
  go(kind, pos);
}
function back() {
  motion.cancel();
  dismissNotice();
  clearSelection();
  if (backLink.style.visibility === 'hidden') return;
  const h = backLink.hash.slice(1);
  if (window.top === window && history.state?.from?.split('/')[0] === h) {
    persistPage();
    history.back();
  } else follow(h, 'back');
}
// El gesto de Safari se conserva. La misma acción desde el borde funciona en modo instalado.
function enableBackSwipe() {
  if (!installer.installed()) return;
  let origin = null;
  document.addEventListener(
    'touchstart',
    (e) => {
      origin = null;
      const t = e.touches[0];
      if (
        e.touches.length === 1 &&
        t.clientX < 24 &&
        !modal.open &&
        panel.hidden &&
        backLink.style.visibility !== 'hidden' &&
        !e.target.closest('nav.mini,button,select,input,summary')
      )
        origin = { x: t.clientX, y: t.clientY, at: e.timeStamp };
    },
    { passive: true },
  );
  document.addEventListener(
    'touchmove',
    (e) => {
      if (!origin) return;
      const t = e.touches[0];
      if (
        e.touches.length !== 1 ||
        Math.abs(t.clientY - origin.y) > 35 ||
        t.clientX < origin.x - 6
      )
        origin = null;
    },
    { passive: true },
  );
  document.addEventListener('touchcancel', () => (origin = null), {
    passive: true,
  });
  document.addEventListener(
    'touchend',
    (e) => {
      if (!origin) return;
      const t = e.changedTouches[0],
        dx = t.clientX - origin.x,
        dt = e.timeStamp - origin.at;
      origin = null;
      if (dx > innerWidth * 0.32 || (dx > 55 && dt < 280)) back();
    },
    { passive: true },
  );
}

let today, midnight;
function refreshDate() {
  const date = now();
  if (date !== today) {
    today = date;
    showDay(date);
    data.newDay();
  }
  el('inst').hidden = installer.installed();
  clearTimeout(midnight);
  const next = new Date();
  next.setHours(24, 0, 1, 0);
  midnight = setTimeout(
    refreshDate,
    Math.max(1000, next.getTime() - Date.now()),
  );
}
const actions = {
  more,
  prefs: prefsPanel,
  advanced,
  probar: player.testVoice,
  close: hide,
  jump,
  copy,
  'confirm-copy': () => {
    hide();
    data.importData();
  },
  install: installer.install,
  'native-install': installer.prompt,
  voice: () => {
    hide();
    player.play();
  },
  pause: player.pause,
  stop: () => {
    hide();
    player.stop();
  },
  forward: () => player.move(1),
  rewind: () => player.move(-1),
  focus: () => {
    setFocus(!focusMode, true);
    updateBar();
  },
};
document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey)
    return;
  if (!panel.hidden && !panel.contains(e.target) && !aa.contains(e.target))
    closePrefs();
  const b = e.target.closest('button');

  if (b?.matches('.fav')) {
    clearSelection();
    data.toggleFavorite(b.dataset.k);
    return;
  }
  if (b) {
    if (b.matches('[data-f],[data-n],[data-j]')) {
      change(b);
      return;
    }
    const fn = actions[b.dataset.action];
    if (fn) {
      clearSelection();
      e.preventDefault();
      fn(b.dataset.value || '', b);
    }
    return;
  }
  const a = e.target.closest('a[href^="#"]');
  if (a) {
    if (a.classList.contains('skip')) {
      e.preventDefault();
      el('contenido').focus();
      return;
    }
    e.preventDefault();
    if (a === backLink) {
      back();
      return;
    }
    follow(
      decodeURIComponent(a.hash.slice(1)),
      a.closest('.tabs') ? 'tab' : 'forward',
    );
  } else if (
    reading &&
    page.contains(e.target) &&
    !e.target.closest('summary,select,input') &&
    !window.getSelection()?.toString()
  ) {
    el('focus').classList.remove('retraido');
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !modal.open) {
    if (!panel.hidden) {
      closePrefs();
      aa.focus();
    } else if (player.active()) player.stop();
    else if (focusMode) setFocus(false);
  }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    follow('buscar');
    el('q').focus();
  }
});
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.addEventListener('hashchange', () => go('back', history.state?.top));
window.addEventListener(
  'scroll',
  () => {
    if (!readyPos) return;
    if (!frame) frame = requestAnimationFrame(updateBar);
    clearTimeout(saveTimer);
    saveTimer = setTimeout(registerPosition, 220);
  },
  { passive: true },
);
window.addEventListener('resize', () => {
  if (!frame) frame = requestAnimationFrame(updateBar);
});
window.addEventListener('pagehide', () => {
  registerPosition();
  player.stop();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) registerPosition();
  else refreshDate();
  refreshLock();
});

apply();
refreshDate();
enableBackSwipe();
go('open');
installer.register();

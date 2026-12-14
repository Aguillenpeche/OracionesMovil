import { $, $$, el, escape, svg, now } from './utilidades.js';
import { row } from './oraciones.js';

// Cada edición usa su propio espacio de datos, aunque la aloje la misma cuenta.
const ns = 'oraciones-movil-1:' + new URL('./', location.href).pathname + ':';
function stored(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
export const read = (key, fallback) => stored(ns + key, fallback);
export function keep(key, value) {
  try {
    localStorage.setItem(ns + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function personal(catalogue, notice) {
  const links = new Map(catalogue.map((item) => [item.href, item]));
  const list = (k) => {
    const a = read(k, []);
    return Array.isArray(a) ? a : [];
  };
  let favorites = list('favoritas').filter((k) => links.has(k));
  let intentions = list('intenciones');
  let done = read('hoy', { day: now(), ids: [] });
  let editing = null,
    manage = false;
  const store = (key, data) => {
    if (!keep(key, data))
      notice('No se han podido guardar los cambios en este navegador.');
  };
  const main = el('intenc');
  const candle = $('.tabs a[href="#intenciones"] svg').outerHTML;
  const star = $('.tabs a[href="#favoritas"] svg').outerHTML;
  const randomId = () =>
    crypto.randomUUID?.() ||
    Date.now().toString(36) + Math.random().toString(36).slice(2);
  function paintFavorites() {
    const saved = new Set(favorites);
    for (const b of $$('.fav')) {
      const on = saved.has(b.dataset.k);
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute(
        'aria-label',
        (on ? 'Quitar de favoritas' : 'Guardar en favoritas') +
          ' · ' +
          b.dataset.t,
      );
    }
    el('favs').innerHTML = favorites.length
      ? '<h2 class="lh">Guardadas</h2><div class="list">' +
        favorites.map((k) => row(links.get(k))).join('') +
        '</div>'
      : `<div class="empty">${star}<b>Tus favoritas</b><p>Pulsa la estrella junto al título de una oración para guardarla aquí.</p></div>`;
  }
  function toggleFavorite(k) {
    if (!links.has(k)) return;
    if (favorites.includes(k)) favorites = favorites.filter((x) => x !== k);
    else favorites.unshift(k);
    store('favoritas', favorites);
    paintFavorites();
  }
  function summary() {
    const total = intentions.length,
      count = done.ids.length;
    const complete = total > 0 && count === total;
    const text =
      total === 0
        ? 'Las personas por las que rezas cada día'
        : complete
          ? 'Hoy ya has rezado por todas'
          : `Hoy llevas ${count} de ${total}`;
    el('hint').innerHTML =
      `<a class="row" href="#intenciones"><span class="ic">${candle}</span><span class="t">Mis intenciones<small>${text}</small></span><span class="ch" aria-hidden="true">›</span></a>`;
    return `<span class="icnt${complete ? ' ok' : ''}">${complete ? '✓ todas' : count + ' de ' + total}</span>`;
  }
  function paintInt(preserve = false) {
    const form = $('form', main);
    const draft =
      preserve && form
        ? { n: form.elements.n.value, i: form.elements.i.value }
        : null;
    const record = intentions.find((t) => t.id === editing);
    const prompt = draft || record || {};
    const count = summary();
    let content = `<div class="empty">${candle}<b>Tus intenciones</b><p>Añade a las personas por las que quieres rezar cada día.</p></div>`;
    if (intentions.length) {
      content = `<div class="ihead"><h2 class="lh">Hoy rezo por ${count}</h2><button class="imod" type="button" data-ia="mod">${manage ? 'Hecho' : 'Editar'}</button></div>
        <div class="list ilist${manage ? ' mod' : ''}">${intentions
          .map((x) => {
            const on = done.ids.includes(x.id),
              id = escape(x.id);
            const mode = manage
              ? 'data-ia="edit"'
              : `data-ia="toggle" role="checkbox" aria-checked="${on}"`;
            return `<div class="row${on ? ' hecho' : ''}${x.id === editing ? ' sel' : ''}">
            <button type="button" class="t" data-id="${id}" ${mode}>
            ${manage ? '' : '<span class="cb" aria-hidden="true"></span>'}
            <span class="tx">${escape(x.n)}${x.i ? '<small>' + escape(x.i) + '</small>' : ''}</span></button>
            ${manage ? `<button type="button" class="ix" data-ia="delete" data-id="${id}" aria-label="Quitar a ${escape(x.n)}">${svg('trash-2')}</button>` : ''}</div>`;
          })
          .join('')}</div>
        <p class="intro">${manage ? 'Pulsa un nombre para editarlo o la papelera para quitarlo.' : 'Marca a cada persona cuando reces por ella. Mañana las casillas volverán a estar vacías.'}</p>
        <h2 class="lh">${record ? 'Editar intención' : 'Añadir a alguien'}</h2>`;
    }
    main.innerHTML =
      content +
      `<form class="ifm" autocomplete="off">
      <label>Nombre<input name="n" maxlength="60" required value="${escape(prompt.n || '')}" enterkeyhint="next"></label>
      <label>Por qué rezas (opcional)<input name="i" maxlength="120" value="${escape(prompt.i || '')}" enterkeyhint="done"></label>
      <div class="ib"><button class="ip" type="submit">${record ? 'Guardar' : 'Añadir'}</button>${record ? '<button type="button" class="ic2" data-ia="cancel">Cancelar</button>' : ''}</div>
    </form><p class="intro">Solo se guarda en este dispositivo.</p>`;
  }
  function newDay() {
    if (done.day !== now() || !Array.isArray(done.ids)) {
      done = { day: now(), ids: [] };
      paintInt(true);
    }
  }
  main.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target.elements,
      n = f.n.value.trim(),
      i = f.i.value.trim();
    if (!n) {
      f.n.focus();
      return;
    }
    const current = intentions.find((x) => x.id === editing);
    if (current) Object.assign(current, { n, i });
    else intentions.push({ id: randomId(), n, i });
    store('intenciones', intentions);
    editing = null;
    manage = false;
    paintInt();
  });
  main.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ia]');
    if (!b) return;
    const { id, ia } = b.dataset;
    const item = intentions.find((x) => x.id === id);
    if (ia === 'toggle' && item) {
      newDay();
      done.ids = done.ids.includes(id)
        ? done.ids.filter((k) => k !== id)
        : [...done.ids, id];
      store('hoy', done);
      paintInt(true);
      $$('[data-ia="toggle"]', main)
        .find((t) => t.dataset.id === id)
        ?.focus({ preventScroll: true });
      return;
    }
    if (ia === 'mod') {
      manage = !manage;
      editing = null;
    }
    if (ia === 'edit' && item) editing = id;
    if (ia === 'cancel') editing = null;
    if (ia === 'delete' && item) {
      if (!confirm(`¿Quitar a ${item.n} de tus intenciones?`)) return;
      intentions = intentions.filter((t) => t.id !== id);
      done.ids = done.ids.filter((k) => k !== id);
      if (editing === id) editing = null;
      manage = !!intentions.length;
      store('intenciones', intentions);
      store('hoy', done);
    }
    paintInt();
    if (editing) $('input', main).focus();
  });
  // La importación se ofrece únicamente si el navegador puede ver los datos anteriores.
  // Se copian una vez, sin modificar claves del libro original.
  function previous() {
    const fav = stored('or-favs', []),
      int = stored('or-intenc', []);
    return {
      fav: Array.isArray(fav) ? fav.filter((x) => links.has(x?.k)) : [],
      int: Array.isArray(int)
        ? int.filter((x) => typeof x?.n === 'string' && x.n.trim())
        : [],
    };
  }
  function canImport() {
    if (read('importado', false)) return false;
    const old = previous();
    return !!(old.fav.length || old.int.length);
  }
  function importData() {
    const old = previous();
    const checks = stored('or-intenc-dia', {});
    const date = now().split('-').map(Number).join('-');
    favorites = [...new Set([...favorites, ...old.fav.map((x) => x.k)])];
    for (const x of old.int) {
      const i = typeof x.i === 'string' ? x.i : '';
      if (intentions.some((t) => t.n === x.n && t.i === i)) continue;
      const id = randomId();
      intentions.push({ id, n: x.n, i });
      if (
        checks.d === date &&
        Array.isArray(checks.ids) &&
        checks.ids.includes(x.id)
      )
        done.ids.push(id);
    }
    const ok =
      keep('favoritas', favorites) &&
      keep('intenciones', intentions) &&
      keep('hoy', done) &&
      keep('importado', true);
    paintFavorites();
    paintInt();
    notice(
      ok
        ? 'Favoritas e intenciones copiadas.'
        : 'No se ha podido guardar la copia en este navegador.',
    );
  }
  paintFavorites();
  if (done.day !== now() || !Array.isArray(done.ids))
    done = { day: now(), ids: [] };
  paintInt();
  return { toggleFavorite, canImport, importData, newDay };
}

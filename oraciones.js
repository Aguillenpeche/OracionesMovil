import {
  $,
  $$,
  escape,
  el,
  fold,
  svg,
  formatDate,
  dateKey,
  fromDate,
} from './utilidades.js';

const mysteries = ['gozosos', 'luminosos', 'dolorosos', 'gloriosos'];
const byDay = [3, 0, 2, 3, 1, 2, 0];

// Domingo de Pascua en el calendario gregoriano.
export function easter(y) {
  const a = y % 19,
    b = Math.floor(y / 100),
    c = y % 100,
    d = Math.floor(b / 4),
    e = b % 4,
    f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30,
    i = Math.floor(c / 4),
    k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7,
    m = Math.floor((a + 11 * h + 22 * l) / 451),
    v = h + l - 7 * m + 114;
  return new Date(y, Math.floor(v / 31) - 1, (v % 31) + 1, 12);
}
export function daily(date) {
  const current = fromDate(date);
  const start = easter(current.getFullYear());
  const end = new Date(start);
  end.setDate(end.getDate() + 49);
  const index = byDay[current.getDay()];
  return {
    mystery: 'Misterios ' + mysteries[index],
    anchor: 'c10/c10-h' + (index + 1),
    paschal: current >= start && current <= end,
  };
}
export function showDay(date = dateKey(new Date())) {
  const { mystery, anchor, paschal } = daily(date);
  el('fecha-inicio').dateTime = date;
  $('#fecha-inicio span').textContent = formatDate(date, true);
  el('celebracion-hoy').textContent = mystery;
  el('t-ros').href = '#' + anchor;
  el('t-ang').href = '#c09/c09-h' + (paschal ? '2' : '1');
  $('#t-ang span').textContent = paschal ? 'Regina Caeli' : 'Ángelus';
  el('rhoy').innerHTML =
    `<section class="hero"><time datetime="${date}">${formatDate(date)}</time><h1>${mystery}</h1><a href="#${anchor}">Rezar el Rosario ${svg('chevron-right')}</a></section>`;
  for (const a of $$('#p-rosario .list .row'))
    a.classList.toggle('actual', a.hash === '#' + anchor);
}

export function makeCatalogue() {
  const entries = [];
  for (const chapter of $$('.k-or')) {
    const key = chapter.closest('.pg').dataset.key,
      title = $('h1', chapter).textContent;
    let group;
    for (const node of $$(
      'section h2[id],section h3[id],.station[id],section p,section li,.exh',
      chapter,
    )) {
      if (node.closest('header,nav') || node.parentElement.closest('li'))
        continue;
      if (node.id || !group) {
        const heading =
          $('.fav', node)?.dataset.t || $('.stt', node)?.textContent;
        group = {
          key,
          chapter: title,
          title: heading || title,
          href: key + (node.id ? '/' + node.id : ''),
          heading: node,
          blocks: [],
        };
        entries.push(group);
      }
      group.blocks.push(node);
    }
    for (const latin of $$('.lt', chapter)) latin.lang = 'la';
    for (const element of $$('.vr .m', chapter)) {
      element.setAttribute('role', 'img');
      element.setAttribute(
        'aria-label',
        element.textContent.includes('℟') ? 'Respuesta' : 'Versículo',
      );
    }
  }
  for (const entry of entries) {
    const text = entry.blocks.map((node) => node.textContent).join(' ');
    entry.words = fold(entry.title + ' ' + text);
    entry.name = fold(entry.title);
    if (!entry.blocks.some((n) => n.matches('p.vr') && !n.closest('details'))) {
      for (const node of entry.blocks) {
        if (node.matches('p') && !node.closest('details'))
          node.classList.add('sc');
        node.closest('details.latin')?.classList.add('sc');
      }
    }
  }
  return entries;
}

export function matches(catalogue, query) {
  const key = fold(query),
    terms = key.split(' ');
  return catalogue
    .filter((entry) => terms.every((t) => entry.words.includes(t)))
    .map((entry) => {
      const rank = entry.name.startsWith(key)
        ? 0
        : entry.name.includes(key)
          ? 1
          : terms.every((t) => entry.name.includes(t))
            ? 2
            : 3;
      return { entry, rank };
    })
    .sort((a, b) => a.rank - b.rank);
}
export function row(entry, detail = entry.chapter) {
  return `<a class="row" href="#${escape(entry.href)}"><span class="t">${escape(entry.title)}<small>${escape(detail)}</small></span><span class="ch" aria-hidden="true">›</span></a>`;
}
export function enableSearch(catalogue) {
  const input = el('q');
  const search = () => {
    const empty = !fold(input.value);
    el('azi').hidden = !empty;
    if (empty) {
      el('res').replaceChildren();
      return;
    }
    const hits = matches(catalogue, input.value);
    el('res').innerHTML = hits.length
      ? `<h2 class="lh">${hits.length} ${hits.length === 1 ? 'resultado' : 'resultados'}</h2><div class="list">${hits.map(({ entry, rank }) => row(entry, entry.chapter + (rank === 3 ? ' · en el texto' : ''))).join('')}</div>`
      : '<div class="empty"><b>Sin resultados</b><p>Prueba con otra palabra o con el comienzo de la oración.</p></div>';
  };
  input.addEventListener('input', () => {
    search();
    window.scrollTo(0, 0);
  });
  input.addEventListener('search', search);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') input.blur();
  });
  return search;
}

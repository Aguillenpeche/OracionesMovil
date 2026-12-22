import { changePage, reveal, toggleDetails } from './transiciones';
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { book, byHref, parseRoute, titles } from './modelo';
import { read, keep } from './datos';
import { clamp } from '../../utilidades.js';
import { createMotion } from './movimiento.js';
import { prepareText } from '../../texto.js';

type Mode = 'first' | 'tab' | 'back' | 'forward';
const page = () => document.querySelector<HTMLElement>('.pg.on')!;
const mini = () => page()?.querySelector<HTMLElement>('nav.mini');
const bar = () => document.getElementById('barra')!;
const motion = createMotion(window, page, () => window.dispatchEvent(new Event('scroll')));
const positions = new Map<string, number>();
const expanded = new Set<string>();
history.scrollRestoration = 'manual';

export function scrollInto(element: HTMLElement, animate = false) {
  const details = element.closest('details');
  if (details) details.open = true;
  const box = element.getBoundingClientRect();
  const previous = element.previousElementSibling?.getBoundingClientRect();
  const gap = previous?.height ? clamp(box.top - previous.bottom, 0, 18) : 18;
  motion.move(
    Math.ceil(
      scrollY +
        box.top -
        bar().offsetHeight -
        (mini()?.offsetHeight || 0) -
        (page().querySelector<HTMLElement>('.sbox')?.offsetHeight || 0) -
        gap,
    ),
    animate,
  );
}

// Los identificadores numéricos se usan solo en la página abierta. Los enlaces
// persistentes usan las claves estables del libro y el párrafo de la oración.
function activeId() {
  const headings = Array.from(page().querySelectorAll<HTMLElement>('[data-entry]'));
  if (!headings.length) return;
  const edge = bar().offsetHeight + (mini()?.offsetHeight || 0);
  if (scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 4) {
    const selected = document.getElementById(parseRoute(location.hash).anchor);
    if (selected?.dataset.block && selected.getBoundingClientRect().top >= edge - 1)
      return selected.dataset.block;
    return headings.at(-1)!.dataset.entry;
  }
  let item = headings[0];
  for (const h of headings) {
    if (h.getBoundingClientRect().top > edge + 40) break;
    item = h;
  }
  return item.dataset.entry;
}
export function prayerBlocks() {
  const id = activeId();
  return id == null
    ? []
    : Array.from(page().querySelectorAll<HTMLElement>('[data-block="' + id + '"]')).filter(
        (el) => el.getClientRects().length,
      );
}
function atTop() {
  if (scrollY < 12) return;
  const edge = bar().offsetHeight + (mini()?.offsetHeight || 0);
  return prayerBlocks().find((el) => el.getBoundingClientRect().bottom >= edge);
}
function point() {
  const entry = book.catalogue[Number(activeId())];
  if (!entry) return;
  const block = atTop();
  const mark = block?.id && block.id.includes('-p') ? entry.key + '/' + block.id : entry.href;
  return { href: entry.href, mark };
}

function trackSections() {
  const nav = mini();
  const rail = nav?.querySelector('ol');
  const links = Array.from(nav?.querySelectorAll('a') || []);
  const targets = links.map((a) => document.getElementById(a.hash.split('/').pop()!));
  const btn = document.getElementById('focus')!;
  btn.classList.remove('retraido');
  let concentrado = document.documentElement.classList.contains('orando');
  let lastY = scrollY,
    selected = -1;
  return () => {
    const oculto = document.documentElement.classList.contains('orando');
    if (oculto !== concentrado) {
      concentrado = oculto;
      lastY = scrollY;
      btn.classList.remove('retraido');
    }
    const dy = scrollY - lastY;
    if (Math.abs(dy) > 6 || scrollY < 30) {
      btn.classList.toggle(
        'retraido',
        dy > 0 && scrollY > 95 && scrollY + innerHeight < document.documentElement.scrollHeight - 60,
      );
      lastY = scrollY;
    }
    if (!nav || !rail || !links.length || motion.moving()) return;
    // Al cerrar el índice, el bloqueo de desplazamiento suspende temporalmente
    // la posición fija de la barra. Usamos el mismo margen que al saltar al título.
    const limit = bar().offsetHeight + nav.offsetHeight + 40;
    let active = 0;
    targets.forEach((n, i) => {
      if (n && n.getBoundingClientRect().top <= limit) active = i;
    });
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) active = links.length - 1;
    if (active === selected) return;
    selected = active;
    links.forEach((a, i) => {
      a.classList.toggle('on', i === active);
      if (i === active) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
    const target = links[active].getBoundingClientRect(),
      r = rail.getBoundingClientRect();
    if (target.left < r.left + 8 || target.right > r.right - 8)
      rail.scrollTo({
        left: rail.scrollLeft + target.left - r.left - (rail.clientWidth - target.width) / 2,
        behavior: motion.quiet() ? 'auto' : 'smooth',
      });
  };
}

export function useNavigation(onLeave: () => void, resetSearch: () => void, mostrarLectura: () => void) {
  const [visit, setVisit] = useState<{ hash: string; mode: Mode; top?: number }>(() => ({
    hash: location.hash,
    mode: 'first',
  }));
  const ruta = parseRoute(visit.hash);
  // Los enlaces antiguos a #lectura también muestran el consejo sobre la portada.
  const current = ruta.key === 'lectura' ? parseRoute('#index') : ruta;
  useLayoutEffect(() => {
    if (ruta.key !== 'lectura') return;
    history.replaceState(history.state, '', '#index');
    setVisit({ hash: '#index', mode: 'first' });
    mostrarLectura();
  }, [visit.hash]);
  const { key, anchor, reading } = current;
  const last = useRef(read<{ href: string; mark: string } | null>('ultima', null));
  const previous = history.state?.from;
  const parent = (reading || ['editar','propia','guia','intenciones','rosario','personalizar','favoritas'].includes(key)) &&
    ['propia','favoritas','buscar','rosario','guia','plan','personalizar','index'].includes(previous) ? previous :
    key==='propia'?'favoritas':key==='guia'?'rosario':'index';
  const back = key === 'index' ? null : [parent, 'Volver'];
  const title = titles[key];
  function save() {
    if (reading && !motion.moving()) {
      const position = point();
      if (position && last.current?.mark !== position.mark) {
        last.current = position;
        keep('ultima', position);
      }
    }
    positions.set(key, scrollY);
    if (history.state?.top !== scrollY)
      history.replaceState({ ...history.state, top: scrollY }, '', location.href);
  }
  function go(path: string, mode: Exclude<Mode, 'first'> = 'forward') {
    // Un recordatorio no cambia la pantalla, la franja, el historial ni el plan.
    if (path === 'lectura') return mostrarLectura();
    if (!/^[a-z0-9/-]+$/i.test(path) || !Object.hasOwn(titles, path.split('/')[0])) return;
    motion.cancel();
    motion.clearSelection();
    save();
    onLeave();
    const target = parseRoute(path);
    if (target.key === 'buscar' && (target.anchor || (key === 'index' && mode === 'forward')))
      resetSearch();
    const same = target.key === key;
    if (!same) history.pushState({ from: key }, '', '#' + path);
    else history.replaceState({ ...history.state, top: null }, '', '#' + path);
    const restore = !same && (mode === 'back' || mode === 'tab') && !target.anchor;
    const apply = () =>
      setVisit({ hash: '#' + path, mode, top: restore ? positions.get(target.key) : undefined });
    if (same) apply();
    else changePage(mode, apply);
  }
  function backToParent() {
    if (!back) return;
    if (previous === back[0] && window.top === window) {
      save();
      history.back();
    } else go(back[0], 'back');
  }
  function follow(e: MouseEvent) {
    if (
      e.defaultPrevented ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      !(e.target instanceof Element)
    )
      return;
    const summary = e.target.closest<HTMLElement>('details.grp > summary,details.latin > summary');
    if (summary && toggleDetails(summary)) {
      e.preventDefault();
      return;
    }
    const a = e.target.closest<HTMLAnchorElement>('a[href^="#"]');
    if (!a) {
      if (e.target.closest('main') && !e.target.closest('button,input,select,summary'))
        document.getElementById('focus')?.classList.remove('retraido');
      return;
    }
    e.preventDefault();
    if (a.classList.contains('back')) return backToParent();
    if (a.classList.contains('skip'))
      return document.getElementById('contenido')?.focus({ preventScroll: true });
    go(a.hash.slice(1), a.closest('.tabs') ? 'tab' : 'forward');
  }
  const life = useRef({ onLeave, save, backToParent });
  useLayoutEffect(() => {
    life.current = { onLeave, save, backToParent };
  });
  useEffect(() => {
    function pop() {
      if ((location.hash || '#index') === visit.hash && history.state?.top == null) return;
      motion.cancel();
      life.current.onLeave();
      const next = { hash: location.hash, mode: 'back' as const, top: history.state?.top };
      changePage('back', () => setVisit(next));
    }
    const hide = () => life.current.save();
    const visibility = () => {
      if (document.hidden) hide();
    };
    window.addEventListener('hashchange', pop);
    window.addEventListener('pagehide', hide);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      window.removeEventListener('hashchange', pop);
      window.removeEventListener('pagehide', hide);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [visit.hash]);
  useEffect(() => {
    if (
      !matchMedia('(display-mode: standalone)').matches &&
      !(navigator as Navigator & { standalone?: boolean }).standalone
    )
      return;
    let start: Touch | undefined;
    const down = (e: TouchEvent) => {
      start = undefined;
      if (
        e.touches.length === 1 &&
        e.touches[0].clientX < 24 &&
        !document.querySelector('dialog[open],#ajustes') &&
        !(e.target as Element).closest('nav.mini,button,select,input,summary')
      )
        start = e.touches[0];
    };
    const up = (e: TouchEvent) => {
      if (!start) return;
      const end = e.changedTouches[0];
      if (end.clientX - start.clientX > innerWidth * 0.3 && Math.abs(start.clientY - end.clientY) < 35)
        life.current.backToParent();
      start = undefined;
    };
    const cancel = () => {
      start = undefined;
    };
    window.addEventListener('touchstart', down, { passive: true });
    window.addEventListener('touchend', up, { passive: true });
    window.addEventListener('touchcancel', cancel);
    return () => {
      window.removeEventListener('touchstart', down);
      window.removeEventListener('touchend', up);
      window.removeEventListener('touchcancel', cancel);
    };
  }, []);

  const previousPage = useRef('');
  useLayoutEffect(() => {
    document.body.classList.toggle('home', key === 'index');
    document.title = key === 'index' ? title : title + ' · Libro de oraciones';
    const section = page();
    const groups = section.querySelectorAll<HTMLDetailsElement>('details.latin');
    groups.forEach((g, i) => {
      g.open = expanded.has(key + '-' + i);
    });
    if (reading) prepareText(section);

    const same = previousPage.current === key;
    let cancelled = false;
    const target = anchor ? document.getElementById(anchor) : null;
    if (visit.top != null) window.scrollTo(0, visit.top);
    else if (target && section.contains(target)) {
      scrollInto(target, same);
      if (!same && document.fonts.status !== 'loaded') {
        const initial = scrollY;
        void document.fonts.ready.then(() => {
          if (!cancelled && target.isConnected && Math.abs(scrollY - initial) < 4) scrollInto(target);
        });
      }
    } else motion.move(0, same);
    if (!same && visit.mode !== 'first' && !motion.quiet()) {
      reveal(section, visit.mode);
    }
    const update = trackSections();
    previousPage.current = key;
    let frame = 0,
      timer = 0;
    const scroll = () => {
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0;
          update();
        });
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (!document.querySelector('dialog[open]')) life.current.save();
      }, 240);
    };
    update();
    scroll();
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('resize', scroll);
    return () => {
      cancelled = true;
      groups.forEach((g, i) => {
        if (g.open) expanded.add(key + '-' + i);
        else expanded.delete(key + '-' + i);
      });
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('resize', scroll);
    };
  }, [visit, key, title, anchor, reading]);
  const resume = last.current && byHref.get(last.current.href);
  return {
    current,
    last,
    title,
    back,
    follow,
    go,
    top: atTop,
    entry: () => book.catalogue[Number(activeId())],
    resume: resume && last.current ? { title: resume.title, mark: last.current.mark } : null,
  };
}

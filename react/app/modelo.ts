import type { Preferencia } from './fondo';
import rawBook from './generado/libro.json?raw';
import { SCREEN_READER } from './voz.js';
export type Prefs = {
  theme: Preferencia;
  align: 'left' | 'justify';
  line: number;
  scale: number;
  voice: string;
  rate: number;
};
export type DialogName =
  'more' | 'advanced' | 'screen' | 'install' | 'jump' | 'copy' | 'delete' | 'decade' | 'copias' | 'lectura';
export type NodeData = string | [string, Record<string, string>, NodeData[]];
type Link = { href: string; title: string; hint: string };
export type Entry = {
  key: string;
  chapter: string;
  title: string;
  href: string;
  words: string;
  name: string;
};
export type Mystery = { title: string; reference: string; fruit: string };
export const book: {
  chapters: Record<string, { title: string; body: NodeData }>;
  catalogue: Entry[];
  home: (Link & { number: string })[];
  rosary: Link[];
  mysteries: Mystery[][];
  ending: string;
  tabs: { href: string; title: string; d: string }[];
  icons: { focus: string; rosary: string; angelus: string };
  index: { letter: string; id: string; items: { title: string; href: string; italic: boolean }[] }[];
} = JSON.parse(rawBook);
// Las preguntas forman parte del examen y las dos versiones del salmo
// comparten acceso. El catálogo completo se mantiene para búsquedas y marcadores.
export const menuExamen = [
  { href: 'c12/c12-h1', title: 'Examen de conciencia' },
  { href: 'c12/c12-h3', title: 'Acto de contrición' },
  { href: 'c12/c12-h4', title: 'Salmo 50' },
  { href: 'c12/c12-h6', title: 'Letanías de la humildad' },
];
export function indiceCapitulo(key: string) {
  return key === 'c12' ? menuExamen : book.catalogue.filter((entry) => entry.key === key);
}
export const byHref = new Map(book.catalogue.map((e) => [e.href, e]));
export const valid = new Set(byHref.keys());
export const paths = new Map(book.tabs.map((t) => [t.href, t.d]));
export const titles: Record<string, string> = {
  index: 'Libro de oraciones',
  editar: 'Editar oración', plan: 'Mi plan de vida', guia: 'Santo Rosario', lectura: 'Lectura espiritual', propia: 'Mi oración', personalizar:'Personalizar',
  buscar: 'Buscar',
  rosario: 'Santo Rosario',
  favoritas: 'Favoritas',
  intenciones: 'Intenciones',
  ...Object.fromEntries(Object.entries(book.chapters).map(([k, c]) => [k, c.title])),
};
export function parseRoute(hash: string) {
  let path = '';
  try {
    path = decodeURIComponent(hash.replace(/^#/, ''));
  } catch {}
  if (/^c\d\d-h\d+$/.test(path)) path = path.slice(0, 3) + '/' + path;
  const [key, anchor = ''] = path.split('/');
  if (!Object.hasOwn(titles, key)) return { key: 'index', anchor: '', reading: false };
  return {
    key,
    anchor: /^[a-z0-9-]+$/i.test(anchor) ? anchor : '',
    reading: Object.hasOwn(book.chapters, key),
  };
}
export const apple =
  /iPad/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    ? 'iPad'
    : /iPhone|iPod/.test(navigator.userAgent)
      ? 'iPhone'
      : '';
export const hasSpeech = Boolean(window.speechSynthesis && window.SpeechSynthesisUtterance);
export const audio = Boolean(hasSpeech || apple);
export const defaults: Prefs = {
  theme: 'auto',
  align: 'justify',
  line: 1.62,
  scale: 1,
  rate: 1,
  voice: !hasSpeech && apple ? SCREEN_READER : '',
};

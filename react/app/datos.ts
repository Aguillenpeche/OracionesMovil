import { inicioVida, recuperarVida, nuevoDia, contadorClasico, type Vida } from './vidaDatos.ts';
import { escribirConjunto } from './escritura.js';
export type Intention = { id: string; n: string; i: string };
export type Personal = {
  vida: Vida;
  favorites: string[];
  intentions: Intention[];
  day: string;
  done: string[];
  imported: boolean;
};
export const newId = () =>
  crypto.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
export const namespace = () => 'oraciones-react-1:' + new URL('./', location.href).pathname + ':';
function stored(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}
export function read<T>(key: string, fallback: T): T {
  return (stored(namespace() + key) ?? fallback) as T;
}
export function keep(key: string, value: unknown) {
  try {
    localStorage.setItem(namespace() + key, JSON.stringify(value));
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('oraciones-guardado'));
    return true;
  } catch {
    return false;
  }
}
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const object = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
const string = (v: unknown) => (typeof v === 'string' ? v : '');

export function normalize(raw: unknown, today: string, valid: ReadonlySet<string>): Personal {
  const data = object(raw);
  const favorites = [
    ...new Set(
      list(data.favorites)
        .map(string)
        .filter((k) => valid.has(k)),
    ),
  ];
  const ids = new Set<string>();
  const intentions: Intention[] = [];
  for (const rawItem of list(data.intentions)) {
    const item = object(rawItem),
      n = string(item.n).trim(),
      i = string(item.i).trim(),
      id = string(item.id);
    if (!n || !id || ids.has(id)) continue;
    ids.add(id);
    intentions.push({ n, i, id });
  }
  const done =
    data.day === today
      ? [
          ...new Set(
            list(data.done)
              .map(string)
              .filter((id) => ids.has(id)),
          ),
        ]
      : [];
  return { vida: inicioVida(), favorites, intentions, day: today, done, imported: data.imported === true };
}
export function startDay(data: Personal, day: string): Personal {
  return data.day === day ? data : { ...data, day, done: [], vida: nuevoDia(data.vida) };
}
// Las dos ediciones anteriores guardaban las intenciones en formatos distintos.
// Se consulta únicamente el almacenamiento local y se escribe solo en esta edición.
export function previous(day: string, valid: ReadonlySet<string>) {
  const prefix = 'oraciones-movil-1:' + new URL('../', location.href).pathname + ':';
  const mobile = object(stored(prefix + 'hoy'));
  const legacy = object(stored('or-intenc-dia'));
  const current = normalize(
    {
      favorites: stored(prefix + 'favoritas'),
      intentions: stored(prefix + 'intenciones'),
      day: mobile.day,
      done: mobile.ids,
    },
    day,
    valid,
  );
  const old = normalize(
    {
      favorites: list(stored('or-favs')).map((f) => object(f).k),
      intentions: list(stored('or-intenc')).map((v) => {
        const t = object(v);
        return { ...t, id: String(t.id ?? newId()) };
      }),
      day: legacy.d === day.split('-').map(Number).join('-') ? day : '',
      done: list(legacy.ids).map(String),
    },
    day,
    valid,
  );
  return combine(current, old);
}
export function combine(current: Personal, earlier: Personal): Personal {
  const favorites = [...new Set([...current.favorites, ...earlier.favorites])];
  const intentions = [...current.intentions],
    done = new Set(current.done);
  for (const entry of earlier.intentions) {
    let target = intentions.find((t) => t.n === entry.n && t.i === entry.i);
    if (!target) {
      target = { ...entry, id: newId() };
      intentions.push(target);
    }
    if (earlier.day === current.day && earlier.done.includes(entry.id)) done.add(target.id);
  }
  return { ...current, favorites, intentions, done: [...done], imported: true };
}

export function cargarPersonal(hoy: string, valid: ReadonlySet<string>): Personal {
  const estado = normalize(read('datos', null), hoy, valid);
  try {
    estado.vida = recuperarVida(read('vida', null), read('rosario', null), hoy, valid);
  } catch {
    // Conservamos los datos originales si un dato adicional no es legible.
  }
  return estado;
}

export function guardarPersonal(estado: Personal) {
  const prefijo = namespace();
  const { vida, ...datos } = estado;
  try {
    escribirConjunto(localStorage, {
      [prefijo + 'datos']: datos,
      [prefijo + 'vida']: { ...vida, day: datos.day },
      [prefijo + 'rosario']: contadorClasico(vida.guia),
    });
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('oraciones-guardado'));
    return true;
  } catch {
    return false;
  }
}

import { validarVida, inicioVida, nuevoDia, type Vida } from './vida';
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
export const namespace = () => 'oraciones-prueba-1:' + new URL('./', location.href).pathname + ':';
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
  let vida:Vida;
  try { vida=validarVida(data.vida,valid); } catch { vida=inicioVida(); }
  if(data.day!==today)vida=nuevoDia(vida);
  return { vida, favorites, intentions, day: today, done, imported: data.imported === true };
}
export function startDay(data: Personal, day: string): Personal {
  return data.day === day ? data : { ...data, day, done: [], vida:nuevoDia(data.vida) };
}

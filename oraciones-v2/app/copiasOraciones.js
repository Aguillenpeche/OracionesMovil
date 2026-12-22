import { validarVida, recuperarVida, nuevoDia } from './vidaDatos.ts';
import { crearHistorial, diaLocal } from './historial.js';
import { escribirConjunto } from './escritura.js';
import { abrir, cifrar, descifrar } from './archivo.js';
import { fullDate, now } from '../../utilidades.js';

function comprobar(ok) {
  if (!ok) throw Error('Copia incompleta');
}
const texto = (s, n = 4096) => typeof s === 'string' && s.length <= n;
function unicos(items, prueba) {
  comprobar(Array.isArray(items) && items.every(prueba) && new Set(items).size === items.length);
  return items.slice();
}
export function validarLibro({ datos, ajustes, ultima, rosario, vida }, valid) {
  const { day, imported } = datos;
  comprobar(
    typeof day === 'string' &&
      fullDate(day) &&
      typeof imported === 'boolean' &&
      Array.isArray(datos.intentions),
  );
  const ids = new Set();
  const intentions = datos.intentions.map(({ id, n, i }) => {
    comprobar(texto(id, 256) && id.trim() && !ids.has(id) && texto(n) && n.trim() && texto(i));
    ids.add(id);
    return { n, i, id };
  });
  const done = unicos(datos.done, (id) => ids.has(id));
  const favorites = unicos(datos.favorites, (h) => valid.has(h));
  const { theme, align, line, scale, voice, rate } = ajustes;
  comprobar(
    ['auto', 'blanco', 'claro', 'noche'].includes(theme) &&
      ['left', 'justify'].includes(align) &&
      [1.45, 1.62, 1.85].includes(line) &&
      Number.isFinite(scale) &&
      scale >= 0.88 &&
      scale <= 1.56 &&
      texto(voice) &&
      [0.8, 1, 1.2].includes(rate),
  );
  if (ultima !== null) {
    const { href, mark } = ultima;
    comprobar(
      valid.has(href) &&
        texto(mark, 200) &&
        (mark === href ||
          (/^c\d\d\/[\w-]+$/i.test(mark) && mark.split('/')[0] === href.split('/')[0])),
    );
    ultima = { href, mark };
  }
  if (rosario !== null) {
    const { day, group, decade, count } = rosario;
    comprobar(
      typeof day === 'string' &&
        fullDate(day) &&
        [group, decade, count].every((n) => Number.isInteger(n) && n >= 0) &&
        group <= 3 &&
        decade <= 4 &&
        count <= 10,
    );
    rosario = { day, group, decade, count };
  }
  if (vida !== undefined) comprobar(vida && typeof vida.day === 'string' && fullDate(vida.day));
  return {
    ...(vida === undefined ? {} : { vida: { ...validarVida(vida, valid), day: vida.day } }),
    datos: { favorites, intentions, day, done, imported },
    ajustes: { theme, align, line, scale, voice, rate },
    ultima,
    rosario,
  };
}
export function paraHoy(origen, hoy) {
  const datos = origen.datos.day === hoy ? origen.datos : { ...origen.datos, day: hoy, done: [] };
  const resultado = { ...origen, datos, rosario: origen.rosario?.day === hoy ? origen.rosario : null };
  if (origen.vida && origen.vida.day !== hoy)
    resultado.vida = { ...nuevoDia(origen.vida), day: hoy };
  return resultado;
}
// Recuperar solo lo que falta conserva lo que se ha escrito después de la fecha elegida.
export function sumarIntenciones(actual, copia) {
  const { datos } = actual;
  const intentions = [...datos.intentions];
  const vistos = new Set(intentions.map((x) => JSON.stringify([x.n, x.i])));
  const done = new Set(datos.done);
  for (const x of copia.datos.intentions) {
    const k = JSON.stringify([x.n, x.i]);
    if (vistos.has(k)) continue;
    vistos.add(k);
    const id = crypto.randomUUID();
    intentions.push({ ...x, id });
    if (copia.datos.day === datos.day && copia.datos.done.includes(x.id)) done.add(id);
  }
  return { ...actual, datos: { ...datos, intentions, done: [...done] } };
}
export function hayEdicion(antes, despues) {
  if (!antes) return false;
  if (antes.vida?.propias.some(p => !despues.vida?.propias.some(q =>
    q.id === p.id && q.titulo === p.titulo && q.texto === p.texto
  ))) return true;
  const nuevas = new Map(despues.datos.intentions.map((i) => [i.id, i]));
  return antes.datos.intentions.some(
    (i) => nuevas.get(i.id)?.n !== i.n || nuevas.get(i.id)?.i !== i.i,
  );
}
function describir({ datos, vida }) {
  const propias = vida?.propias.length || 0;
  const n = datos.intentions.length,
    m = datos.favorites.length;
  return (
    n +
    (n === 1 ? ' intención' : ' intenciones') +
    ' · ' +
    m +
    (m === 1 ? ' favorita' : ' favoritas') +
    (propias ? ' · ' + propias + (propias === 1 ? ' oración propia' : ' oraciones propias') : '')
  );
}
export function copiasOraciones(prefijo, defaults, valid, actualizar) {
  const local = crearHistorial(prefijo);
  const validar = (d) => validarLibro(d, valid);
  let fallo = false,
    anterior = null,
    cola = Promise.resolve();
  function leer() {
    const valor = (k, inicial) => {
      const s = localStorage.getItem(prefijo + k);
      return s === null ? inicial : JSON.parse(s);
    };
    return paraHoy(
      validar({
        datos: valor('datos', {
          favorites: [],
          intentions: [],
          day: now(),
          done: [],
          imported: false,
        }),
        ajustes: { ...defaults, ...valor('ajustes', {}) },
        ultima: valor('ultima', null),
        rosario: valor('rosario', null),
        vida: valor('vida', undefined),
      }),
      now(),
    );
  }
  const guardar = (tipo, d) => local.guardar(tipo, JSON.stringify(d), describir(d));
  function automatica() {
    // Se toma la instantánea al recibir el cambio, incluso si hay otra escritura pendiente.
    let actual;
    try {
      actual = leer();
    } catch {
      fallo = true;
      return cola;
    }
    const previo = anterior;
    anterior = actual;
    cola = cola
      .then(async () => {
        if (hayEdicion(previo, actual)) await guardar('edicion', previo);
        await guardar('automatica', actual);
      })
      .then(
        () => {
          fallo = false;
        },
        () => {
          fallo = true;
        },
      );
    return cola;
  }
  return {
    iniciar() {
      const volver = () => {
        if (!document.hidden) automatica();
      };
      const cambio = (e) => {
        if (e.key?.startsWith(prefijo)) automatica();
      };
      automatica();
      document.addEventListener('visibilitychange', volver);
      window.addEventListener('oraciones-guardado', automatica);
      window.addEventListener('storage', cambio);
      return () => {
        document.removeEventListener('visibilitychange', volver);
        window.removeEventListener('oraciones-guardado', automatica);
        window.removeEventListener('storage', cambio);
      };
    },
    async listar() {
      await cola;
      return {
        filas: await local.listar(),
        aviso: fallo
          ? 'No se pudo actualizar la copia automática. Descarga una copia para conservar tus intenciones.'
          : '',
      };
    },
    crear: () => guardar('manual', leer()),
    async preparar(fila) {
      const datos = validar(JSON.parse(await local.leer(fila.id)));
      return { datos, fecha: fila.fecha, detalle: describir(datos) };
    },
    abrir,
    async archivo(sobre, frase) {
      const copia = await descifrar(sobre, frase);
      const datos = validar(copia.datos);
      return { datos, fecha: copia.fecha, detalle: describir(datos) };
    },
    async descargar(frase) {
      const fecha = Date.now();
      return {
        datos: await cifrar(leer(), frase, fecha),
        nombre:
          'oraciones-' +
          diaLocal(fecha) +
          '-' +
          new Date(fecha).toTimeString().slice(0, 8).replaceAll(':', '') +
          '.json',
      };
    },
    async restaurar(copia, soloIntenciones = false) {
      await cola;
      const origen = paraHoy(validar(copia.datos), now());
      const antes = leer();
      const nuevo = soloIntenciones ? sumarIntenciones(antes, origen) : origen;
      const anadidas = nuevo.datos.intentions.length - antes.datos.intentions.length;
      if (soloIntenciones && !anadidas) return 0;
      const texto = JSON.stringify(antes);
      await guardar('seguridad', antes);
      if (JSON.stringify(leer()) !== texto) throw Error('Cambio simultáneo');
      // Si se restaura una copia anterior a 0.3, el contador pasa a la guía
      // y el plan se inicia con sus valores por defecto. Se conserva «Antes de restaurar».
      if (!soloIntenciones && !nuevo.vida)
        nuevo.vida = { ...recuperarVida(null, nuevo.rosario, now(), valid), day: now() };
      const cambios = soloIntenciones ? { datos: nuevo.datos } : nuevo;
      escribirConjunto(
        localStorage,
        Object.fromEntries(Object.entries(cambios).map(([k, v]) => [prefijo + k, v])),
      );
      anterior = nuevo;
      actualizar(nuevo);
      await automatica();
      return anadidas;
    },
  };
}

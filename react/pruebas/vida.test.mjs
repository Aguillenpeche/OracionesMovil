import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cargarPersonal, guardarPersonal, namespace } from '../app/datos.ts';
import { inicioVida, recuperarVida, validarVida } from '../app/vidaDatos.ts';
import { validarLibro, paraHoy, hayEdicion } from '../app/copiasOraciones.js';

const libro = JSON.parse(readFileSync('app/generado/libro.json', 'utf8'));
const valid = new Set(libro.catalogue.map(({href}) => href));
const day = '2026-12-18';
const datos = {
  day, favorites: ['c07/c07-h1'], intentions: [{id: 'ejemplo', n: 'Ejemplo', i: ''}],
  done: ['ejemplo'], imported: true,
};
const rosario = { day, group: 2, decade: 1, count: 3 };

test('La versión anterior sigue leyendo sus datos y puede guardar sin borrar el plan', (t) => {
  globalThis.location = new URL('https://ejemplo.test/OracionesMovil/react/iphone.html');
  const prefijo = namespace();
  const previa = 'oraciones-prueba-1:/OracionesMovil/prueba/:datos';
  const memoria = new Map([
    [prefijo + 'datos', JSON.stringify(datos)],
    [prefijo + 'rosario', JSON.stringify(rosario)],
    [previa, JSON.stringify({ ...datos, favorites: [] })],
  ]);
  globalThis.localStorage = {
    getItem: k => memoria.get(k) ?? null,
    setItem: (k, v) => memoria.set(k, v),
    removeItem: k => memoria.delete(k),
  };
  t.after(() => {
    delete globalThis.location;
    delete globalThis.localStorage;
  });
  assert.equal(prefijo, 'oraciones-react-1:/OracionesMovil/react/:');
  const inicial = new Map(memoria);
  const actual = cargarPersonal(day, valid);
  assert.deepEqual(inicial, memoria);
  assert.equal(actual.vida.guia.cuenta, 3);
  assert.equal(actual.vida.guia.misterio, 1);
  actual.vida.guia.intenciones[1] = 'ejemplo';
  actual.vida.guia.cuenta++;
  actual.vida.plan[0].hecha = true;
  actual.vida.propias.push({ id: 'uno', titulo: 'Título', texto: 'Ejemplo' });
  assert.ok(guardarPersonal(actual));
  assert.deepEqual(JSON.parse(memoria.get(prefijo + 'datos')), datos);
  assert.deepEqual(JSON.parse(memoria.get(prefijo + 'rosario')), { ...rosario, count: 4 });
  assert.equal(inicial.get(previa), memoria.get(previa));
  memoria.set(prefijo + 'datos', JSON.stringify({ ...datos, favorites: [] }));
  const siguiente = cargarPersonal('2026-12-19', valid);
  assert.equal(siguiente.vida.propias[0].texto, 'Ejemplo');
  assert.deepEqual(siguiente.favorites, []);
  assert.equal(siguiente.vida.guia.cuenta, 4);
  assert.equal(siguiente.vida.guia.intenciones[1], 'ejemplo');
  assert.equal(siguiente.vida.plan[0].hecha, false);
  assert.deepEqual(siguiente.done, []);
});

test('El plan se reinicia por fecha y la guía conserva el misterio en las copias', () => {
  const vida = { ...recuperarVida(null, rosario, day, valid), day };
  vida.plan[1].hecha = true;
  vida.propias.push({id:'uno', titulo:'Título', texto:'Ejemplo'});
  vida.carpetas.push({id:'dos', nombre:'Carpeta', refs:['propia/uno']});
  const ajustes = {theme:'noche', align:'left', line:1.62, scale:1, voice:'', rate:1};
  const copia = validarLibro({ datos, ajustes, rosario, ultima:null, vida }, valid);
  const siguiente = paraHoy(copia, '2026-12-19');
  assert.deepEqual(siguiente.vida.guia, vida.guia);
  assert.deepEqual(siguiente.vida.carpetas, vida.carpetas);
  assert.equal(copia.vida.plan[1].hecha, true);
  assert.equal(siguiente.vida.plan[1].hecha, false);
  assert.equal(hayEdicion(copia, siguiente), false);
  siguiente.vida = { ...inicioVida(), day: siguiente.datos.day };
  assert.equal(hayEdicion(copia, siguiente), true);
  assert.equal(recuperarVida(null, rosario, '2026-12-19', valid).guia, null);
});

test('Las copias rechazan enlaces ajenos, referencias inexistentes y contadores fuera de rango', () => {
  const invalida = inicioVida();
  invalida.carpetas.push({id:'uno',nombre:'Ejemplo',refs:['propia/falta']});
  assert.throws(() => validarVida(invalida, valid));
  invalida.carpetas[0].refs = ['https://ejemplo.test'];
  assert.throws(() => validarVida(invalida, valid));
  const curso = recuperarVida(null, rosario, day, valid);
  curso.guia.cuenta = 11;
  assert.throws(() => validarVida(curso, valid));
});

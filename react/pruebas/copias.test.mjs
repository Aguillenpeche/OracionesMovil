import test from 'node:test';
import assert from 'node:assert/strict';
import { rotar, diaLocal, agruparPorFecha } from '../app/historial.js';
import { escribirConjunto } from '../app/escritura.js';

test('La rotación mantiene 12 días distintos, el cambio anterior, 12 manuales y tres de seguridad', () => {
  let filas = [];
  function crear(tipo, dia) {
    const nueva = { tipo, dia, id: (filas.at(-1)?.id || 0) + 1 };
    const { previa, borrar } = rotar(filas, nueva);
    filas = filas.filter((f) => !borrar.includes(f));
    if (previa) previa.tipo = 'anterior';
    filas.push(nueva);
  }
  for (let n = 1; n <= 16; n++) {
    const dia = diaLocal(new Date(2026, 11, n, 0, 1));
    crear('automatica', dia);
    crear('manual', dia);
    crear('automatica', dia);
    crear('seguridad', dia);
  }
  const autos = filas.filter((f) => f.tipo === 'automatica');
  assert.equal(autos.length, 12);
  assert.equal(autos[0].dia, '2026-12-05');
  assert.equal(new Set(autos.map((f) => f.dia)).size, 12);
  for (const [k, v] of Object.entries({ anterior: 1, seguridad: 3, manual: 12 }))
    assert.equal(filas.filter((f) => f.tipo === k).length, v);
});

test('Si falta espacio a mitad de una restauración se recuperan los valores previos', () => {
  const estado = new Map([
    ['a', '"anterior"'],
    ['b', '"previo"'],
  ]);
  const almacen = {
    getItem: (k) => estado.get(k) ?? null,
    setItem: (k, v) => {
      if (k === 'b') throw Error('sin espacio');
      estado.set(k, v);
    },
    removeItem: (k) => estado.delete(k),
  };
  assert.throws(() => escribirConjunto(almacen, { a: 'a', n: 5, b: 'mucho más largo' }));
  assert.deepEqual(
    [...estado],
    [
      ['a', '"anterior"'],
      ['b', '"previo"'],
    ],
  );
});

import { validarLibro, paraHoy, hayEdicion, sumarIntenciones } from '../app/copiasOraciones.js';
import { cifrar, descifrar, comprobarArchivo } from '../app/archivo.js';
const valid = new Set(['c01/c01-h3']);
const ajustes = { theme: 'noche', align: 'left', scale: 1.08, line: 1.62, voice: '', rate: 1 };
const base = {
  datos: {
    favorites: ['c01/c01-h3'],
    intentions: [
      { id: 'p', n: 'Persona ficticia', i: 'Una intención privada' },
      { id: 's', n: 'Ejemplo dos', i: '' },
    ],
    day: '2026-12-15',
    done: ['p'],
    imported: false,
  },
  ajustes,
  ultima: { href: 'c01/c01-h3', mark: 'c01/c01-h3-p2' },
  rosario: { day: '2026-12-15', group: 1, decade: 4, count: 10 },
};
test('Se conservan los motivos, el orden, la lectura y las marcas del día. Al día siguiente solo caducan las marcas y el contador', () => {
  const copia = validarLibro(base, valid);
  assert.deepEqual(copia, base);
  const manana = paraHoy(copia, '2026-12-16');
  assert.deepEqual(manana.datos.done, []);
  assert.equal(manana.rosario, null);
  assert.deepEqual(manana.datos.intentions, base.datos.intentions);
  assert.deepEqual(manana.datos.favorites, base.datos.favorites);
  assert.deepEqual(manana.ultima, base.ultima);
});
test('La fusión no sustituye ni duplica intenciones y respeta las casillas de este día', () => {
  const actual = structuredClone(base);
  actual.datos.intentions[0].i = 'Un motivo nuevo';
  actual.datos.done = [];
  actual.ajustes.theme = 'claro';
  assert.ok(hayEdicion(base, actual));
  const mezcla = sumarIntenciones(actual, base);
  assert.equal(mezcla.datos.intentions.length, 3);
  assert.equal(mezcla.datos.intentions[0].i, 'Un motivo nuevo');
  assert.notEqual(mezcla.datos.intentions[2].id, 'p');
  assert.deepEqual(mezcla.datos.done, [mezcla.datos.intentions[2].id]);
  assert.deepEqual(mezcla.ajustes, actual.ajustes);
  assert.deepEqual(sumarIntenciones(mezcla, base), mezcla);
  assert.ok(!hayEdicion(actual, mezcla));
  assert.ok(hayEdicion(mezcla, actual));
  assert.deepEqual(sumarIntenciones(paraHoy(actual, '2026-12-16'), base).datos.done, []);
});
test('Se rechazan datos incompletos, claves repetidas, casillas huérfanas, enlaces externos y contadores fuera de rango', () => {
  for (const cambiar of [
    (d) => {
      delete d.datos.intentions;
    },
    (d) => d.datos.intentions.push(d.datos.intentions[0]),
    (d) => d.datos.done.push('falta'),
    (d) => (d.datos.intentions[0].n = ''),
    (d) => d.datos.favorites.push('inexistente'),
    (d) => (d.ajustes.theme = 'ajeno'),
    (d) => (d.datos.day = '2026-02-31'),
    (d) => (d.ultima.mark = 'https://invalid.example'),
    (d) => (d.rosario.count = 11),
  ]) {
    const d = structuredClone(base);
    cambiar(d);
    assert.throws(() => validarLibro(d, valid));
  }
});
test('Cada archivo usa su propia sal y no revela los nombres. Una contraseña incorrecta o un archivo alterado no permiten descifrarlo', async () => {
  const frase = 'ficticia-de-prueba';
  const c = await cifrar(base, frase, 12345);
  const b = await cifrar(base, frase, 12345);
  assert.notEqual(c.sal, b.sal);
  assert.notEqual(c.iv, b.iv);
  assert.ok(!JSON.stringify(c).includes('Persona ficticia'));
  assert.ok(!JSON.stringify(c).includes('intención privada'));
  assert.deepEqual(await descifrar(c, frase), { datos: base, fecha: 12345 });
  await assert.rejects(descifrar(c, 'otra-distinta'));
  await assert.rejects(
    descifrar(
      { ...c, contenido: (c.contenido.startsWith('A') ? 'B' : 'A') + c.contenido.slice(1) },
      frase,
    ),
  );
  assert.throws(() => comprobarArchivo({ ...c, app: 'otro' }));
  await assert.rejects(cifrar(base, 'breve'));
});

test('El calendario agrupa por día local y conserva todas las copias, incluso a la misma hora', () => {
  const antes = new Date(2026, 11, 31, 23, 59, 59).getTime();
  const despues = antes + 1000;
  const filas = [
    { id: 1, fecha: antes, tipo: 'automatica' },
    { id: 2, fecha: despues, tipo: 'manual' },
    { id: 3, fecha: despues, tipo: 'seguridad' },
    { id: 4, fecha: despues + 1000, tipo: 'automatica' },
  ];
  const dias = agruparPorFecha(filas);
  assert.deepEqual([...dias.keys()], ['2027-01-01', '2026-12-31']);
  assert.deepEqual(dias.get('2027-01-01').map((f) => f.id), [4, 3, 2]);
  assert.deepEqual(dias.get('2026-12-31'), [filas[0]]);
  assert.equal(dias.has('2027-01-02'), false);
  assert.equal(agruparPorFecha([]).size, 0);
  assert.deepEqual(filas.map((f) => f.id), [1, 2, 3, 4]);
});

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { autor, buscar, canales, tituloFuente } from '../src/canales.js'
import { continuar, especiales, pistas, porId } from '../src/especiales.js'
import { validarCopia } from '../src/copias.js'
import inicial from '../src/inicial.json' with { type: 'json' }

test('Cinco listas completas en orden y 95 pistas sin duplicados', () => {
  assert.deepEqual(especiales.map(s => [s.origen.split('/').pop(), s.episodios.length]), [
    ['domingos-de-san-jose', 8],
    ['navidad', 9],
    ['adviento', 26],
    ['meditaciones-de-semana-santa', 5],
    ['octava-de-pascua', 47],
  ])
  assert.equal(pistas.length, 95)
  assert.equal(porId.size, pistas.length)
  assert.equal(pistas[0].titulo, 'I domingo de san José')
  assert.equal(pistas[7].titulo, 'Solemnidad de san José')
  assert.equal(pistas.at(-1).titulo, 'Solemnidad de Pentecostés')
  for (const s of especiales) {
    assert.ok(readFileSync(new URL('../public/series/' + s.id + '.svg', import.meta.url)).length)
    assert.equal(s.duracion, s.episodios.reduce((t, e) => t + e.duracion, 0))
    s.episodios.forEach((e, i) => {
      assert.equal(e.numero, i + 1)
      assert.equal(e.serie, s.id)
      assert.equal(e.coleccion, s.nombre)
      assert.ok(e.titulo.trim() && e.duracion > 0)
      assert.match(e.id, /^especial-\d+$/)
      assert.match(e.origen, /^https:\/\/soundcloud\.com\/meditaciones-fe-cristiana\/[a-z0-9-]+$/)
      const slug = e.origen.split('/').pop()
      assert.equal(e.audio, 'https://feeds.soundcloud.com/stream/' + e.id.slice(9) + '-meditaciones-fe-cristiana-' + slug + '.mp3')
    })
  }
})

test('Las especiales muestran el título de la colección y las diarias mantienen su canal', () => {
  for (const serie of especiales)
    for (const e of serie.episodios) assert.equal(tituloFuente(e), serie.nombre)
  for (const e of inicial) assert.equal(tituloFuente(e), autor(e.canal).nombre)
})

test('Las especiales se buscan por serie, autor o título sin alterar los dos canales diarios', () => {
  assert.equal(autor('especial').nombre, 'Opus Dei')
  assert.deepEqual(canales.map(c => c.id), ['diez', 'brage'])
  assert.deepEqual(buscar([...inicial, ...pistas], { canal: 'especial' }), pistas)
  assert.equal(buscar(pistas, { texto: 'OPUS DEI adviento' }).length, 26)
  assert.deepEqual(buscar(pistas, { texto: 'solemnidad jose' }), [pistas[7]])
  assert.deepEqual(buscar(pistas, { fecha: inicial[0].fecha }), [])
})

test('Cada colección recupera su propia pista, dando prioridad a la que está sonando', () => {
  const [jose, navidad, adviento] = especiales
  const p = { progreso: { 'diez-1': 40, [pistas[3].id]: 13, [pistas[8].id]: 42, [pistas[2].id]: 0 } }
  assert.equal(continuar(adviento, p), null)
  assert.equal(continuar(jose, p), pistas[3])
  assert.equal(continuar(navidad, p), pistas[8])
  p.progreso[pistas[5].id] = 4
  assert.equal(continuar(jose, p), pistas[5])
  p.episodio = pistas[1]
  p.posicion = 0
  p.activo = true
  assert.equal(continuar(jose, p), pistas[1])
  assert.equal(continuar(navidad, p), pistas[8])
  p.activo = false
  p.posicion = 10
  assert.equal(continuar(jose, p), pistas[1])
  p.posicion = p.episodio.duracion
  assert.equal(continuar(jose, p), pistas[5])
})

test('La copia recupera notas y favoritas mixtas usando solo las direcciones del catálogo', () => {
  const e = { ...pistas[4], audio: 'https://example.org/falso', origen: 'https://example.org/falso' }
  const d = inicial[0]
  const copia = {
    favoritas: { [e.id]: e, [d.id]: d },
    notas: { [e.id]: { e, texto: 'Mi nota', cuando: 100 } },
    aspecto: { letra: 1, tema: 0 },
  }
  const datos = validarCopia(copia)
  assert.deepEqual(datos.favoritas[e.id], pistas[4])
  assert.equal(datos.favoritas[d.id].titulo, d.titulo)
  assert.equal(datos.notas[e.id].texto, 'Mi nota')
  assert.equal(datos.notas[e.id].e.origen, pistas[4].origen)
  copia.favoritas['especial-0'] = { ...e, id: 'especial-0' }
  assert.throws(() => validarCopia(copia), /incorrectos/)
})

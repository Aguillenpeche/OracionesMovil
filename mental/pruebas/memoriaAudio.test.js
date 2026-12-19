import test from 'node:test'
import assert from 'node:assert/strict'
import { memoriaAudio, recuperarAudio } from '../src/memoriaAudio.js'
import inicial from '../src/inicial.json' with { type: 'json' }
import { pistas } from '../src/especiales.js'

function dispositivo() {
  let registro = null
  let escrituras = 0
  function iniciar() {
    return memoriaAudio(recuperarAudio(registro), (clave, valor) => {
      assert.equal(clave, 'reproductor')
      escrituras++
      registro = structuredClone(valor)
      return true
    })
  }
  return { iniciar, recuperar: () => recuperarAudio(registro), total: () => escrituras }
}

test('El último segundo está disponible aunque no haya pausa ni aviso de salida', () => {
  for (const e of [inicial[0], pistas[0]]) {
    const d = dispositivo()
    const m = d.iniciar()
    m.registrar(e, 0, e.duracion)
    m.registrar(e, 19.2, e.duracion)
    m.registrar(e, 19.9, e.duracion)
    assert.equal(d.total(), 2)
    assert.deepEqual(d.recuperar(), { e, segundo: 19, duracion: e.duracion })
    const nuevo = d.iniciar()
    nuevo.registrar(e, 19, e.duracion)
    assert.equal(d.total(), 2)
    nuevo.quitar()
    assert.equal(d.recuperar(), null)
  }
})

test('Un retroceso y un cambio de pista sustituyen el punto de escucha anterior', () => {
  const d = dispositivo()
  const m = d.iniciar()
  m.registrar(pistas[0], 95.1, 200)
  m.registrar(pistas[0], 10.1, 200)
  assert.equal(d.recuperar().segundo, 10)
  m.registrar(inicial[0], 10.1, 200)
  m.registrar(inicial[0], NaN, 200)
  assert.deepEqual(d.recuperar(), { e: inicial[0], segundo: 10, duracion: 200 })
  m.quitar()
  m.registrar(inicial[0], 0, 200)
  assert.equal(d.recuperar().segundo, 0)
})

test('No se cargan pistas inválidas, enlaces ajenos ni posiciones fuera de la grabación', () => {
  const datos = { e: inicial[0], segundo: 31, duracion: 45 }
  for (const cambio of [
    { e: null },
    { segundo: -1 },
    { segundo: '11' },
    { segundo: 45 },
    { e: { ...datos.e, audio: 'https://example.org/otro.mp3' } },
    { e: { ...pistas[0], id: 'especial-falsa' } },
  ]) assert.equal(recuperarAudio({ ...datos, ...cambio }), null)
  assert.equal(recuperarAudio(null), null)
  const especial = { ...pistas[0], audio: 'https://example.org/suplantada' }
  assert.equal(recuperarAudio({ ...datos, e: especial }).e.audio, pistas[0].audio)
})

test('Un fallo del almacenamiento no da por guardado el punto de escucha', () => {
  let cuenta = 0
  const m = memoriaAudio(null, () => ++cuenta > 1)
  for (let i = 0; i < 3; i++) m.registrar(pistas[0], 22, 400)
  assert.equal(cuenta, 2)
})

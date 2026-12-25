import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cabeceraAudio, estadoPista, etiquetaVelocidad, segundoEnAro } from '../src/reproductor.js'

test('El reproductor muestra el título de Palabra de Vida con su fecha y su lectura', () => {
  const cabecera = cabeceraAudio({
    canal: 'palabra',
    titulo: 'Domingo 13 de diciembre - Juan 1, 6-8. 19-28. En medio de vosotros hay uno que no conocéis',
  })
  assert.deepEqual(cabecera, {
    titulo: 'En medio de vosotros hay uno que no conocéis',
    referencia: 'Juan 1, 6-8. 19-28',
    detalle: 'Domingo 13 de diciembre · Juan 1, 6-8. 19-28',
  })
  assert.equal(cabeceraAudio({ canal: 'palabra', titulo: 'Meditación de Navidad' }).titulo,
    'Meditación de Navidad')
})

test('El anillo comienza arriba y recorre el audio en sentido horario', () => {
  assert.equal(segundoEnAro(0, -50, 200), 0)
  assert.equal(segundoEnAro(50, 0, 200), 50)
  assert.equal(segundoEnAro(0, 50, 200), 100)
  assert.equal(segundoEnAro(-50, 0, 200), 150)
})

test('El progreso muestra el estado de su propia pista y el punto guardado de las demás', () => {
  const primera = { id: 'primera', duracion: 180 }
  const segunda = { id: 'segunda', duracion: 120 }
  const p = {
    episodio: primera, duracion: 175, posicion: 60, estado: 'cargando', activo: true,
    progreso: { segunda: 30 },
  }
  assert.deepEqual(estadoPista(primera, p), {
    duracion: 175, posicion: 60, estado: 'cargando', activo: true,
  })
  assert.deepEqual(estadoPista(segunda, p), {
    duracion: 120, posicion: 30, estado: 'pausa', activo: false,
  })
  assert.equal(estadoPista(primera, { ...p, posicion: 200 }).posicion, 175)
  assert.equal(estadoPista(primera, { ...p, posicion: -1 }).posicion, 0)
  assert.equal(etiquetaVelocidad(1.25), '1,25×')
})

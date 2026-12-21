import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { seleccion, pendientes, siguienteEn } from '../src/escucha.js'
import { episodios, canales } from '../src/canales.js'

const fichero = ruta => readFileSync(new URL('../' + ruta, import.meta.url), 'utf8')
const a = { id: 'a', canal: 'diez', duracion: 602 }
const b = { id: 'b', canal: 'diez', duracion: 632 }
const c = { id: 'c', canal: 'brage', duracion: 1038 }
const otra = { id: 'otra', canal: 'especial', duracion: 1200, serie: 'navidad' }
const lista = [a,b,c]
const biblioteca = [...lista, otra]

test('Inicio en una instalación nueva muestra sugerencias de ambos canales sin inventar historial', () => {
  const portada = seleccion(lista, biblioteca, { progreso: {} })
  assert.equal(portada.e, a)
  assert.deepEqual(portada.incompletos, [])
  assert.deepEqual(portada.sugeridos, [c,b])
})
test('Las escuchas se ordenan desde la más reciente y excluyen la pista activa, las completas y las ausentes', () => {
  const p = { episodio: c, progreso: { a: 12, otra: 47, c: 18, b: 631, ausente: 28 } }
  assert.deepEqual(pendientes(biblioteca,p), [otra,a])
  assert.deepEqual(seleccion(lista,biblioteca,p).incompletos, [otra,a])
  assert.deepEqual(pendientes(biblioteca,{ progreso: { b:2, a:0 } }), [])
})
test('Se puede volver a un audio especial sin duplicarlo en la portada', () => {
  const portada = seleccion(lista,biblioteca,{ episodio: otra, progreso: { otra: 55, b: 5 } })
  assert.equal(portada.e, otra)
  assert.deepEqual(portada.incompletos,[b])
  assert.deepEqual(seleccion(lista,biblioteca,{ progreso: { a: 303 } }).incompletos,[])
})
test('Los botones de pista respetan los límites de la lista', () => {
  assert.deepEqual(siguienteEn(lista,b), { anterior: a, siguiente: c })
  assert.equal(siguienteEn(lista,a).anterior, undefined)
  assert.equal(siguienteEn(lista,c).siguiente, undefined)
  assert.deepEqual(siguienteEn(lista,otra), {})
})
test('Las etiquetas de edición numeradas se omiten en los títulos', () => {
  const [,brage] = canales
  const [m] = episodios(brage,{ results:[{kind:'podcast-episode',episodeContentType:'audio',collectionId:brage.coleccion,
    trackId:8765,trackName:'1234. Prisas para servir (EDITADA2)',releaseDate:'2026-12-21T07:00:00Z',
    episodeUrl:'https://www.ivoox.com/ejemplo.mp3',trackTimeMillis:1220000}] })
  assert.equal(m.titulo, 'Prisas para servir')
})
test('La PWA y los datos de Esencial tienen identidad propia y ámbito relativo', () => {
  const m = JSON.parse(fichero('public/manifest.webmanifest'))
  for (const k of ['id','start_url','scope']) assert.equal(m[k], './')
  assert.match(fichero('src/almacen.js'),/prefijo = 'oracion-mental-esencial:v1:'/)
  assert.match(fichero('src/copias.js'),/crearHistorial\('oracion-mental-esencial:v1'\)/)
  assert.match(fichero('scripts/sw-base.js'),/prefijo = 'oracion-mental-esencial:' \+ base/)
  assert.match(fichero('src/index.html'),/oracion-mental-esencial:v1:aspecto/)
})

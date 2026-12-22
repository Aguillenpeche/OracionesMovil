import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { diaEnPortada, pendientes, siguienteEn } from '../src/escucha.js'
import { episodios, canales } from '../src/canales.js'

const fichero = ruta => readFileSync(new URL('../' + ruta, import.meta.url), 'utf8')
const a = { id: 'a', canal: 'diez', duracion: 602 }
const b = { id: 'b', canal: 'diez', duracion: 632 }
const c = { id: 'c', canal: 'brage', duracion: 1038 }
const otra = { id: 'otra', canal: 'especial', duracion: 1200, serie: 'navidad' }
const lista = [a,b,c]
const biblioteca = [...lista, otra]

test('La portada muestra las dos meditaciones de la fecha elegida sin sustituirlas por otros días', () => {
  const fecha='2026-12-22'
  const diarias = [{...a,fecha},{...c,fecha}]
  const catalogo = [...diarias,{...b,fecha:'2026-12-21'}, otra]
  assert.deepEqual(diaEnPortada(catalogo,fecha), {diarias, anteriores:[['2026-12-21',1]]})
  assert.deepEqual(diaEnPortada(catalogo,'2026-12-23').diarias,[])
  assert.deepEqual(diaEnPortada(catalogo,'2026-12-21').anteriores,[])
})
test('Los cinco días anteriores se agrupan por fecha incluso si hay varios episodios', () => {
  const catalogo=Array.from({length:7},(_,i)=>({...a,fecha:'2026-12-'+(21-i)}))
  catalogo.splice(5,0,{...b,fecha:'2026-12-17'})
  const {anteriores}=diaEnPortada(catalogo,'2026-12-22')
  assert.equal(anteriores.length,5)
  assert.deepEqual(anteriores[4],['2026-12-17',2])
})
test('Las escuchas se ordenan desde la más reciente y excluyen la pista activa, las completas y las ausentes', () => {
  const p = { episodio: c, progreso: { a: 12, otra: 47, c: 18, b: 631, ausente: 28 } }
  assert.deepEqual(pendientes(biblioteca,p), [otra,a])
  assert.deepEqual(pendientes(biblioteca,{ progreso: { b:2, a:0 } }), [])
})
test('Una meditación especial abierta queda en la barra y el resto se puede reanudar', () => {
  assert.deepEqual(pendientes(biblioteca,{ episodio: otra, progreso: { otra: 55, b: 5 } }),[b])
  assert.deepEqual(pendientes(biblioteca,{ progreso: { a: 303 } }),[a])
  assert.doesNotMatch(fichero('src/Portada.jsx'), /<Sonido|<Reproductor|<Onda/)
})
test('El borde, el degradado y el color del navegador comparten el mismo tono inicial', () => {
  const index = fichero('src/index.html')
  const m = JSON.parse(fichero('public/manifest.webmanifest'))
  assert.ok(index.includes('name="theme-color" content="'+m.theme_color+'"'))
  assert.ok(index.includes('--cielo:'+m.theme_color))
  assert.doesNotMatch(index,/black-translucent/)
  assert.match(fichero('src/esencial.css'),/--union: linear-gradient\(to bottom, var\(--cielo\)/)
  assert.match(fichero('src/estilo.css'),/background-color: var\(--cielo\)/)
})
test('La zona de estado conserva la base de color y los 12 px de la cabecera', () => {
  const marco = fichero('src/estilo.css')
  const fondo = fichero('src/fondo-fijo.css')
  assert.match(marco, /#color-estado,\s*\.color-estado-dialogo\s*\{[^}]*height: calc\(var\(--seguro\) \+ 12px \+ var\(--repintar, 0px\)\);[^}]*background-color: var\(--cielo\)/)
  assert.match(fondo, /html, body \{ background: var\(--cielo\) \}/)
  assert.match(fondo, /#root > header::after \{\s*background: [^;]*var\(--cielo\);/)
  assert.doesNotMatch(fondo, /html:root\s*\{[^}]*background-image/)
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

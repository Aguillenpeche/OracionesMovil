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
  assert.ok(fichero('src/estilo.css').includes('background-color: var(--cielo, #fff)'))
})
test('El borde del Misal queda fuera del contenido y se adapta al tema', () => {
  const css = fichero('src/estilo.css')
  assert.match(css, /@media \(display-mode: standalone\)[^]*#color-estado \{[^}]*height: 12px;[^}]*background-clip: text;/)
  assert.ok(fichero('src/fondo-fijo.css').includes('html, body { background: var(--cielo) }'))
  for (const p of ['src/main.jsx','src/index.html']) assert.ok(fichero(p).includes('meta[name=color-scheme]'))
})
test('La cabecera conserva la fila de Biblia y la acción propia sin reaccionar al desplazamiento', () => {
  const barra = fichero('src/Cabecera.jsx')
  const comun = fichero('src/menus/Cabecera.tsx')
  const css = fichero('src/menus/cabecera.css')
  assert.match(barra, /<CabeceraComun/)
  assert.doesNotMatch(comun + barra, /scrollY|addEventListener\(['"]scroll/)
  assert.match(css, /--em-alto-fila: 64px/)
  assert.match(css, /\.em-acciones \.aa [^}]*720 17px/)
  assert.match(css, /width: 44px;\s*height: 44px;/)
})
test('El temporizador va junto a Aa en portada y junto a los controles en el reproductor', () => {
  const barra = fichero('src/Cabecera.jsx')
  const comun = fichero('src/menus/Cabecera.tsx')
  assert.match(barra, /antesDeAa=\{portada && \(\s*<Boton label="Temporizador de oración"/)
  assert.match(barra, /aa=\{\{ abierto: aa, abrir: toggle \}\}/)
  assert.match(fichero('src/Reproductor.jsx'), /onClick=\{a\.cerrarAudio\}>Terminar/)
  assert.match(comun, /\{antesDeAa\}\s*\{aa && <BotonAa [^]*\{accion\}/)
  assert.doesNotMatch(comun, /<span aria-hidden="true"/)
})
test('El desenfoque se aplica fuera de los paneles del reproductor y respeta el borde de estado y el movimiento reducido', () => {
  const css = fichero('src/menus/desenfoque.css')
  assert.match(css, /#root:has\(dialog\[open\]:not\(\.panel-reproductor\)\) > :is\(header, main, footer, \.aviso-estado\)\s*\{\s*filter: var\(--em-filtro-pagina, blur\(8px\)\)/)
  assert.match(css, /dialog\[open\]::backdrop\s*\{\s*background: transparent/)
  assert.match(css, /dialog\.retirando:not\(\[open\]\)\s*\{\s*box-shadow: none/)
  assert.match(css, /prefers-reduced-motion: no-preference[^}]*transition: filter/)
  assert.match(css, /linear-gradient\(to bottom, var\(--cielo\) calc\(var\(--seguro\)/)
  for (const f of ['src/menus/Menus.tsx', 'src/paneles.jsx'])
    assert.match(fichero(f), /className="color-estado-dialogo" aria-hidden="true"/)
})
test('En iOS el fondo del diálogo se desenfoca una sola vez sin filtrar los botones', () => {
  const css = fichero('src/menus/desenfoque.css')
  const ios = css.split('@supports (-webkit-touch-callout: none)')[1]
  assert.ok(ios)
  assert.match(ios, /#root\s*\{\s*--em-filtro-pagina: none;/)
  assert.match(ios, /#root > main button\s*\{[^}]*appearance: none;/)
  assert.match(ios, /#root::before\s*\{[^}]*bottom: 0;[^}]*height: auto;[^}]*-webkit-backdrop-filter: blur\(8px\);\s*backdrop-filter: blur\(8px\);/)
  assert.match(css, /#root::before\s*\{[^}]*pointer-events: none;[^}]*visibility: hidden;/)
  assert.match(css, /#root:has\(dialog\[open\]:not\(\.panel-reproductor\)\)::before\s*\{\s*visibility: visible;\s*opacity: 1;/)
  assert.match(ios, /prefers-reduced-motion: no-preference[^}]*transition: opacity/)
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
  assert.match(fichero('src/almacen.js'),/prefijo = 'oracion-mental-v2:datos:'/)
  assert.match(fichero('src/copias.js'),/crearHistorial\('oracion-mental-v2:datos'\)/)
  assert.match(fichero('scripts/sw-base.js'),/prefijo = 'oracion-mental-v2:' \+ base/)
  assert.match(fichero('src/index.html'),/oracion-mental-v2:datos:aspecto/)
})

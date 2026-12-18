import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pantallas, enlaces, vector, arranque } from '../scripts/pantallas.js'

function comprobarPNG(archivo, ancho, alto) {
  const b = readFileSync('public/' + archivo)
  assert.equal(b.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', archivo)
  assert.equal(b.readUInt32BE(16), ancho, archivo)
  assert.equal(b.readUInt32BE(20), alto, archivo)
  assert.equal(b[25], 2, 'Se esperaba PNG RGB sin canal alfa en ' + archivo)
}
test('Cada pantalla tiene un nombre y una consulta únicos, en vertical y horizontal', () => {
  assert.equal(new Set(pantallas.map((p) => p.media)).size, pantallas.length)
  assert.equal(new Set(pantallas.map((p) => p.archivo)).size, pantallas.length)
  for (const p of pantallas) {
    comprobarPNG(p.archivo, p.ancho, p.alto)
    assert.ok(enlaces.includes('href="./' + p.archivo + '"'))
    assert.ok(pantallas.some((q) => q.ancho === p.alto && q.alto === p.ancho && p.dpr === q.dpr))
  }
  for (const nombre of ['1179x2556', '2556x1179', '1206x2622', '1640x2360', '2732x2048']) {
    assert.ok(enlaces.includes('vela-' + nombre + '.png'))
  }
})
test('El símbolo y el nombre se dibujan antes de descargar el código, la fuente o el catálogo', () => {
  const inicio = readFileSync('src/index.html', 'utf8')
  assert.ok(inicio.includes('<!-- PANTALLAS_IOS -->'))
  assert.ok(inicio.includes('<!-- MARCA_INICIAL -->'))
  assert.ok(inicio.indexOf('<!-- MARCA_INICIAL -->') < inicio.indexOf('id="root"'))
  assert.ok(inicio.includes('Volver a intentar'))
  assert.doesNotMatch(vector, /href=|<image|<text|<script/)
  assert.equal(vector.match(/<path /g)?.length, 5)
  const imagen = arranque(pantallas[0])
  assert.ok(imagen.includes('fill="#fff"'))
  assert.ok(imagen.includes(vector.slice(vector.indexOf('>') + 1, vector.lastIndexOf('</svg>'))))
})
test('El icono de iPhone se declara con su tamaño y el de Android tiene una variante adaptable', () => {
  const inicio = readFileSync('src/index.html', 'utf8')
  assert.match(inicio, /rel="apple-touch-icon" sizes="180x180" href=".\/vela-180.png"/)
  comprobarPNG('vela-180.png', 180, 180)
  const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'))
  assert.equal(manifest.id, './')
  assert.equal(manifest.background_color, '#ffffff')
  assert.ok(manifest.icons.some((i) => i.purpose === 'maskable'))
  for (const i of manifest.icons) comprobarPNG(i.src, ...i.sizes.split('x').map(Number))
})

test('La aplicación instalada mantiene la misma portada y el mismo centro que la imagen de iOS', () => {
  const inicio = readFileSync('src/index.html', 'utf8')
  assert.doesNotMatch(inicio, /\.hidden\s*=\s*true|#inicio\[hidden\]/)
  assert.match(inicio, /prefers-reduced-motion:no-preference/)
  assert.match(inicio, /@keyframes revelar-app/)
  const animacion = inicio.match(/@keyframes revelar-app[^\n]+/)[0]
  assert.doesNotMatch(animacion, /transform|translate|scale/)
  assert.match(inicio, /padding-bottom:var\(--franja,0px\)/)
})

test('El acceso de prueba tiene datos propios y un ámbito relativo', () => {
  const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'))
  assert.equal(manifest.short_name, 'Oración prueba')
  assert.equal(manifest.start_url, './')
  assert.equal(manifest.scope, './')
  for (const archivo of ['almacen.js', 'copias.js']) {
    const datos = readFileSync('src/' + archivo, 'utf8')
    assert.match(datos, /oracion-mental-prueba:v1/)
    assert.doesNotMatch(datos, /oracion-mental:v1/)
  }
})

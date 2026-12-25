import { crearRetroceso, entrar, sinReproductor } from '../src/navegacion.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { configurarGestos } from '../src/movil.js'
import { consultar } from '../src/actualizaciones.js'
import { reemplazar, validarCopia } from '../src/copias.js'
import { aplicarLectura, tamanoLectura, raizLectura } from '../src/lectura.js'
import { cifrar, descifrar } from '../src/archivo.js'
import { rotar } from '../src/historial.js'
import inicial from '../src/inicial.json' with { type: 'json' }

test('Un dedo desplaza y dos no amplían la pantalla', () => {
  const destino = new EventTarget()
  configurarGestos(destino)
  for (const tipo of ['touchstart', 'touchmove']) {
    for (const n of [1, 2, 3]) {
      const e = new Event(tipo, { cancelable: true })
      e.touches = Array(n)
      destino.dispatchEvent(e)
      assert.equal(e.defaultPrevented, n > 1)
    }
  }
  for (const tipo of ['gesturestart', 'gesturechange']) {
    assert.equal(destino.dispatchEvent(new Event(tipo, { cancelable: true })), false)
  }
})
test('Se puede editar y copiar el texto solo en campos editables', () => {
  const campo = new EventTarget()
  configurarGestos(campo)
  for (const tipo of ['selectstart', 'contextmenu', 'dragstart']) {
    for (const editable of [true, false]) {
      campo.matches = () => editable
      assert.equal(campo.dispatchEvent(new Event(tipo, { cancelable: true })), editable)
    }
  }
})
test('La confirmación de la versión tiene un límite aunque no conteste el navegador', async () => {
  const datos = { tipo: 'instalar-version', version: 'preparada' }
  assert.equal(await consultar(undefined, datos), null)
  assert.equal(await consultar({ postMessage() {} }, datos, 15), null)
  assert.equal(
    await consultar(
      {
        postMessage() {
          throw Error()
        },
      },
      datos,
    ),
    null,
  )
  const servicio = {
    postMessage(m, [canal]) {
      canal.postMessage({ ok: m.version === datos.version })
      canal.close()
    },
  }
  assert.deepEqual(await consultar(servicio, datos), { ok: true })
})
test('Cambiar el fondo conserva la medida exacta de las copias antiguas', () => {
  for (const letra of [0,1,2]) {
    const antes = { letra, tema:2 }
    const actualizado = aplicarLectura(antes, tamanoLectura(antes), 1, true)
    const { aspecto } = validarCopia({ ...ejemplo(), aspecto:actualizado })
    assert.equal(raizLectura(aspecto), [16,18,20][letra])
    assert.equal(tamanoLectura(aspecto), [20,23,25][letra])
    assert.equal(aspecto.tema, 1)
  }
})

test('Los 14 tamaños de Aa, la alineación y el interlineado se pueden restaurar', () => {
  let anterior = { letra:0, tema:2, linea:1.85 }
  for (let n=18; n<=31; n++) {
    const prefs = aplicarLectura(anterior, n, 3, false)
    const { aspecto } = validarCopia({ ...ejemplo(), aspecto:prefs })
    assert.deepEqual(aspecto, prefs)
    assert.equal(tamanoLectura(aspecto), n)
    if(n>18) assert.ok(raizLectura(aspecto)>raizLectura(anterior))
    anterior = aspecto
  }
  for (const cambio of [{tamano:17},{tamano:32},{tamano:20.1},{linea:9},{justificado:0}]) {
    assert.throws(() => validarCopia({ ...ejemplo(), aspecto:{...anterior,...cambio} }))
  }
})

function ejemplo() {
  const e = structuredClone(inicial[0])
  return {
    notas: { [e.id]: { e, texto: 'Una nota para probar', cuando: 1000 } },
    favoritas: { [e.id]: e },
    aspecto: { letra: 1, tema: 2 },
  }
}
test('La restauración valida el canal antes de modificar las notas', () => {
  const datos = ejemplo()
  assert.deepEqual(validarCopia(datos), datos)
  Object.values(datos.favoritas)[0].audio = 'https://example.org/episodio'
  assert.throws(() => validarCopia(datos))
  assert.throws(() => validarCopia({ ...ejemplo(), aspecto: { letra: 3, tema: 0 } }))
})
test('Una restauración sin espacio deja intactos los datos originales', () => {
  const almacen = new Map([
    ['app:notas', 'anterior'],
    ['app:aspecto', 'anterior'],
  ])
  const original = new Map(almacen)
  const disco = {
    getItem: (k) => almacen.get(k) ?? null,
    setItem(k, v) {
      if (k === 'app:aspecto') throw Error('Sin espacio')
      almacen.set(k, v)
    },
    removeItem: (k) => almacen.delete(k),
  }
  assert.throws(() => reemplazar(disco, 'app:', ejemplo()), /Sin espacio/)
  assert.deepEqual(almacen, original)
})
test('La copia del día conserva el cambio anterior y las copias manuales', () => {
  const a = { tipo: 'automatica', dia: '2026-12-16' }
  const b = { tipo: 'anterior' }
  const c = { tipo: 'manual' }
  assert.deepEqual(rotar([a, b, c], { ...a }), { previa: a, borrar: [b] })
  assert.deepEqual(rotar([a, b, c], { ...a, dia: '2026-12-17' }), { previa: undefined, borrar: [] })
})
test('El archivo protegido se puede recuperar únicamente con su contraseña', async () => {
  const datos = ejemplo()
  const clave = 'Solo para esta prueba'
  const archivo = await cifrar(datos, clave, 123)
  assert.equal(JSON.stringify(archivo).includes('Una nota para probar'), false)
  await assert.rejects(descifrar(archivo, 'Otra contraseña'))
  assert.deepEqual(await descifrar(archivo, clave), { datos, fecha: 123 })
})

test('El menú sigue disponible incluso cuando el navegador rechaza el historial', () => {
  let errores = 0
  const navegador = crearRetroceso({
    pushState() {
      errores++
      throw Error('Límite')
    },
  })
  assert.doesNotThrow(() => navegador.sincronizar(false))
  assert.equal(errores, 1)
  const instalada = crearRetroceso(null)
  assert.doesNotThrow(() => instalada.sincronizar(false))
})
test('Cambiar muchas veces de pestaña solo necesita un marcador', () => {
  const navegador = {
    state: null,
    veces: 0,
    pushState(estado) {
      this.state = estado
      this.veces++
    },
    back() {
      this.state = null
    },
  }
  const botones = crearRetroceso(navegador)
  for (let i = 0; i < 200; i++) botones.sincronizar(false)
  assert.equal(navegador.veces, 1)
  botones.sincronizar(true)
  botones.sincronizar(false)
  botones.retroceso(false, () =>
    assert.fail('Un cambio tardío no debe devolver al usuario a la pantalla previa'),
  )
  assert.equal(navegador.veces, 2)
})
test('Minimizar y volver a abrir desde una nota conserva la lista y no duplica el reproductor', () => {
  const buscar = { vista: 'buscar' }
  const nota = { vista: 'nota', id: 'uno' }
  const audio = { vista: 'player', id: 'uno' }
  let pila = entrar([], buscar, audio, 532)
  for (let i = 0; i < 15; i++) {
    pila = entrar(pila, audio, nota, 10)
    pila = entrar(pila, nota, audio, 25)
  }
  assert.deepEqual(pila, [
    { ...buscar, y: 532 },
    { ...nota, y: 25 },
  ])
  pila = entrar(pila, audio, nota, 0)
  assert.deepEqual(sinReproductor(pila), [{ ...buscar, y: 532 }])
})

function simularToques() {
  const doc = new EventTarget()
  doc.documentElement = { clientWidth: 393 }
  configurarGestos(doc)
  const boton = (y) => ({
    y,
    isConnected: true,
    closest() { return this },
    getBoundingClientRect() { return { left: 325, right: 369, top: this.y, bottom: this.y + 44 } },
  })
  const actualizar = boton(249)
  const favorita = boton(308)
  doc.elementFromPoint = () => actualizar
  actualizar.contains = n => n === actualizar
  const emitir = (tipo, destino, props) => {
    const e = Object.assign(new Event(tipo, { cancelable: true }), props)
    doc.closest = () => destino
    return doc.dispatchEvent(e)
  }
  const toque = { identifier: 1, clientX: 350, clientY: 271 }
  return {
    doc, actualizar, favorita,
    pulsar: (b) => emitir('touchstart', b, { touches: [toque] }),
    deslizar: (b) => emitir('touchmove', b, { touches: [{ ...toque, clientY: 310 }] }),
    soltar: (b) => emitir('touchend', b, { touches: [], changedTouches: [toque] }),
    clic: (b, detail = 1) => emitir('click', b, { detail }),
  }
}
test('Arrastrar y volver al punto de inicio no pulsa el botón ni bloquea el siguiente toque', () => {
  const { doc, actualizar, pulsar, deslizar, soltar, clic } = simularToques()
  doc.documentElement.hasAttribute = k => k === 'data-em-respuesta'
  pulsar(actualizar)
  assert.ok(deslizar(actualizar))
  assert.ok(!soltar(actualizar))
  assert.ok(!clic(actualizar))
  pulsar(actualizar)
  assert.ok(soltar(actualizar))
  assert.ok(clic(actualizar))
})
test('Si la lista se mueve bajo el dedo, Actualizar no marca la estrella', () => {
  const { actualizar, favorita, pulsar, soltar, clic } = simularToques()
  pulsar(actualizar)
  actualizar.y -= 59
  favorita.y -= 59
  assert.equal(soltar(actualizar), false)
  assert.equal(clic(favorita), false)
  pulsar(favorita)
  assert.equal(soltar(favorita), true)
  assert.equal(clic(favorita), true)
})
test('Si cambia el botón entre touchend y click, no se activa la acción equivocada', () => {
  const { actualizar, favorita, pulsar, soltar, clic } = simularToques()
  pulsar(actualizar)
  assert.equal(soltar(actualizar), true)
  assert.equal(clic(favorita), false)
  pulsar(actualizar)
  assert.equal(soltar(actualizar), true)
  assert.equal(clic(actualizar), true)
})
test('Girar a mitad del toque cancela solo ese gesto y permite el teclado', () => {
  const { doc, actualizar, favorita, pulsar, soltar, clic } = simularToques()
  pulsar(actualizar)
  doc.documentElement.clientWidth = 852
  assert.equal(soltar(actualizar), false)
  assert.equal(clic(favorita, 0), true)
  doc.documentElement.clientWidth = 393
  pulsar(actualizar)
  assert.equal(soltar(actualizar), true)
  assert.equal(clic(actualizar), true)
})

test('Hoy y las vistas interiores usan la página con las dos barras fijas en todos los dispositivos', async () => {
  const { readFileSync } = await import('node:fs')
  const fuente = nombre => readFileSync(new URL('../src/' + nombre, import.meta.url), 'utf8')
  const css = fuente('estilo.css')
  const app = fuente('main.jsx')
  assert.doesNotMatch(css + app, /data-inicio-movil|inicioMovil|navigator\.userAgent/)
  assert.match(css, /#root > header,\s*#root > footer\s*\{\s*position:\s*fixed;/)
  assert.match(css, /#root > header\s*\{\s*top:\s*var\(--em-desfase, 0px\)/)
  assert.match(css, /#root > footer\s*\{\s*bottom:\s*0;/)
  assert.match(css, /^main\s*\{[^}]*overflow:\s*visible;/m)
  assert.match(css, /padding-bottom: var\(--alto-pie/)
  assert.match(app, /window\.scrollTo\(0, y\)/)
  assert.doesNotMatch(app, /IndicadorLista/)
  assert.match(app, /MenuCristal secciones=\{tabs\}/)
})

test('La página se desplaza sin barra lateral propia ni del navegador', async () => {
  const { readFileSync } = await import('node:fs')
  const css = readFileSync(new URL('../src/lista.css', import.meta.url), 'utf8')
  assert.match(css, /scrollbar-width:\s*none/)
  assert.match(css, /::-webkit-scrollbar\s*\{\s*display:\s*none/)
  assert.doesNotMatch(css, /overflow:\s*hidden|indicador-lista/)
})
test('El degradado queda fijo detrás de la página y coincide con la cabecera', async () => {
  const { readFileSync } = await import('node:fs')
  const css = readFileSync(new URL('../src/fondo-fijo.css', import.meta.url), 'utf8')
  assert.match(css, /body::before\s*\{[^}]*position:\s*fixed/)
  const comun = readFileSync(new URL('../src/menus/cabecera.css', import.meta.url), 'utf8')
  for (const fondo of [css, comun]) {
    assert.match(fondo, /background: var\(--em-degradado\), linear-gradient\(var\(--em-papel\)/)
    assert.match(fondo, /background-size: 100% var\(--em-alto-fondo/)
    assert.doesNotMatch(fondo, /\.sube|\.con-sombra/)
  }
})

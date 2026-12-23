import { test } from 'node:test'
import assert from 'node:assert/strict'
import { activarPulsacion } from '../src/menus/Pulsacion.js'

function preparar() {
  const doc = new EventTarget()
  const elemento = () => ({
    atributos: new Set(),
    setAttribute(k) { this.atributos.add(k) },
    removeAttribute(k) { this.atributos.delete(k) },
    matches() { return this.alterna },
  })
  doc.documentElement = elemento()
  doc.defaultView = new EventTarget()
  const corazon = { ...elemento(), alterna: true }
  const letra = elemento()
  const quitar = activarPulsacion(doc, '.favorita')
  const emitir = (tipo, boton = corazon, otros = {}, instante = 0) => {
    doc.closest = () => boton
    const e = Object.assign(new Event(tipo, { cancelable: true }), {
      pointerId: 1, button: 0, isPrimary: true, clientX: 9, clientY: 9, detail: 1, ...otros,
    })
    Object.defineProperty(e, 'timeStamp', { value: instante })
    return doc.dispatchEvent(e)
  }
  const pulsado = () => corazon.atributos.has('data-em-pulsado')
  return { doc, corazon, letra, quitar, emitir, pulsado }
}

test('El efecto es inmediato y termina al soltar, cancelar, mover, desplazar o salir', () => {
  const { emitir, pulsado, doc } = preparar()
  for (const tipo of ['pointerup', 'pointercancel', 'pointermove', 'scroll', 'visibilitychange', 'blur']) {
    assert.ok(emitir('pointerdown'))
    assert.ok(pulsado())
    if (tipo === 'blur') doc.defaultView.dispatchEvent(new Event(tipo))
    else assert.ok(emitir(tipo, undefined, { clientY: 35 }))
    assert.ok(!pulsado())
  }
})

test('Se descarta un doble toque en el corazón y se respetan el teclado y los controles repetibles', () => {
  const { emitir, corazon, letra } = preparar()
  assert.ok(emitir('click'))
  assert.ok(!emitir('click', corazon, { detail: 1 }, 80))
  assert.ok(!emitir('click', corazon, { detail: 2 }, 290))
  assert.ok(emitir('click', corazon, { detail: 1 }, 590))
  assert.ok(emitir('click', corazon, { detail: 0 }))
  assert.ok(emitir('click', letra))
  assert.ok(emitir('click', letra))
  assert.ok(emitir('click'))
})

test('Al desactivar se retiran el efecto y el filtro de repetición sin recargar', () => {
  const { emitir, pulsado, quitar, doc } = preparar()
  emitir('pointerdown')
  quitar()
  assert.ok(!pulsado())
  assert.ok(!doc.documentElement.atributos.has('data-em-respuesta'))
  emitir('pointerdown')
  assert.ok(!pulsado())
  assert.ok(emitir('click'))
  assert.ok(emitir('click'))
})

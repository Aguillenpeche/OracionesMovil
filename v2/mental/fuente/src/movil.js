// Mantener el desplazamiento con un dedo y la edición nativa de los campos.
export const campoEditable = (nodo) => {
  const el = nodo?.nodeType === 3 ? nodo.parentElement : nodo
  return Boolean(
    el?.isContentEditable || el?.matches?.('input:not([type="range"]):not([type="file"]),textarea'),
  )
}

export function configurarGestos(destino) {
  const opciones = { capture: true, passive: false }
  const impedir = (evento) => {
    if (evento.cancelable) evento.preventDefault()
  }
  const proteger = (evento) => {
    if (!campoEditable(evento.target)) impedir(evento)
  }
  const pinza = (evento) => {
    if (evento.touches?.length > 1) impedir(evento)
  }
  for (const tipo of ['selectstart', 'dragstart', 'contextmenu'])
    destino.addEventListener(tipo, proteger, opciones)
  for (const tipo of ['gesturestart', 'gesturechange'])
    destino.addEventListener(tipo, impedir, opciones)
  for (const tipo of ['touchstart', 'touchmove']) destino.addEventListener(tipo, pinza, opciones)
  protegerBotones(destino)
}

// Si se mueve la lista entre el inicio del toque y el clic nativo, el
// navegador puede dirigir el clic al botón que acaba de ocupar ese lugar.
// Cancelar ese gesto, sin redirigirlo ni generar otra pulsación.
function protegerBotones(doc) {
  let inicio, terminado
  const boton = (nodo) => nodo?.closest?.('button')
  const dentro = (b, t) => {
    // El área táctil transparente se mantiene aunque el botón se encoja.
    if (doc.documentElement.hasAttribute?.('data-em-respuesta'))
      return b.contains(doc.elementFromPoint(t.clientX, t.clientY))
    const r = b.getBoundingClientRect()
    return t.clientX >= r.left && t.clientX < r.right && t.clientY >= r.top && t.clientY < r.bottom
  }
  const borrar = () => { inicio = terminado = null }
  doc.addEventListener('touchstart', (e) => {
    borrar()
    const b = boton(e.target)
    if (!b || e.touches.length !== 1) return
    const t = e.touches[0]
    inicio = { b, id: t.identifier, x: t.clientX, y: t.clientY, valido: dentro(b, t), ancho: doc.documentElement.clientWidth }
  }, { capture: true, passive: true })
  doc.addEventListener('touchmove', (e) => {
    if (!inicio?.valido || !doc.documentElement.hasAttribute?.('data-em-respuesta')) return
    const t = e.touches[0]
    if (!t || Math.hypot(t.clientX - inicio.x, t.clientY - inicio.y) > 12) inicio.valido = false
  }, { capture: true, passive: true })
  doc.addEventListener('touchcancel', borrar, true)
  doc.addEventListener('touchend', (e) => {
    const gesto = inicio
    inicio = null
    if (!gesto || e.touches.length || e.defaultPrevented) return
    const t = e.changedTouches[0]
    if (!t || gesto.id !== t.identifier) return
    // No aceptar coordenadas de la orientación anterior ni de una fila desplazada.
    const valido = gesto.valido && gesto.ancho === doc.documentElement.clientWidth &&
      gesto.b.isConnected && dentro(gesto.b, t)
    terminado = { b: gesto.b, valido, cuando: e.timeStamp }
    if (!valido && e.cancelable) e.preventDefault()
  }, { capture: true, passive: false })

  // También hay navegadores que emiten el clic después de un touchend
  // no cancelable. Dejar intactos el teclado, el ratón y la accesibilidad.
  doc.addEventListener('click', (e) => {
    const gesto = terminado
    terminado = null
    if (!gesto || !e.detail || e.timeStamp - gesto.cuando > 700 ||
        e.sourceCapabilities?.firesTouchEvents === false) return
    const b = boton(e.target)
    if (b && (!gesto.valido || b !== gesto.b)) {
      e.preventDefault()
      e.stopImmediatePropagation()
    }
  }, true)
  doc.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || e.pointerType === 'pen') borrar()
  }, true)
}

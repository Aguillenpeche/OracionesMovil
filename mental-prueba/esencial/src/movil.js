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
    const r = b.getBoundingClientRect()
    return t.clientX >= r.left && t.clientX < r.right && t.clientY >= r.top && t.clientY < r.bottom
  }
  const borrar = () => { inicio = terminado = null }
  doc.addEventListener('touchstart', (e) => {
    borrar()
    const b = boton(e.target)
    if (!b || e.touches.length !== 1) return
    const t = e.touches[0]
    inicio = { b, id: t.identifier, valido: dentro(b, t), ancho: doc.documentElement.clientWidth }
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

// Las barras pertenecen al marco de la app. Solo el teclado puede reducirlo.
// La barra de direcciones, el giro y las áreas seguras los gestiona CSS.
export function adaptarTeclado() {
  const vv = window.visualViewport
  if (!vv) return
  const root = document.documentElement
  let cuadro
  function ajustar() {
    cuadro = 0
    const campo = document.activeElement
    const abierto = campoEditable(campo) && Math.abs(window.innerWidth - vv.width) < 2 &&
      window.innerHeight - vv.height > 100 && vv.scale === 1
    if (abierto) {
      root.dataset.teclado = 'si'
      root.style.setProperty('--alto-visible', Math.round(vv.height) + 'px')
      root.style.setProperty('--desfase', Math.round(vv.offsetTop) + 'px')
      const lista = campo.closest('main')
      if (lista) {
        const marco = lista.getBoundingClientRect(),
          r = campo.getBoundingClientRect()
        if (r.top < marco.top || r.bottom > marco.bottom) campo.scrollIntoView({ block: 'nearest' })
      }
    } else if (root.dataset.teclado) {
      delete root.dataset.teclado
      root.style.removeProperty('--alto-visible')
      root.style.removeProperty('--desfase')
    }
  }
  function pedir() {
    if (!cuadro) cuadro = requestAnimationFrame(ajustar)
  }
  for (const tipo of ['resize', 'scroll']) vv.addEventListener(tipo, pedir, { passive: true })
  for (const tipo of ['focusin', 'focusout', 'visibilitychange']) document.addEventListener(tipo, pedir)
  for (const tipo of ['pageshow', 'resize', 'orientationchange'])
    window.addEventListener(tipo, pedir, { passive: true })
}

// Un toque válido en una pestaña se resuelve al levantar el dedo, aunque
// el navegador omita el clic sintetizado mientras cambia el reproductor.
// Solo se sustituye ese clic. El teclado y el ratón usan el botón nativo.
export function prepararMenu(nav) {
  if (!nav) return
  let inicio
  const cancelar = () => {
    inicio = null
  }
  function pulsar(e) {
    cancelar()
    const boton = e.target.closest('button')
    if (!boton || e.touches.length !== 1) return
    const t = e.touches[0]
    inicio = { boton, id: t.identifier, x: t.clientX, y: t.clientY, cuando: e.timeStamp }
  }
  function soltar(e) {
    const previo = inicio
    cancelar()
    if (!previo || e.touches.length || !e.cancelable || e.defaultPrevented) return
    const t = e.changedTouches[0]
    if (!t || previo.id !== t.identifier || e.timeStamp - previo.cuando > 600) return
    if (Math.hypot(t.clientX - previo.x, t.clientY - previo.y) > 12) return
    if (!previo.boton.contains(document.elementFromPoint(t.clientX, t.clientY))) return
    e.preventDefault()
    previo.boton.click()
  }
  nav.addEventListener('touchstart', pulsar, { passive: true })
  nav.addEventListener('touchcancel', cancelar)
  nav.addEventListener('touchend', soltar, { passive: false })
  return () => {
    nav.removeEventListener('touchstart', pulsar)
    nav.removeEventListener('touchcancel', cancelar)
    nav.removeEventListener('touchend', soltar)
  }
}

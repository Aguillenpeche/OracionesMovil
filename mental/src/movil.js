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
    const abierto = campoEditable(campo) && window.innerHeight - vv.height > 100 && vv.scale === 1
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
  window.addEventListener('pageshow', pedir)
}

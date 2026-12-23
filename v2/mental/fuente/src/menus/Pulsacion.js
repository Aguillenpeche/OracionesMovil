// Una sola escucha para las pantallas, pestañas y diálogos de la aplicación.
// El efecto empieza al apoyar el dedo. Solo el clic ejecuta la acción.
export function activarPulsacion(doc, alternadores) {
  const raiz = doc.documentElement
  let contacto, anterior
  function soltar() {
    contacto?.boton.removeAttribute('data-em-pulsado')
    contacto = null
  }
  function pulsar(e) {
    soltar()
    if (!e.isPrimary || e.button !== 0) return
    const boton = e.target.closest?.('button:enabled:not([aria-disabled="true"])')
    if (!boton) return
    contacto = { boton, id: e.pointerId, x: e.clientX, y: e.clientY }
    boton.setAttribute('data-em-pulsado', '')
  }
  function mover(e) {
    if (!contacto || contacto.id !== e.pointerId) return
    if (Math.hypot(e.clientX - contacto.x, e.clientY - contacto.y) > 12) soltar()
  }
  // Solo los controles que invierten su estado. Dejar repetir, entre otros,
  // los saltos de audio, el tamaño de letra y los cambios de mes.
  function filtrar(e) {
    if (e.defaultPrevented || !e.detail) return
    const boton = e.target.closest?.('button')
    if (!boton?.matches(alternadores)) {
      anterior = null
      return
    }
    // Respetar el doble clic identificado por el sistema. Algunos móviles
    // envían dos clics con detail=1, incluso si solo los separan unos ms.
    if (anterior?.boton === boton && (e.detail === 2 || e.timeStamp - anterior.cuando < 240)) {
      e.preventDefault()
      e.stopImmediatePropagation()
      return
    }
    anterior = { boton, cuando: e.timeStamp }
  }
  const eventos = { pointerdown: pulsar, pointermove: mover, pointerup: soltar,
    pointercancel: soltar, scroll: soltar, visibilitychange: soltar, click: filtrar }
  raiz.setAttribute('data-em-respuesta', '')
  for (const [tipo, fn] of Object.entries(eventos))
    doc.addEventListener(tipo, fn, { capture: true, passive: tipo !== 'click' })
  doc.defaultView.addEventListener('blur', soltar)
  return () => {
    soltar()
    raiz.removeAttribute('data-em-respuesta')
    for (const [tipo, fn] of Object.entries(eventos)) doc.removeEventListener(tipo, fn, { capture: true })
    doc.defaultView.removeEventListener('blur', soltar)
  }
}

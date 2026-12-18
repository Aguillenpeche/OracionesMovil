// La imagen nativa solo aparece al lanzar la aplicación. En una pestaña
// mantenemos la vela en la posición que recibió antes del primer pintado.
const modelo = document.getElementById('inicio')?.cloneNode(true)
export function repetirArranque() {
  // La ventana actual no se recarga ni cambia su posición de desplazamiento.
  if (!modelo || document.getElementById('inicio')) return
  const copia = modelo.cloneNode(true)
  copia.style.setProperty('--ancho', innerWidth + 'px')
  copia.style.setProperty('--alto', innerHeight + 'px')
  copia.dataset.vela = ''
  document.body.prepend(copia)
  presentar(performance.now())
}

export function presentar(comienzo) {
  const portada = document.getElementById('inicio')
  if (!portada) return
  const reducir = matchMedia('(prefers-reduced-motion: reduce)')
  const orientacion = matchMedia('(orientation: landscape)')
  let limite, liberar, cuadro
  function terminar() {
    cancelAnimationFrame(cuadro)
    clearTimeout(liberar)
    clearTimeout(limite)
    portada.removeEventListener('animationend', finDeFondo)
    portada.removeEventListener('animationcancel', finDeFondo)
    reducir.removeEventListener('change', terminar)
    orientacion.removeEventListener('change', terminar)
    window.removeEventListener('keydown', terminar, true)
    window.removeEventListener('pagehide', terminar)
    document.removeEventListener('visibilitychange', terminar)
    portada.remove()
  }
  function finDeFondo(e) {
    if (e.target === portada && e.animationName === 'revelar-app') terminar()
  }
  if (reducir.matches || document.hidden) return terminar()
  function revelar() {
    let salida = 0
    if (portada.hasAttribute('data-vela')) {
      const inicio =
        comienzo ?? performance.getEntriesByName('oracion-inicio')[0]?.startTime ?? performance.now()
      const pausa = Math.max(0, 115 - (performance.now() - inicio))
      salida = pausa + 185
      portada.style.setProperty('--pausa', pausa + 'ms')
      portada.style.setProperty('--salida', salida + 'ms')
    }
    portada.classList.add('listo')
    // Un toque sobre el logotipo no debe iniciar una meditación oculta.
    liberar = setTimeout(() => {
      portada.style.pointerEvents = 'none'
    }, salida + 75)
  }
  portada.addEventListener('animationend', finDeFondo)
  portada.addEventListener('animationcancel', finDeFondo)
  reducir.addEventListener('change', terminar)
  orientacion.addEventListener('change', terminar)
  window.addEventListener('keydown', terminar, true)
  window.addEventListener('pagehide', terminar)
  document.addEventListener('visibilitychange', terminar)
  cuadro = requestAnimationFrame(() => {
    cuadro = requestAnimationFrame(revelar)
  })
  limite = setTimeout(terminar, 1000)
  return terminar
}

// Cada instalación solo necesita los dos tamaños de su dispositivo.
export function prepararPantallas() {
  if (!('serviceWorker' in navigator) || !navigator.serviceWorker.controller || !navigator.onLine)
    return
  if (
    !/iPad|iPhone|iPod/.test(navigator.userAgent) &&
    !(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  )
    return
  const enlaces = document.querySelectorAll('link[rel="apple-touch-startup-image"]')
  const actual = [...enlaces].find((enlace) => matchMedia(enlace.media).matches)
  if (!actual) return
  const perfil = actual.media.split(' and (orientation:')[0]
  for (const enlace of enlaces) {
    if (enlace.media.split(' and (orientation:')[0] !== perfil) continue
    fetch(enlace.href, { credentials: 'omit' }).catch(() => {})
  }
}

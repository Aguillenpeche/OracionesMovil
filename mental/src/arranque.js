// La misma composición de la imagen de lanzamiento permanece a la vista
// hasta que existe una interfaz. No se espera al catálogo ni a los audios.
export function presentar() {
  const portada = document.getElementById('inicio')
  if (!portada) return
  if (portada.hidden) {
    portada.remove()
    return
  }
  let salida, limite
  function terminar() {
    clearTimeout(salida)
    clearTimeout(limite)
    window.removeEventListener('keydown', terminar, true)
    document.removeEventListener('visibilitychange', terminar)
    portada.remove()
  }
  function revelar() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden) {
      terminar()
      return
    }
    portada.addEventListener('transitionend', terminar, { once: true })
    portada.classList.add('listo')
    limite = setTimeout(terminar, 290)
  }
  // Si el paquete ha tardado en llegar, descontar el tiempo ya transcurrido.
  const comienzo = performance.getEntriesByName('oracion-inicio')[0]?.startTime ?? performance.now()
  salida = setTimeout(revelar, Math.max(0, 610 - (performance.now() - comienzo)))
  portada.addEventListener('pointerdown', terminar, { once: true })
  window.addEventListener('keydown', terminar, true)
  document.addEventListener('visibilitychange', terminar)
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
